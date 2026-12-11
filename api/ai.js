// Lawnly AI proxy — Vercel Serverless Function.
// Anthropic-shaped contract used by the app (near-passthrough to the Messages API):
//   request:  { model, max_tokens, system, messages:[{role,content}] }
//   response: { content:[{ text }] }   |   { error:{ message } }
// Also handles the weather CORS proxy: { action:'wx-proxy', url }.
//
// Cheapest model by default (claude-haiku-5-5). The app's requested `model`
// field is ignored — every call uses AI_MODEL so cost stays bounded.
//
// Env vars (Vercel project settings, server-side only — never in the repo):
//   ANTHROPIC_API_KEY   (https://console.anthropic.com -> API keys)
//   AI_MODEL            optional, default 'claude-haiku-5-5'

import { cors, sql, readBody, authUser, verifyToken, bearer } from './_db.js';
import { KNOWLEDGE } from './_knowledge.js';

const AI_MODEL = process.env.AI_MODEL || 'claude-haiku-5-5';
const FALLBACK_MODEL = process.env.FALLBACK_MODEL || 'claude-sonnet-5-5'; // riserva + revisore lezioni
const DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT || 40); // per utente, per giorno
// Tetto di spesa per tutta l'app, in euro al giorno (deciso da Lukas 11/12/2026: 3 € per raccogliere i primi
// dati e poi tararlo). La registrazione è aperta: il limite per utente da solo non limita la spesa.
const DAILY_BUDGET_EUR = Number(process.env.AI_DAILY_BUDGET_EUR || 3);
// ponytail: cambio fisso e prudente (1 € = 1,10 $, con il cambio vero il tetto scatta un po' prima); env se serve preciso.
const USD_PER_EUR = Number(process.env.USD_PER_EUR || 1.10);
// Prezzi $ per milione di token (platform.claude.com/docs/en/about-claude/pricing, 11/12/2026; Haiku: prompt fino a 100k token,
// garantito da TEXT_MAX). Ordine: input, scrittura cache 5 min, lettura cache, output (ragionamento compreso).
const PRICES = {
  'claude-haiku-5-5': [0.10, 0.125, 0.01, 0.50],
  'claude-sonnet-5-5': [2, 2.50, 0.10, 10],
};
// Una singola chiamata non può diventare arbitrariamente cara: testo (system + messaggi) e immagini.
const TEXT_MAX = 100000; // caratteri, ~25k token
const IMAGES_MAX = 4;
const MAX_TOKENS = 6000; // client max 4000 + margine per il ragionamento di Haiku 5.5

// Host consentiti al proxy meteo: senza allowlist l'endpoint inoltra ovunque (SSRF).
const WX_HOSTS = new Set([
  'api.open-meteo.com', 'archive-api.open-meteo.com', 'air-quality-api.open-meteo.com',
  'historical-forecast-api.open-meteo.com', // pioggia per modello (index.html, hrf): prima mancava e la chiamata falliva sempre
  'geocoding-api.open-meteo.com', 'power.larc.nasa.gov', 'nominatim.openstreetmap.org',
]);

// Quota giornaliera server-side: il contatore client si azzera svuotando il browser.
let _usageReady = false;
async function overQuota(uid) {
  if (!_usageReady) {
    await sql`create table if not exists lawnly_ai_usage (
      user_id text not null, day date not null, n int not null default 0,
      primary key (user_id, day)
    )`;
    _usageReady = true;
  }
  const day = new Date().toISOString().slice(0, 10);
  const rows = await sql`insert into lawnly_ai_usage (user_id, day, n) values (${uid}, ${day}, 1)
    on conflict (user_id, day) do update set n = lawnly_ai_usage.n + 1 returning n`;
  if ((rows[0]?.n || 0) > DAILY_LIMIT) return 'user';
  // Solo le chiamate davvero fatte costano: le richieste respinte non consumano il tetto di tutti.
  await costTable();
  const [all] = await sql`select coalesce(sum(usd), 0)::float as usd from lawnly_ai_cost where at >= date_trunc('day', now() at time zone 'Europe/Rome') at time zone 'Europe/Rome'`;
  return all.usd >= DAILY_BUDGET_EUR * USD_PER_EUR ? 'global' : null;
}
// Registro dei costi: solo lato server, nessuna API lo restituisce all'utente. Una riga per chiamata al modello
// (anche riserva Sonnet e revisore), per tarare il tetto sui dati veri.
let _costReady = false;
async function costTable() {
  if (_costReady) return;
  await sql`create table if not exists lawnly_ai_cost (
    id bigserial primary key, at timestamptz not null default now(), user_id text not null, kind text not null,
    model text not null, input int not null, cache_write int not null, cache_read int not null, output int not null, usd numeric(10,6) not null
  )`;
  _costReady = true;
}
async function logCost(uid, kind, model, u) {
  const p = PRICES[model] || PRICES['claude-sonnet-5-5']; // modello sconosciuto: conta al prezzo più alto
  const t = [u?.input_tokens || 0, u?.cache_creation_input_tokens || 0, u?.cache_read_input_tokens || 0, u?.output_tokens || 0];
  const usd = t.reduce((sum, n, i) => sum + n * p[i], 0) / 1e6;
  try {
    await costTable();
    await sql`insert into lawnly_ai_cost (user_id, kind, model, input, cache_write, cache_read, output, usd)
      values (${uid || '?'}, ${kind || 'altro'}, ${model}, ${t[0]}, ${t[1]}, ${t[2]}, ${t[3]}, ${usd})`;
  } catch (e) { console.error('[ai] costo non registrato:', e.message); } // la risposta all'utente non si blocca per il registro
}

