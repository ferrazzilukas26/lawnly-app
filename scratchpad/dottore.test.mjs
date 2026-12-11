// Dottor Verde lato server (api/ai.js): prompt con sapere+lezioni+utente+memoria, apprendimento con revisore, memoria e «Dimentica».
// DB e Anthropic finti. Lancio: node --experimental-test-module-mocks scratchpad/dottore.test.mjs
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

const db = { memory: new Map(), lessons: [], board: [] };
const sql = async (strings, ...v) => {
  const q = strings.join('?').replace(/\s+/g, ' ').trim();
  if (q.includes('create table')) return [];
  if (q.includes('lawnly_ai_usage')) return [{ n: 1 }];
  if (q.includes('from lawnly_ai_memory') && q.startsWith('select')) return db.memory.has(v[0]) ? [{ facts: db.memory.get(v[0]) }] : [];
  if (q.includes('insert into lawnly_ai_memory')) { db.memory.set(v[0], JSON.parse(v[1])); return []; }
  if (q.startsWith('del' + 'ete from lawnly_ai_memory')) { db.memory.delete(v[0]); return []; }
  if (q.includes('from lawnly_ai_lessons')) return db.lessons.filter((l) => (db.board.find((b) => b.id === l.board_id)?.status || 'aperto') !== 'scartato');
  if (q.includes('insert into lawnly_ai_lessons')) { const l = { id: db.lessons.length + 1, text: v[0], note: v[1] }; db.lessons.push(l); return [{ id: l.id }]; }
  if (q.includes('insert into lawnly_feedback')) { const b = { id: 100 + db.board.length, text: v[0], status: 'aperto' }; db.board.push(b); return [{ id: b.id }]; }
  if (q.includes('update lawnly_ai_lessons')) { db.lessons.find((l) => l.id === v[1]).board_id = v[0]; return []; }
  if (q.includes('lawnly_ai_cost')) return q.includes('sum(usd)') ? [{ usd: 0 }] : [];
  if (q.includes('from app_state')) return [{ p: { userName: 'Elia', gardenName: 'Prato di Elia', audienceLevel: 'esperto' } }];
  throw new Error('query non prevista: ' + q);
};
mock.module('../api/_db.js', { namedExports: {
  sql, cors: () => false, readBody: async (req) => req.body, authUser: async () => ({ uid: 7 }),
  verifyToken: () => ({ uid: 7 }), bearer: () => 't', USD_PER_EUR: 1.10,
} });

const calls = [];
let replies = [];
let scripted = []; // risposte grezze forzate (rifiuto, vuota, errore) prima di quelle normali
globalThis.fetch = async (url, opts) => {
  const body = JSON.parse(opts.body); calls.push(body);
  const s = scripted.shift();
  if (s) return { ok: s.ok !== false, status: s.status || 200, json: async () => s.body };
  return { ok: true, json: async () => ({ stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: replies.shift() ?? 'ok' }] }) };
};
process.env.ANTHROPIC_API_KEY = 'x';
const { default: handler } = await import('../api/ai.js');
const run = async (body) => { let out; const res = { status: (c) => ({ json: (j) => { out = { c, j }; } }), setHeader() {} }; await handler({ method: 'POST', body }, res); return out; };

test('chat: sapere, lezioni, nome, memoria, data e contesto del telefono nel system', async () => {
  db.memory.set('7', ['Ha un robot tagliaerba']); db.lessons.push({ id: 1, text: 'Regola comunitaria X', board_id: null });
  replies = ['Ciao Elia'];
  const r = await run({ action: 'chat', messages: [{ role: 'user', content: 'cosa faccio?' }], context: '<giardino>CTX</giardino>' });
  assert.equal(r.c, 200); assert.equal(r.j.content[0].text, 'Ciao Elia');
  const c = calls.at(-1); const sys = c.system.map((b) => b.text).join('\n');
  assert.equal(c.model, 'claude-haiku-5-5'); assert.equal(c.output_config.effort, 'medium');
  for (const s of ['Sei il Dottor Verde', 'Ordine con il concime', 'Regola comunitaria X', 'Nome: Elia', 'Ha un robot tagliaerba', 'CTX', '<oggi>']) assert.ok(sys.includes(s), s);
  assert.ok(c.system[0].cache_control && c.system[1].cache_control && !c.system[2].cache_control, 'cache solo sui blocchi fissi');
});

