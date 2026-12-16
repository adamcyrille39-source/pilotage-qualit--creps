// API de « Pilotage qualité » : comptes, sessions, coffre chiffré, invitations.
// Le serveur ne voit jamais les données en clair : il stocke un coffre chiffré
// dans le navigateur (AES-256) et des empreintes de clés d'authentification.
import { getStore } from '@netlify/blobs';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const MAX_ACCOUNTS = 5;
const MIN_ACCOUNTS = 2;
const SESSION_H = 8;
const INVITE_DAYS = 7;
const ROLES = ['form', 'adm', 'all'];
const ROLE_LABEL = { form: 'Responsable formation', adm: 'Responsable administratif', all: 'Accès complet' };

// Stockage en Europe (Francfort), lecture forte pour voir immédiatement chaque écriture.
const store = () => globalThis.__TEST_STORE__ || getStore({ name: 'pilotage-qualite', consistency: 'strong', region: 'eu-central-1' });
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const err = (status, message) => json({ error: message }, status);
const sha = (s) => createHash('sha256').update(String(s)).digest('hex');
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
const b64u = (b) => Buffer.from(b).toString('base64url');
const cleanId = (s) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9._@-]/g, '').slice(0, 60);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isWrap = (w) => w && typeof w.iv === 'string' && typeof w.ct === 'string' && w.iv.length < 64 && w.ct.length < 400;
const isAuth = (a) => typeof a === 'string' && a.length >= 40 && a.length < 100;
const isSalt = (s) => typeof s === 'string' && s.length >= 16 && s.length < 64;

async function secret() {
  const st = store();
  let s = await st.get('secret', { type: 'json' });
  if (!s) { s = { k: b64u(randomBytes(32)) }; await st.setJSON('secret', s); }
  return s.k;
}
// Chaque écriture n'aboutit que si le coffre n'a pas changé depuis sa lecture (étiquette ETag).
const ETAG = new WeakMap();
class Conflict extends Error {}
async function loadVault() { const r = await store().getWithMetadata('vault', { type: 'json' }); if (!r || !r.data) return null; ETAG.set(r.data, r.etag); return r.data; }
async function saveVault(v) { const etag = ETAG.get(v); const r = await store().setJSON('vault', v, etag ? { onlyIfMatch: etag } : { onlyIfNew: true }); if (r && r.modified === false) throw new Conflict('conflit'); if (r && r.etag) ETAG.set(v, r.etag); }

async function sign(payload) {
  const k = await secret();
  const body = b64u(JSON.stringify(payload));
  return body + '.' + createHmac('sha256', k).update(body).digest('base64url');
}
async function verify(req) {
  const h = req.headers.get('authorization') || '';
  const t = h.startsWith('Bearer ') ? h.slice(7) : '';
  const [body, mac] = t.split('.');
  if (!body || !mac) return null;
  const k = await secret();
  if (!same(mac, createHmac('sha256', k).update(body).digest('base64url'))) return null;
  try { const p = JSON.parse(Buffer.from(body, 'base64url').toString()); return p.exp > Date.now() ? p : null; } catch { return null; }
}
// Un compte se retrouve par son identifiant ou par son adresse e-mail.
const findAcc = (v, x) => { const k = cleanId(x); return v && k ? v.accounts.find((a) => a.id === k || (a.email && a.email.toLowerCase() === k)) : null; };
const meta = (a) => ({ id: a.id, nom: a.nom || '', email: a.email || '', role: a.role, admin: !!a.admin, created: a.created });
const fakeSalt = async (id) => createHmac('sha256', await secret()).update('salt:' + id).digest('base64').slice(0, 24);

async function sendMail(to, subject, html) {
  const key = process.env.BREVO_API_KEY, from = process.env.MAIL_FROM;
  if (!key || !from || !to) return false;
  try {
    const r = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': key, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ sender: { email: from, name: process.env.MAIL_NAME || 'Pilotage qualité' }, to: [{ email: to }], subject, htmlContent: html }),
    });
    return r.ok;
  } catch { return false; }
}
const mailFrame = (title, body) => `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#231F20"><h2 style="color:#175E3D">${title}</h2>${body}<p style="color:#5E5754;font-size:12px;margin-top:24px">Message automatique de l'outil Pilotage qualité · Kaliop &amp; Moi</p></div>`;