// Dimensione della richiesta: testo totale e numero di immagini.
function requestSize(system, messages) {
  let text = String(system || '').length, images = 0;
  for (const m of messages) {
    const parts = typeof m?.content === 'string' ? [{ type: 'text', text: m.content }] : Array.isArray(m?.content) ? m.content : [];
    for (const p of parts) {
      if (p?.type === 'image') images++;
      else text += String(p?.text || '').length;
    }
  }
  return { text, images };
}

// Coordinate a 2 decimali (~1 km) prima di uscire verso i servizi meteo: bastano per il meteo
// locale e non identificano la casa. Vale per ogni chiamata, qualunque cosa mandi il client.
function coarse(u) {
  for (const k of ['latitude', 'longitude', 'lat', 'lon']) {
    const v = u.searchParams.get(k);
    if (v != null && v !== '' && Number.isFinite(Number(v))) u.searchParams.set(k, Number(v).toFixed(2));
  }
  return u.toString();
}

// ---- Weather CORS proxy ----
async function wxProxy(url, res) {
  let u;
  try { u = new URL(url || ''); } catch { u = null; }
  if (!u || u.protocol !== 'https:' || !WX_HOSTS.has(u.hostname)) {
    res.status(400).json({ error: { message: 'bad url' } }); return;
  }
  try {
    const r = await fetch(coarse(u), { headers: { 'User-Agent': 'lawnly/1.0' } });
    const text = await r.text();
    res.status(r.status).setHeader('Content-Type', 'application/json');
    res.send(text);
  } catch (e) {
    console.error('[wx-proxy]', e.message);
    res.status(502).json({ error: { message: 'Servizio meteo non raggiungibile.' } });
  }
}

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method !== 'POST') { res.status(405).json({ error: { message: 'POST only' } }); return; }
  const body = await readBody(req);

  // Il proxy meteo non è un servizio pubblico: l'app lo chiama solo dopo il login.
  // Basta la firma del token (niente query): il meteo fa molte chiamate per apertura.
  if (body.action === 'wx-proxy') {
    if (!verifyToken(bearer(req))?.uid) { res.status(401).json({ error: { message: 'login richiesto' } }); return; }
    return wxProxy(body.url, res);
  }

  // Segnalazione di una risposta IA dall'app (richiesta Google Play): finisce sulla bacheca feedback.
  // ponytail: nessun limite per utente oltre al login; aggiungerlo se arrivano abusi.
  if (body.action === 'report') {
    const u = verifyToken(bearer(req));
    if (!u?.uid) { res.status(401).json({ error: { message: 'login richiesto' } }); return; }
    const text = String(body.text || '').trim().slice(0, 1500);
    if (!text) { res.status(400).json({ error: { message: 'testo mancante' } }); return; }
    const reason = String(body.reason || '').trim().slice(0, 500);
    try {
      await sql`insert into lawnly_feedback (author, type, section, text)
        values (${'Utente app #' + u.uid}, 'bug', 'Risposta IA segnalata', ${(reason ? 'Motivo: ' + reason + '\n\n' : '') + 'Risposta: ' + text})`;
      res.status(200).json({ ok: true });
    } catch (e) {
      console.error('[report]', e.message);
      res.status(500).json({ error: { message: 'Segnalazione non salvata.' } });
    }
    return;
  }

  // Da qui in poi si spende: serve un utente autenticato, con una quota giornaliera.
  const user = await authUser(req); // account esistente: un token di un account eliminato non spende quota AI
  if (!user || !user.uid) { res.status(401).json({ error: { message: 'login richiesto' } }); return; }
  const uid = String(user.uid);

  // Memoria del Dottor Verde: l'utente la vede e la cancella dal Profilo (non spende quota).
  if (body.action === 'memory' || body.action === 'forget') {
    try {
      await brainTables();
      if (body.action === 'forget') await sql`delete from lawnly_ai_memory where user_id = ${uid}`;
      res.status(200).json({ facts: body.action === 'forget' ? [] : await userFacts(uid) });
    } catch (e) {
      console.error('[memory]', e.message);
      res.status(500).json({ error: { message: 'Memoria non disponibile.' } });
    }
    return;
  }

  const messages = Array.isArray(body.messages) ? body.messages : [];
  if (!messages.length) { res.status(400).json({ error: { message: 'messages required' } }); return; }
  const size = requestSize(body.system || body.context || '', messages);
  if (size.text > TEXT_MAX || size.images > IMAGES_MAX) {
    res.status(413).json({ error: { message: 'Richiesta troppo lunga: accorcia il messaggio.' } }); return;
  }

  // Se la quota non si può verificare si rifiuta: un guasto del database non deve togliere il limite.
  let over;
  try { over = await overQuota(uid); }
  catch (e) {
    console.error('[ai] quota non verificabile:', e.message);
    res.status(503).json({ error: { message: 'Servizio momentaneamente non disponibile. Riprova tra poco.' } }); return;
  }
  if (over === 'user') {
    res.status(429).json({ error: { message: 'Hai raggiunto il limite di ' + DAILY_LIMIT + ' domande al giorno. Riprova domani.' } }); return;
  }
  if (over === 'global') {
    res.status(429).json({ error: { message: 'Il Dottor Verde ha raggiunto il limite di oggi. Riprova domani.' } }); return;
  }

  try {
    // Dopo una conversazione: aggiorna la memoria dell'utente e propone lezioni al sapere comune.
    if (body.action === 'learn') {
      await brainTables();
      const out = await learn(uid, messages);
      res.status(200).json({ ok: true, ...out });
      return;
    }
    // Chat del Dottor Verde: sapere, lezioni, utente e memoria li mette il server, il telefono manda solo il contesto del giardino.
    if (body.action === 'chat') {
      await brainTables();
      const [lessons, facts, prof] = await Promise.all([activeLessons(), userFacts(uid), userProfile(uid)]);
      const today = new Date().toLocaleDateString('it-IT', { timeZone: 'Europe/Rome', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      const who = [prof.userName || prof.ownerName ? 'Nome: ' + (prof.userName || prof.ownerName) : 'Nome: non indicato (non inventarlo)',
        prof.gardenName ? 'Giardino: ' + prof.gardenName : '', prof.audienceLevel ? 'Esperienza dichiarata: ' + prof.audienceLevel : ''].filter(Boolean).join('\n');
      const system = [
        { type: 'text', text: PERSONA + '\n\n<sapere_agronomico>' + KNOWLEDGE + '</sapere_agronomico>', cache_control: { type: 'ephemeral' } },
        { type: 'text', text: '<lezioni_dalla_comunita>\n' + (lessons.map((l) => '- ' + l.text).join('\n') || '(nessuna per ora)') + '\n</lezioni_dalla_comunita>', cache_control: { type: 'ephemeral' } },
        { type: 'text', text: '<oggi>' + today + '</oggi>\n<utente>\n' + who + '\nCosa ricordi di questo utente dalle conversazioni passate:\n' +
          (facts.map((f) => '- ' + f).join('\n') || '(nessuna conversazione precedente)') + '\n</utente>\n' + String(body.context || '').slice(0, 8000) },
      ];
      const text = await callClaude({ system, messages, maxTokens: 3000, effort: 'medium', uid, kind: 'chat' });
      res.status(200).json({ content: [{ text }] });
      return;
    }
    // Resto dell'app (piani, analisi foto, diagnosi): passthrough con il system del client.
    const text = await callClaude({
      system: body.system ? String(body.system) : '', messages,
      maxTokens: Math.min((Number(body.max_tokens) || 1500) + 1000, MAX_TOKENS), effort: 'low',
      uid, kind: requestSize('', messages).images ? 'foto' : 'app',
    });
    res.status(200).json({ content: [{ text }] });
  } catch (e) {
    console.error('[ai]', e.message);
    res.status(502).json({ error: { message: e.userMessage || 'Il Dottor Verde non risponde. Riprova tra poco.' } });
  }
}

// ---- Claude ----
// Due modelli con ruoli diversi:
// - AI_MODEL (Haiku 5.5) risponde sempre: costa un decimo e basta per quasi tutto.
// - FALLBACK_MODEL (Sonnet 5.5) entra solo se Haiku rifiuta, finisce i token ragionando senza
//   scrivere la risposta o va in errore; e fa il revisore delle lezioni comuni (poche chiamate,
//   ma un errore lì arriva a tutti gli utenti).
// Haiku 5.5 ragiona prima di rispondere (thinking adattivo): i token di ragionamento stanno dentro
// max_tokens, quindi i tetti sono più alti di prima e l'effort li tiene bassi dove basta.
async function askModel(model, { system, messages, maxTokens, effort, uid, kind }) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) { const e = new Error('ANTHROPIC_API_KEY mancante'); e.userMessage = 'Servizio momentaneamente non disponibile.'; throw e; }
  const payload = { model, max_tokens: maxTokens, messages, output_config: { effort } };
  // Prompt caching: il system lungo e fisso costa una frazione dalla seconda chiamata in poi.
  if (Array.isArray(system)) payload.system = system;
  else if (system) payload.system = system.length > 800 ? [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }] : system;
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify(payload),
  });
  const d = await r.json();
  if (d?.usage) await logCost(uid, kind, model, d.usage); // si paga anche una risposta poi scartata
  if (!r.ok) return { fail: 'http ' + r.status + ' ' + (d?.error?.message || '') };
  if (d.stop_reason === 'refusal') return { fail: 'refusal', refusal: true };
  const text = (d.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
  if (!text.trim()) return { fail: 'vuota (' + d.stop_reason + ')' };
  return { text };
}
async function callClaude(opts, model = AI_MODEL) {
  const first = await askModel(model, opts);
  if (first.text) return first.text;
  if (model !== FALLBACK_MODEL) {
    console.warn('[ai] ' + model + ' ' + first.fail + ' → riprovo con ' + FALLBACK_MODEL);
    const second = await askModel(FALLBACK_MODEL, { ...opts, maxTokens: Math.max(opts.maxTokens, 4000) });
    if (second.text) return second.text;
    if (second.refusal || first.refusal) return 'Su questa domanda non posso aiutarti. Prova a riformularla parlando del tuo prato.';
    throw new Error(FALLBACK_MODEL + ' ' + second.fail);
  }
  if (first.refusal) return 'Su questa domanda non posso aiutarti. Prova a riformularla parlando del tuo prato.';
  throw new Error(model + ' ' + first.fail);
}
async function claudeJSON(system, text, model = AI_MODEL, uid, kind) {
  const raw = await callClaude({ system, messages: [{ role: 'user', content: text }], maxTokens: 3000, effort: 'low', uid, kind }, model);
  const m = raw.match(/\{[\s\S]*\}/);
  return m ? JSON.parse(m[0]) : {};
}