test('learn: memoria aggiornata, lezione accettata attiva e in bacheca, scartata no', async () => {
  replies = [
    JSON.stringify({ memoria: ['Ha un robot tagliaerba', 'Verticut fatto il 10/9/2026'], lezioni: ['Lezione buona', 'Lezione pericolosa'] }),
    JSON.stringify({ decisione: 'accetta', testo: 'Lezione buona riscritta', motivo: 'corretta' }),
    JSON.stringify({ decisione: 'scarta', testo: 'x', motivo: 'rischiosa' }),
  ];
  const r = await run({ action: 'learn', messages: [{ role: 'user', content: 'ho fatto il verticut' }, { role: 'assistant', content: 'bene' }] });
  assert.equal(r.c, 200); assert.equal(r.j.accettate, 1);
  assert.deepEqual(db.memory.get('7'), ['Ha un robot tagliaerba', 'Verticut fatto il 10/9/2026']);
  assert.ok(db.lessons.some((l) => l.text === 'Lezione buona riscritta' && l.board_id));
  assert.ok(!db.lessons.some((l) => l.text.includes('x')));
  assert.ok(JSON.stringify(calls.at(-1).system).includes('revisore'));
});

test('lezione «Scartato» in bacheca non entra più nel prompt', async () => {
  db.board.find((b) => b.text.includes('Lezione buona riscritta')).status = 'scartato';
  replies = ['ok'];
  await run({ action: 'chat', messages: [{ role: 'user', content: 'ciao' }], context: '' });
  assert.ok(!calls.at(-1).system[1].text.includes('Lezione buona riscritta'));
  assert.ok(calls.at(-1).system[1].text.includes('Regola comunitaria X'));
});

test('memory e forget', async () => {
  assert.equal((await run({ action: 'memory' })).j.facts.length, 2);
  assert.deepEqual((await run({ action: 'forget' })).j.facts, []);
  assert.equal(db.memory.has('7'), false);
});

test('passthrough del resto dell\'app: effort basso e margine sui token', async () => {
  replies = ['{}'];
  await run({ system: 'piano', max_tokens: 4000, messages: [{ role: 'user', content: 'genera' }] });
  assert.equal(calls.at(-1).output_config.effort, 'low'); assert.equal(calls.at(-1).max_tokens, 5000);
});

test('revisore delle lezioni su Sonnet 5.5', async () => {
  replies = [JSON.stringify({ memoria: [], lezioni: ['Proposta'] }), JSON.stringify({ decisione: 'scarta', motivo: 'no' })];
  await run({ action: 'learn', messages: [{ role: 'user', content: 'a' }, { role: 'assistant', content: 'b' }] });
  assert.equal(calls.at(-2).model, 'claude-haiku-5-5'); assert.equal(calls.at(-1).model, 'claude-sonnet-5-5');
});

test('riserva Sonnet: rifiuto, risposta vuota per token finiti, errore HTTP', async () => {
  for (const s of [{ body: { stop_reason: 'refusal', content: [] } },
    { body: { stop_reason: 'max_tokens', content: [{ type: 'thinking', thinking: '' }] } },
    { ok: false, status: 529, body: { error: { message: 'overloaded' } } }]) {
    scripted = [s]; replies = ['risposta di riserva'];
    const r = await run({ action: 'chat', messages: [{ role: 'user', content: 'domanda' }], context: '' });
    assert.equal(r.j.content[0].text, 'risposta di riserva');
    assert.equal(calls.at(-2).model, 'claude-haiku-5-5'); assert.equal(calls.at(-1).model, 'claude-sonnet-5-5');
    assert.ok(calls.at(-1).max_tokens >= 4000);
  }
});

test('rifiuto anche da Sonnet: messaggio gentile, niente errore', async () => {
  scripted = [{ body: { stop_reason: 'refusal', content: [] } }, { body: { stop_reason: 'refusal', content: [] } }];
  const r = await run({ action: 'chat', messages: [{ role: 'user', content: 'x' }], context: '' });
  assert.equal(r.c, 200); assert.match(r.j.content[0].text, /non posso aiutarti/);
});