export default async (req) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/(\.netlify\/functions\/api|api)/, '') || '/';
  const method = req.method;
  let body = {};
  if (method !== 'GET') { try { body = await req.json(); } catch { body = {}; } }
  const origin = url.origin;

  try {
    // ---------- état public ----------
    if (path === '/state' && method === 'GET') {
      const v = await loadVault();
      return json({ initialized: !!v, org: v ? v.org : null, setupCodeRequired: !process.env.SETUP_CODE ? 'missing' : true, mail: !!(process.env.BREVO_API_KEY && process.env.MAIL_FROM) });
    }

    // ---------- création de l'espace ----------
    if (path === '/setup' && method === 'POST') {
      if (!process.env.SETUP_CODE) return err(403, "La variable SETUP_CODE n'est pas définie sur Netlify : création impossible.");
      if (!same(sha(body.setupCode || ''), sha(process.env.SETUP_CODE))) return err(403, 'Code de création incorrect.');
      if (await loadVault()) return err(409, "L'espace existe déjà.");
      const a = body.account || {}, id = cleanId(a.id);
      if (!id || !isSalt(a.salt) || !isWrap(a.wrap) || !isAuth(a.auth) || !ROLES.includes(a.role)) return err(400, 'Compte invalide.');
      const rc = body.recovery || {};
      if (!isSalt(rc.salt) || !isWrap(rc.wrap) || !isAuth(rc.auth)) return err(400, 'Clé de secours invalide.');
      if (!body.data || typeof body.data.ct !== 'string') return err(400, 'Données invalides.');
      const v = {
        org: String(body.org || 'Établissement').slice(0, 120), created: new Date().toISOString(), version: 1, updated: Date.now(), updatedBy: id,
        data: body.data,
        accounts: [{ id, nom: String(a.nom || '').slice(0, 80), email: String(a.email || '').slice(0, 120), role: a.role, admin: true, salt: a.salt, wrap: a.wrap, auth: sha(a.auth), created: new Date().toISOString() }],
        recovery: { salt: rc.salt, wrap: rc.wrap, auth: sha(rc.auth) }, invites: [], fails: {},
      };
      await saveVault(v);
      return json({ ok: true });
    }

    // ---------- connexion ----------
    if (path === '/salt' && method === 'POST') {
      const v = await loadVault(); const id = cleanId(body.id);
      const a = findAcc(v, body.id);
      return json({ salt: a ? a.salt : await fakeSalt(id) });
    }
    if (path === '/login' && method === 'POST') {
      const v = await loadVault(); if (!v) return err(404, "L'espace n'est pas encore créé.");
      const a0 = findAcc(v, body.id), id = a0 ? a0.id : cleanId(body.id), f = v.fails[id] || { n: 0, until: 0 };
      if (f.until > Date.now()) return err(429, 'Trop de tentatives : réessayez dans quelques minutes.');
      const a = a0;
      if (!a || !isAuth(body.auth) || !same(sha(body.auth), a.auth)) {
        f.n++; if (f.n >= 5) { f.until = Date.now() + 10 * 60 * 1000; f.n = 0; }
        v.fails[id] = f; await saveVault(v);
        return err(401, 'Identifiant ou mot de passe incorrect.');
      }
      if (v.fails[id]) { delete v.fails[id]; await saveVault(v); }
      const token = await sign({ id, exp: Date.now() + SESSION_H * 3600 * 1000 });
      return json({ token, me: meta(a), wrap: a.wrap, org: v.org });
    }

    // ---------- clé de secours ----------
    if (path === '/recovery' && method === 'POST') {
      const v = await loadVault(); if (!v) return err(404, 'Espace inexistant.');
      return json({ salt: v.recovery.salt, wrap: v.recovery.wrap });
    }
    if (path === '/recover' && method === 'POST') {
      const v = await loadVault(); if (!v) return err(404, 'Espace inexistant.');
      const f = v.fails['#recovery'] || { n: 0, until: 0 };
      if (f.until > Date.now()) return err(429, 'Trop de tentatives : réessayez plus tard.');
      if (!isAuth(body.rauth) || !same(sha(body.rauth), v.recovery.auth)) { f.n++; if (f.n >= 5) { f.until = Date.now() + 30 * 60 * 1000; f.n = 0; } v.fails['#recovery'] = f; await saveVault(v); return err(401, 'Clé de secours incorrecte.'); }
      const a = findAcc(v, body.id);
      // la clé de secours vient d'être vérifiée : on peut rappeler les identifiants existants
      if (!a) return err(404, 'Identifiant inconnu. Comptes existants : ' + v.accounts.map((x) => x.id + (x.email ? ' (' + x.email + ')' : '')).join(', ') + '.');
      if (!isSalt(body.salt) || !isWrap(body.wrap) || !isAuth(body.auth)) return err(400, 'Données invalides.');
      Object.assign(a, { salt: body.salt, wrap: body.wrap, auth: sha(body.auth) }); delete v.fails[a.id]; delete v.fails['#recovery'];
      await saveVault(v);
      return json({ ok: true });
    }

    // ---------- mot de passe oublié : prévient les gestionnaires ----------
    if (path === '/forgot' && method === 'POST') {
      const v = await loadVault();
      const a = findAcc(v, body.id);
      let mailed = false;
      if (a) for (const g of v.accounts.filter((x) => x.admin && x.email)) {
        mailed = (await sendMail(g.email, `Demande de réinitialisation · ${v.org}`, mailFrame('Mot de passe oublié', `<p>L'utilisateur <b>${esc(a.nom || a.id)}</b> (identifiant <b>${esc(a.id)}</b>) demande la réinitialisation de son mot de passe.</p><p>Connectez-vous à <a href="${origin}">l'outil</a>, menu <b>Accès</b>, puis « Réinitialiser » sur son compte.</p>`))) || mailed;
      }
      return json({ ok: true, mailed });
    }

    // ---------- invitations (lecture et acceptation publiques) ----------
    if (path === '/invite/get' && method === 'POST') {
      const v = await loadVault(); const i = v && v.invites.find((x) => x.iid === body.iid && x.exp > Date.now());
      if (!i) return err(404, 'Invitation inconnue ou expirée.');
      return json({ type: i.type, id: i.id || '', email: i.email, nom: i.nom, role: i.role, salt: i.salt, wrap: i.wrap, org: v.org, by: i.byNom });
    }
    if (path === '/invite/accept' && method === 'POST') {
      const v = await loadVault(); const i = v && v.invites.find((x) => x.iid === body.iid && x.exp > Date.now());
      if (!i) return err(404, 'Invitation inconnue ou expirée.');
      const f = v.fails['#inv' + i.iid] || { n: 0 };
      if (!isAuth(body.iauth) || !same(sha(body.iauth), i.auth)) { f.n++; v.fails['#inv' + i.iid] = f; if (f.n >= 5) v.invites = v.invites.filter((x) => x !== i); await saveVault(v); return err(401, f.n >= 5 ? 'Trop d\'essais : invitation annulée, demandez-en une nouvelle.' : "Code d'activation incorrect."); }
      if (!isSalt(body.salt) || !isWrap(body.wrap) || !isAuth(body.auth)) return err(400, 'Données invalides.');
      if (i.type === 'reset') {
        const a = v.accounts.find((x) => x.id === i.id); if (!a) return err(404, 'Compte supprimé.');
        Object.assign(a, { salt: body.salt, wrap: body.wrap, auth: sha(body.auth) }); delete v.fails[a.id];
      } else {
        const id = cleanId(body.id); if (!id) return err(400, 'Identifiant invalide.');
        if (v.accounts.some((x) => x.id === id)) return err(409, 'Cet identifiant est déjà pris.');
        if (v.accounts.length >= MAX_ACCOUNTS) return err(409, `Nombre maximal de ${MAX_ACCOUNTS} accès atteint.`);
        v.accounts.push({ id, nom: String(body.nom || i.nom || '').slice(0, 80), email: i.email, role: i.role, admin: !!i.admin, salt: body.salt, wrap: body.wrap, auth: sha(body.auth), created: new Date().toISOString() });
      }
      v.invites = v.invites.filter((x) => x !== i); delete v.fails['#inv' + i.iid];
      await saveVault(v);
      return json({ ok: true });
    }

    // ---------- routes authentifiées ----------
    const s = await verify(req);
    if (!s) return err(401, 'Session expirée : reconnectez-vous.');
    const v = await loadVault(); if (!v) return err(404, 'Espace inexistant.');
    const me = v.accounts.find((x) => x.id === s.id);
    if (!me) return err(401, 'Ce compte a été supprimé.');
    const pub = () => ({ version: v.version, updated: v.updated, updatedBy: v.updatedBy, accounts: v.accounts.map(meta), invites: v.invites.filter((x) => x.exp > Date.now()).map((x) => ({ iid: x.iid, type: x.type, id: x.id, email: x.email, nom: x.nom, role: x.role, exp: x.exp })), org: v.org, mail: !!(process.env.BREVO_API_KEY && process.env.MAIL_FROM) });

    if (path === '/version' && method === 'GET') return json({ version: v.version, updated: v.updated, updatedBy: v.updatedBy });
    if (path === '/vault' && method === 'GET') return json({ ...pub(), data: v.data, me: meta(me) });
    if (path === '/vault' && method === 'PUT') {
      if (!body.data || typeof body.data.ct !== 'string') return err(400, 'Données invalides.');
      if (body.base !== v.version) return json({ conflict: true, version: v.version }, 409);
      v.data = body.data; v.version++; v.updated = Date.now(); v.updatedBy = me.id;
      if (body.org) v.org = String(body.org).slice(0, 120);
      await saveVault(v);
      return json({ ok: true, version: v.version, updated: v.updated });
    }
    if (path === '/me/password' && method === 'POST') {
      if (!isAuth(body.oldAuth) || !same(sha(body.oldAuth), me.auth)) return err(401, 'Mot de passe actuel incorrect.');
      if (!isSalt(body.salt) || !isWrap(body.wrap) || !isAuth(body.auth)) return err(400, 'Données invalides.');
      Object.assign(me, { salt: body.salt, wrap: body.wrap, auth: sha(body.auth) });
      if (body.nom != null) me.nom = String(body.nom).slice(0, 80);
      if (body.email != null) me.email = String(body.email).slice(0, 120);
      await saveVault(v); return json({ ok: true });
    }
    if (path === '/me/profile' && method === 'POST') {
      if (body.nom != null) me.nom = String(body.nom).slice(0, 80);
      if (body.email != null) me.email = String(body.email).slice(0, 120);
      await saveVault(v); return json({ ok: true, ...pub() });
    }

    // ---------- gestion des accès (gestionnaires) ----------
    if (!me.admin) return err(403, 'Réservé aux gestionnaires des accès.');
    if (path === '/accounts/invite' && method === 'POST') {
      const type = body.type === 'reset' ? 'reset' : 'invite';
      if (!isSalt(body.salt) || !isWrap(body.wrap) || !isAuth(body.auth)) return err(400, 'Données invalides.');
      let target = null;
      if (type === 'reset') { target = v.accounts.find((x) => x.id === cleanId(body.id)); if (!target) return err(404, 'Compte inconnu.'); }
      else {
        if (!ROLES.includes(body.role)) return err(400, 'Rôle invalide.');
        const pending = v.invites.filter((x) => x.type === 'invite' && x.exp > Date.now()).length;
        if (v.accounts.length + pending >= MAX_ACCOUNTS) return err(409, `Limite de ${MAX_ACCOUNTS} accès atteinte (comptes et invitations en attente).`);
      }
      const iid = b64u(randomBytes(12));
      const inv = { iid, type, id: target ? target.id : '', email: String((target ? target.email : body.email) || '').slice(0, 120), nom: String((target ? target.nom : body.nom) || '').slice(0, 80), role: target ? target.role : body.role, admin: target ? target.admin : !!body.admin, salt: body.salt, wrap: body.wrap, auth: sha(body.auth), exp: Date.now() + INVITE_DAYS * 86400000, by: me.id, byNom: me.nom || me.id };
      v.invites = v.invites.filter((x) => x.exp > Date.now() && !(type === 'reset' && x.type === 'reset' && x.id === inv.id));
      v.invites.push(inv); await saveVault(v);
      const link = `${origin}/#invite=${iid}~${body.linkPart || ''}`;
      const title = type === 'reset' ? 'Réinitialisation de votre mot de passe' : 'Invitation à l\'espace Pilotage qualité';
      const mailed = inv.email ? await sendMail(inv.email, `${title} · ${v.org}`, mailFrame(title, `<p>Bonjour${inv.nom ? ' ' + esc(inv.nom) : ''},</p><p>${esc(me.nom || me.id)} ${type === 'reset' ? 'a réinitialisé votre accès' : 'vous invite à rejoindre l\'espace qualité'} de <b>${esc(v.org)}</b> (${esc(ROLE_LABEL[inv.role])}).</p><p><a href="${link}" style="background:#175E3D;color:#fff;padding:10px 16px;border-radius:999px;text-decoration:none">${type === 'reset' ? 'Choisir un nouveau mot de passe' : 'Créer mon accès'}</a></p><p>Le <b>code d'activation</b> vous sera communiqué par ${esc(me.nom || me.id)}, par téléphone ou SMS. Le lien est valable ${INVITE_DAYS} jours.</p>`)) : false;
      return json({ ok: true, iid, mailed, ...pub() });
    }
    if (path === '/accounts/cancel' && method === 'POST') { v.invites = v.invites.filter((x) => x.iid !== body.iid); await saveVault(v); return json({ ok: true, ...pub() }); }
    if (path === '/accounts/update' && method === 'POST') {
      const a = v.accounts.find((x) => x.id === cleanId(body.id)); if (!a) return err(404, 'Compte inconnu.');
      if (body.role && ROLES.includes(body.role)) a.role = body.role;
      if (body.admin != null) { if (!body.admin && a.admin && v.accounts.filter((x) => x.admin).length <= 1) return err(409, 'Il faut au moins un gestionnaire des accès.'); a.admin = !!body.admin; }
      await saveVault(v); return json({ ok: true, ...pub() });
    }
    if (path === '/accounts/delete' && method === 'POST') {
      const a = v.accounts.find((x) => x.id === cleanId(body.id)); if (!a) return err(404, 'Compte inconnu.');
      if (a.id === me.id) return err(409, 'Vous ne pouvez pas supprimer votre propre compte.');
      if (v.accounts.length <= MIN_ACCOUNTS) return err(409, `Il faut garder au moins ${MIN_ACCOUNTS} accès : invitez quelqu'un avant de supprimer ce compte.`);
      if (a.admin && v.accounts.filter((x) => x.admin).length <= 1) return err(409, 'Il faut au moins un gestionnaire des accès.');
      v.accounts = v.accounts.filter((x) => x !== a); await saveVault(v); return json({ ok: true, ...pub() });
    }
    if (path === '/recovery/replace' && method === 'POST') {
      if (!isSalt(body.salt) || !isWrap(body.wrap) || !isAuth(body.auth)) return err(400, 'Données invalides.');
      v.recovery = { salt: body.salt, wrap: body.wrap, auth: sha(body.auth) }; await saveVault(v); return json({ ok: true });
    }
    return err(404, 'Route inconnue.');
  } catch (e) {
    if (e instanceof Conflict) return err(409, 'Modification simultanée : réessayez.');
    return err(500, 'Erreur du serveur : ' + (e && e.message ? e.message : 'inconnue'));
  }
};

export const config = { path: '/api/*' };