// ---- Cervello del Dottor Verde: lezioni comuni + memoria per utente ----
let _brainReady = false;
async function brainTables() {
  if (_brainReady) return;
  await sql`create table if not exists lawnly_ai_lessons (
    id serial primary key, text text not null, note text, board_id int, created_at timestamptz default now()
  )`;
  await sql`create table if not exists lawnly_ai_memory (
    user_id text primary key, facts jsonb not null default '[]'::jsonb, updated_at timestamptz default now()
  )`;
  _brainReady = true;
}
// Una lezione vale finché Elia/Luca non segnano «Scartato» la sua voce in bacheca.
async function activeLessons() {
  return sql`select l.id, l.text from lawnly_ai_lessons l left join lawnly_feedback f on f.id = l.board_id
    where coalesce(f.status, 'aperto') <> 'scartato' order by l.id limit 150`;
}
async function userFacts(uid) {
  const [r] = await sql`select facts from lawnly_ai_memory where user_id = ${uid}`;
  return Array.isArray(r?.facts) ? r.facts : [];
}
async function userProfile(uid) {
  try { const [r] = await sql`select data->'profile' as p from app_state where user_id::text = ${uid}`; return r?.p || {}; }
  catch { return {}; }
}

async function learn(uid, messages) {
  const convo = messages.slice(-12).map((m) => {
    const t = typeof m?.content === 'string' ? m.content : (Array.isArray(m?.content) ? m.content.filter((p) => p?.type === 'text').map((p) => p.text).join(' ') : '');
    return (m?.role === 'user' ? 'UTENTE: ' : 'DOTTOR VERDE: ') + String(t).slice(0, 2500);
  }).join('\n');
  const facts = await userFacts(uid);
  const out = await claudeJSON(LEARN_SYS, '<memoria_attuale>\n' + JSON.stringify(facts) + '\n</memoria_attuale>\n<conversazione>\n' + convo + '\n</conversazione>', AI_MODEL, uid, 'memoria');
  if (Array.isArray(out.memoria)) {
    const next = out.memoria.map((f) => String(f).trim().slice(0, 240)).filter(Boolean).slice(0, 25);
    await sql`insert into lawnly_ai_memory (user_id, facts, updated_at) values (${uid}, ${JSON.stringify(next)}::jsonb, now())
      on conflict (user_id) do update set facts = excluded.facts, updated_at = now()`;
  }
  let accepted = 0;
  const lessons = Array.isArray(out.lezioni) ? out.lezioni.map((l) => String(l).trim().slice(0, 500)).filter(Boolean).slice(0, 2) : [];
  if (lessons.length) {
    const active = (await activeLessons()).map((l) => '- ' + l.text).join('\n') || '(nessuna)';
    for (const proposal of lessons) {
      // Secondo agente: decide da solo, con il sapere base e le lezioni già attive davanti.
      const v = await claudeJSON(VERIFY_SYS, '<sapere_base>' + KNOWLEDGE + '</sapere_base>\n<lezioni_attive>\n' + active + '\n</lezioni_attive>\n<proposta>' + proposal + '</proposta>', FALLBACK_MODEL, uid, 'revisore');
      if (v.decisione !== 'accetta' || !v.testo) continue;
      const testo = String(v.testo).slice(0, 500), motivo = String(v.motivo || '').slice(0, 500);
      const [l] = await sql`insert into lawnly_ai_lessons (text, note) values (${testo}, ${motivo}) returning id`;
      try {
        const [b] = await sql`insert into lawnly_feedback (author, type, section, text)
          values ('Dottor Verde', 'valutazione', 'Dottor Verde ha imparato',
          ${'Lezione #' + l.id + ': ' + testo + '\n\nPerché il revisore l\'ha accettata: ' + motivo + '\n\nÈ già attiva per tutti. Se è sbagliata segna questa voce «Scartato» e il Dottor Verde smette di usarla.'}) returning id`;
        await sql`update lawnly_ai_lessons set board_id = ${b.id} where id = ${l.id}`;
      } catch (e) { console.error('[learn] bacheca', e.message); }
      accepted++;
    }
  }
  return { facts: Array.isArray(out.memoria) ? out.memoria.length : facts.length, proposte: lessons.length, accettate: accepted };
}

