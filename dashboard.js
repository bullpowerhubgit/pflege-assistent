'use strict';
const URL_ = 'https://zzqthowcgucgqwtapxpv.supabase.co', KEY = 'sb_publishable_I64AU3GFIt_ToLwX8P81kw_IFaPyY7r'; // öffentlicher Schlüssel, Schutz über Zugriffsregeln
const $ = (i) => document.getElementById(i);
const el = (t, a = {}, ...k) => { const n = document.createElement(t); for (const [x, v] of Object.entries(a)) x in n ? (n[x] = v) : n.setAttribute(x, v); n.append(...k.filter((y) => y != null)); return n; };
const ART = {}, STATUS = { offen: 'Offen', in_arbeit: 'In Arbeit', erledigt: 'Erledigt' }, DR = { notfall: 'Notfall', dringend: 'Dringend', normal: 'Normal' };
let sitz = null, betriebe = [], b = null, filter = 'offen', liste = [], bekannt = null, takt = null;
try { sitz = JSON.parse(sessionStorage.getItem('sitzung')); } catch { /* ohne Speicher weiter */ }

const info = (t) => { $('info').textContent = t; $('info').hidden = false; clearTimeout(info.t); info.t = setTimeout(() => ($('info').hidden = true), 5000); };
const zeig = (w) => ['login', 'start', 'app'].forEach((i) => ($(i).hidden = i !== w));
function merke(s) { sitz = s && { a: s.access_token, r: s.refresh_token, bis: Date.now() + (s.expires_in - 60) * 1000 }; try { sitz ? sessionStorage.setItem('sitzung', JSON.stringify(sitz)) : sessionStorage.removeItem('sitzung'); } catch { /* egal */ } }
function raus() { merke(null); clearInterval(takt); b = null; bekannt = null; liste = []; $('liste').replaceChildren(); $('gebucht').replaceChildren(); zeig('login'); }

