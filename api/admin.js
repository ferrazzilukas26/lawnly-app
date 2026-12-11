// Codici invito e costi dell'AI. Due modi di entrare: la chiave admin della bacheca (admin.html, header x-board-key)
// oppure il proprio account se è in lawnly_admins (card «Inviti tester» nel Profilo dell'app).
// Gli utenti dell'app non vedono nulla di questo: nessuna API utente restituisce costi o codici.
import crypto from 'crypto';
import { cors, sql, readBody, boardRole, authUser, ensureInviteTable, normInvite, USD_PER_EUR } from './_db.js';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // niente 0/O, 1/I/L: si dettano a voce senza errori
const newCode = () => Array.from({ length: 8 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('');
const eur = (usd) => Math.round(Number(usd || 0) / USD_PER_EUR * 10000) / 10000;

export default async function handler(req, res) {
  if (cors(req, res)) return;
  try {
    await ensureInviteTable();
    let who = boardRole(req) === 'admin' ? 'chiave admin' : null;
    if (!who) {
      const u = await authUser(req);
      if (u?.uid && (await sql`select 1 from lawnly_admins where user_id = ${String(u.uid)}`).length) who = String(u.uid);
    }
    // L'app chiede «sono admin?» per mostrare la card: per tutti gli altri risposta negativa, nessun dato.
    if (req.method === 'GET' && req.query?.what === 'me') return res.status(200).json({ admin: !!who });
    if (!who) return res.status(401).json({ error: 'chiave admin mancante o non valida' });
    if (req.method === 'GET' && req.query?.what === 'costs') {
      const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 365);
      let byDay = [], byKind = [], byUser = [];
      if ((await sql`select to_regclass('lawnly_ai_cost') as t`)[0].t) {
        byDay = await sql`select to_char(at at time zone 'Europe/Rome', 'YYYY-MM-DD') as day, count(*)::int as n, sum(usd)::float as usd
          from lawnly_ai_cost where at > now() - make_interval(days => ${days}) group by 1 order by 1 desc`;
        byKind = await sql`select kind, model, count(*)::int as n, sum(usd)::float as usd, avg(output)::int as output
          from lawnly_ai_cost where at > now() - make_interval(days => ${days}) group by 1, 2 order by 4 desc`;
        byUser = await sql`select c.user_id, u.email, count(*)::int as n, sum(c.usd)::float as usd
          from lawnly_ai_cost c left join users u on u.id::text = c.user_id
          where c.at > now() - make_interval(days => ${days}) group by 1, 2 order by 4 desc limit 30`;
      }
      const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
      const sum = (rows) => eur(rows.reduce((s, r) => s + r.usd, 0));
      return res.status(200).json({
        days, budgetEurDay: Number(process.env.AI_DAILY_BUDGET_EUR || 3),
        todayEur: sum(byDay.filter((r) => r.day === today)),
        last7Eur: sum(byDay.slice(0, 7)), totalEur: sum(byDay),
        byDay: byDay.map((r) => ({ day: r.day, n: r.n, eur: eur(r.usd) })),
        byKind: byKind.map((r) => ({ kind: r.kind, model: r.model, n: r.n, output: r.output, eur: eur(r.usd) })),
        byUser: byUser.map((r) => ({ user: r.email || (r.user_id === 'eliminato' ? 'account eliminati' : '#' + r.user_id), n: r.n, eur: eur(r.usd) })),
      });
    }
    if (req.method === 'GET') {
      const rows = await sql`select i.code, i.note, i.created_at, i.used_at, u.email, coalesce(c.email, i.created_by) as created_by
        from lawnly_invites i left join users u on u.id::text = i.used_by left join users c on c.id::text = i.created_by
        order by i.created_at desc limit 300`;
      return res.status(200).json({ invites: rows });
    }
    if (req.method === 'POST') {
      const body = await readBody(req) || {};
      if (body.action === 'invite') {
        const n = Math.min(Math.max(Number(body.n) || 1, 1), 20);
        const note = String(body.note || '').trim().slice(0, 120);
        const codes = Array.from({ length: n }, newCode);
        for (const code of codes) await sql`insert into lawnly_invites (code, note, created_by) values (${code}, ${note}, ${who})`;
        return res.status(200).json({ codes });
      }
      if (body.action === 'revoke') {
        // Solo i codici non ancora usati: quelli usati restano come registro di chi è entrato.
        const rows = await sql`delete from lawnly_invites where code = ${normInvite(body.code)} and used_at is null returning code`;
        return rows.length ? res.status(200).json({ ok: true }) : res.status(404).json({ error: 'codice non trovato o già usato' });
      }
      return res.status(400).json({ error: 'azione non valida' });
    }
    return res.status(405).json({ error: 'metodo non consentito' });
  } catch (e) {
    console.error('[admin]', e.message);
    return res.status(500).json({ error: 'errore del server' });
  }
}