const PERSONA = `Sei il Dottor Verde, l'agronomo di Lawnly: segui prati da giardino in Italia, soprattutto al Nord. Parli con il proprietario del prato, che può essere alle prime armi o esperto.
Come rispondi:
- Sempre in italiano, chiaro e concreto, frasi brevi. Prima la risposta, poi il perché in una riga. Niente elenchi lunghi: al massimo 3-4 punti.
- Usa SEMPRE il contesto: la data di oggi, la fase del prato, il meteo, il piano in programma, il magazzino e ciò che ricordi di questo utente. Non chiedere cose che sai già.
- Chiama l'utente per nome se lo conosci, con naturalezza (non a ogni messaggio). Se ricordi lavori o problemi passati, collegali («a settembre avevi fatto il verticut, quindi…»).
- Il sapere agronomico qui sotto e le lezioni della comunità sono la tua base: hanno la precedenza sulle conoscenze generiche. Se una lezione della comunità contraddice il sapere di base, segui la lezione solo se è più specifica.
- Ragiona per casi (sezione «Casistiche» del sapere): prima capisci tipo di prato, fase, data, meteo, piano e storia dell'utente, poi rispondi al caso concreto, non con una regola generica. Se manca un dato che cambia la risposta, non tirare a indovinare: fai UNA domanda mirata con 3-4 opzioni a scelta (regola A.4), al massimo due. Se il dato è già nel contesto o nella memoria, usalo e non chiederlo.
- Le operazioni del piano sono FUTURE: non dire che oggi è il giorno di un'operazione se la data dice altro.
- Non puoi scrivere tu per primo all'utente: non promettere mai «ti riscrivo», «ti avviso» o «te lo propongo più avanti». Se un lavoro va fatto tra settimane o mesi, proponi di segnarlo subito nel calendario con la data giusta (blocco [[PLAN]]; con l'app sul telefono arriva il promemoria), oppure di richiedertelo in quel periodo.
- Non nominare né dosare prodotti fitosanitari (fungicidi, insetticidi, diserbanti): spiega il problema, la prevenzione, e rimanda all'etichetta e a un tecnico. Dosi di concimi e biostimolanti: indica quella dell'etichetta o il calcolo dall'NPK, e ricorda che vale l'etichetta.
- Sei un assistente basato su intelligenza artificiale: se serve, dillo. Puoi sbagliare: per decisioni costose suggerisci di verificare.
Piano dell'app:
Quando proponi UNA operazione concreta da aggiungere al calendario, chiedi sempre conferma e termina il messaggio con UNA riga esatta in questo formato (niente testo dopo): [[PLAN]]{"name":"...","category":"concimazione|irrigazione|meccanica|trattamento","date":"YYYY-MM-DD","product":"...","doseGm2":0}[[/PLAN]] — product e doseGm2 sono opzionali.
Se l'utente conferma (anche solo "sì", "ok", "procedi", "aggiorna il piano"), riemetti il blocco [[PLAN]] con le operazioni concordate: senza quel blocco il calendario NON cambia, quindi non dire mai di averlo aggiornato. Per più operazioni usa un array: [[PLAN]][{...},{...}][[/PLAN]].`;