async function auth(pfad, body) {
  const r = await fetch(`${URL_}/auth/v1/${pfad}`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error({ invalid_credentials: 'E-Mail oder Passwort stimmt nicht.', email_not_confirmed: 'Bitte zuerst den Link in der Bestätigungsmail öffnen.', user_already_exists: 'Dieses Konto gibt es schon.' }[j.error_code] || 'Anmeldung nicht möglich. Bitte später erneut versuchen.');
  return j;
}
let erneuern = null;
async function api(pfad, o = {}) {
  if (sitz && Date.now() > sitz.bis) {
    erneuern ??= auth('token?grant_type=refresh_token', { refresh_token: sitz.r }).then(merke).finally(() => (erneuern = null));
    try { await erneuern; } catch { raus(); throw new Error('Bitte neu anmelden.'); }
  }
  const h = { apikey: KEY, 'Content-Type': 'application/json', ...(o.prefer && { Prefer: o.prefer }) };
  if (sitz) h.Authorization = `Bearer ${sitz.a}`;
  const r = await fetch(`${URL_}/rest/v1/${pfad}`, { method: o.method || 'GET', headers: h, body: o.body && JSON.stringify(o.body) });
  if (r.status === 401 && sitz) { raus(); throw new Error('Bitte neu anmelden.'); }
  if (!r.ok) throw new Error('Das hat nicht geklappt. Bitte noch einmal versuchen.');
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
const tun = (f) => async (e) => { e?.preventDefault?.(); const k = e?.submitter; if (k) k.disabled = true; try { await f(e); } catch (x) { info(x.message || 'Keine Verbindung.'); } finally { if (k) k.disabled = false; } };

async function laden() {
  const [arten, br] = await Promise.all([api('anliegen_arten?select=id,name'), api('branchen?select=id,name,gruppe&order=sortierung')]);
  arten.forEach((a) => (ART[a.id] = a.name));
  for (const s of ['b-br', 'e-branche']) {
    const g = {}; br.forEach((x) => (g[x.gruppe] ??= el('optgroup', { label: x.gruppe })).append(el('option', { value: x.id }, x.name)));
    $(s).replaceChildren(...Object.values(g));
  }
  betriebe = await api('betriebe?select=*&order=name');
  if (!betriebe.length) return zeig('start');
  $('wahl').hidden = betriebe.length < 2; $('wahl').replaceChildren(...betriebe.map((x) => el('option', { value: x.id }, x.name)));
  zeig('app'); waehle(betriebe[0].id);
}
function waehle(id) {
  b = betriebe.find((x) => x.id === id); bekannt = null; $('titel').textContent = b.name; $('wahl').value = id;
  for (const f of ['name', 'branche', 'oeffnungszeiten', 'adresse', 'bereitschaft', 'infos', 'meldung_email', 'loeschfrist_tage']) $('e-' + f).value = b[f] ?? '';
  $('e-tel').textContent = b.telefonnummer || 'noch nicht verbunden';
  reiter('anliegen'); clearInterval(takt); takt = setInterval(() => !document.hidden && hole().catch(() => {}), 15000);
}
function reiter(t) {
  document.querySelectorAll('[role=tab]').forEach((x) => x.setAttribute('aria-selected', x.dataset.t === t));
  ['anliegen', 'termine', 'einst'].forEach((x) => ($('t-' + x).hidden = x !== t));
  if (t === 'anliegen') tun(hole)(); if (t === 'termine') tun(termine)();
}
async function hole() {
  const id = b.id, neu = await api(`anliegen?select=*&betrieb_id=eq.${id}&order=erstellt_am.desc&limit=500`);
  if (!b || b.id !== id) return; // Betrieb wurde inzwischen gewechselt
  if (bekannt) { const n = neu.filter((x) => !bekannt.has(x.id)); if (n.length) info(n.some((x) => x.dringlichkeit === 'notfall') ? 'NOTFALL eingegangen' : `${n.length} neue Anliegen`); }
  bekannt = new Set(neu.map((x) => x.id));
  const gleich = JSON.stringify(neu) === JSON.stringify(liste); liste = neu;
  if (!gleich || !$('liste').children.length) male();
}
const rang = { notfall: 0, dringend: 1, normal: 2 };
const sicht = () => { const s = $('such').value.trim().toLowerCase(); return liste.filter((x) => x.status === filter && (!s || [x.name, x.telefon, x.zusammenfassung, ART[x.art]].join(' ').toLowerCase().includes(s))).sort((x, y) => (filter === 'erledigt' ? 0 : rang[x.dringlichkeit] - rang[y.dringlichkeit]) || y.erstellt_am.localeCompare(x.erstellt_am)); };
const datum = (d) => new Date(d).toLocaleString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
function male() {
  document.querySelectorAll('[data-f]').forEach((k) => { k.setAttribute('aria-pressed', k.dataset.f === filter); k.textContent = `${STATUS[k.dataset.f]} (${liste.filter((x) => x.status === k.dataset.f).length})`; });
  const v = sicht();
  if (!v.length) return $('liste').replaceChildren(el('p', { className: 'leer' }, filter === 'offen' && !$('such').value ? 'Keine offenen Anliegen. Alles erledigt.' : 'Nichts gefunden.'));
  $('liste').replaceChildren(...v.map((x) => {
    const setz = (s) => tun(async () => { await api(`anliegen?id=eq.${x.id}`, { method: 'PATCH', body: { status: s } }); x.status = s; male(); });
    return el('article', { className: 'a ' + x.dringlichkeit },
      el('div', { className: 'kopf' }, el('b', {}, ART[x.art] || x.art), el('span', { className: 'm ' + x.dringlichkeit }, DR[x.dringlichkeit] + (x.warnzeichen ? ': ' + x.warnzeichen : '')), x.sprache !== 'de' ? el('span', { className: 'm' }, 'Sprache: ' + x.sprache) : null, el('span', { className: 'zeit' }, datum(x.erstellt_am))),
      el('p', {}, x.zusammenfassung),
      el('div', { className: 'wer' }, x.name || 'Ohne Namen', x.geburtsdatum ? `, geb. ${x.geburtsdatum}` : '', ' · ', x.telefon ? el('a', { href: 'tel:' + x.telefon }, x.telefon) : 'keine Nummer'),
      el('div', { className: 'reihe', style: 'margin:12px 0 0' }, x.status === 'offen' ? el('button', { onclick: setz('in_arbeit') }, 'Übernehmen') : null, x.status !== 'erledigt' ? el('button', { className: 'p', onclick: setz('erledigt') }, 'Erledigt') : el('button', { onclick: setz('offen') }, 'Wieder öffnen')));
  }));
}
async function termine() {
  const t = await api(`termine?select=*&betrieb_id=eq.${b.id}&beginn=gte.${new Date().toISOString()}&order=beginn&limit=1000`);
  const g = t.filter((x) => x.gebucht);
  $('gebucht').replaceChildren(...(g.length ? g.map((x) => el('div', { className: 'a' }, el('div', { className: 'kopf' }, el('b', {}, datum(x.beginn)), el('span', { className: 'm' }, x.minuten + ' Min.')), el('div', { className: 'wer' }, x.name, ' · ', x.telefon ? el('a', { href: 'tel:' + x.telefon }, x.telefon) : 'keine Nummer', x.grund ? ' · ' + x.grund : ''))) : [el('p', { className: 'leer' }, 'Noch keine gebuchten Termine.')]));
  $('frei').textContent = `${t.length - g.length} freie Zeiten sind für den Assistenten offen.`;
}
function zelle(v) { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; } // Schutz vor Formeln in Excel

$('f-login').onsubmit = tun(async () => { merke(await auth('token?grant_type=password', { email: $('mail').value, password: $('pw').value })); $('pw').value = ''; await laden(); });
$('neu').onclick = tun(async () => { if (!$('f-login').reportValidity()) return; const r = await auth('signup', { email: $('mail').value, password: $('pw').value }); $('pw').value = ''; if (r.access_token) { merke(r); await laden(); } else info('Bitte den Link in der Bestätigungsmail öffnen und dann anmelden.'); });
$('f-start').onsubmit = tun(async () => { await api('rpc/betrieb_anlegen', { method: 'POST', body: { p_name: $('b-name').value.trim(), p_branche: $('b-br').value } }); await laden(); reiter('einst'); });
$('raus').onclick = () => { const t = sitz?.a; raus(); if (t) fetch(`${URL_}/auth/v1/logout`, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${t}` } }).catch(() => {}); };
$('wahl').onchange = (e) => waehle(e.target.value);
document.querySelectorAll('[role=tab]').forEach((x) => (x.onclick = () => reiter(x.dataset.t)));
document.querySelectorAll('[data-f]').forEach((x) => (x.onclick = () => { filter = x.dataset.f; male(); }));
$('such').oninput = male;
$('csv').onclick = () => {
  const z = [['Eingang', 'Art', 'Dringlichkeit', 'Name', 'Telefon', 'Geburtsdatum', 'Zusammenfassung', 'Status'], ...sicht().map((x) => [datum(x.erstellt_am), ART[x.art], DR[x.dringlichkeit], x.name, x.telefon, x.geburtsdatum, x.zusammenfassung, STATUS[x.status]])];
  const u = URL.createObjectURL(new Blob(['\ufeff' + z.map((r) => r.map(zelle).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  el('a', { href: u, download: 'anliegen.csv' }).click(); setTimeout(() => URL.revokeObjectURL(u), 1000);
};
['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].forEach((t, i) => $('tage').append(el('label', { style: 'margin:0' }, el('input', { type: 'checkbox', value: i + 1, checked: i < 5, style: 'width:auto' }), ' ' + t)));
$('f-term').onsubmit = tun(async () => {
  const tage = [...document.querySelectorAll('#tage input:checked')].map((x) => +x.value), m = +$('min').value, aus = [];
  const [h1, m1] = $('z1').value.split(':').map(Number), [h2, m2] = $('z2').value.split(':').map(Number), [j, mo, ta] = $('d1').value.split('-').map(Number);
  const ende = new Date($('d2').value + 'T23:59:59');
  for (let i = 0; i < 366; i++) {
    const d = new Date(j, mo - 1, ta + i); if (d > ende) break;
    if (!tage.includes(d.getDay() || 7)) continue;
    for (let x = h1 * 60 + m1; x + m <= h2 * 60 + m2; x += m) { const s = new Date(j, mo - 1, ta + i, 0, x); if (s > new Date()) aus.push({ betrieb_id: b.id, beginn: s.toISOString(), minuten: m, terminart: 'Termin' }); }
  }
  if (!aus.length) return info('In diesem Zeitraum entstehen keine Zeiten.');
  if (aus.length > 2000) return info('Bitte einen kürzeren Zeitraum wählen.');
  await api('termine?on_conflict=betrieb_id,beginn,terminart', { method: 'POST', body: aus, prefer: 'resolution=ignore-duplicates,return=minimal' });
  info('Zeiten angelegt.'); await termine();
});
$('f-einst').onsubmit = tun(async () => {
  const w = {}; for (const f of ['name', 'branche', 'oeffnungszeiten', 'adresse', 'bereitschaft', 'infos']) w[f] = $('e-' + f).value.trim();
  w.meldung_email = $('e-meldung_email').value.trim() || null; w.loeschfrist_tage = +$('e-loeschfrist_tage').value;
  const r = await api(`betriebe?id=eq.${b.id}`, { method: 'PATCH', body: w, prefer: 'return=representation' });
  if (!r?.length) return info('Nur die Leitung darf das ändern.');
  Object.assign(b, r[0]); $('titel').textContent = b.name; info('Gespeichert. Gilt ab dem nächsten Anruf.');
});
if (sitz) tun(laden)(); else zeig('login');