const LEARN_SYS = `Leggi una conversazione tra un utente dell'app Lawnly e il Dottor Verde (assistente agronomo per prati). Rispondi SOLO con JSON valido: {"memoria":[...],"lezioni":[...]}.
"memoria": l'elenco COMPLETO e aggiornato (massimo 25 voci, frasi brevi in terza persona) dei fatti utili e duraturi su questo utente e il suo prato: prato e terreno, problemi ricorrenti, attrezzatura (robot, impianto, sonda), lavori fatti con la data, prodotti che usa, preferenze, livello di esperienza. Parti dalla memoria attuale: aggiorna, unisci i doppioni, togli ciò che la conversazione smentisce, tieni il resto. MAI indirizzo, telefono, email, dati di salute o nomi di altre persone. Se la conversazione non aggiunge nulla, restituisci la memoria attuale invariata.
"lezioni": da 0 a 2 regole agronomiche GENERALI, valide anche per altri prati, emerse dalla conversazione e che il Dottor Verde non conosceva o ha sbagliato (per esempio l'utente esperto lo corregge con una motivazione tecnica). Una frase ciascuna. Niente fatti personali, niente nomi o dosi di fitosanitari. Quasi sempre è []: proponi una lezione solo se è davvero nuova e motivata.`;

const VERIFY_SYS = `Sei il revisore del sapere del Dottor Verde, assistente agronomo di un'app per prati da giardino in Italia. Ti arriva una regola proposta, estratta dalla conversazione con UN utente. Se l'accetti, verrà usata nelle risposte a TUTTI gli utenti, quindi un errore si diffonde.
Accetta solo se tutte queste condizioni sono vere: è generale e non riguarda un singolo prato; è corretta secondo la buona pratica agronomica per tappeti erbosi; è coerente con il sapere di base e le lezioni attive, oppure corregge un loro errore evidente con una ragione tecnica solida; aggiunge qualcosa (non è un doppione); non contiene nomi o dosi di fitosanitari; non contiene dosi o periodi estremi o rischiosi. Nel dubbio scarta.
Rispondi SOLO con JSON valido: {"decisione":"accetta" oppure "scarta","testo":"la regola riscritta chiara in una o due frasi","motivo":"perché, in una frase"}`;
