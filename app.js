/* GaByDaiLy · app.js (v1)
   3 pestañas: Inicio · Turnos 7/7 · Economía
   Datos en IndexedDB de este dispositivo. Este archivo NO contiene datos personales:
   saldos, préstamos y cuadrante se cargan importando el JSON de datos iniciales. */
'use strict';

/* ---------- Utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const x = parse(s); x.setDate(x.getDate() + n); return iso(x); };
const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const todayIso = () => iso(new Date());
const dowIdx = (d) => (d.getDay() + 6) % 7; // 0 = lunes
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const DAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const DAYS_S = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MON_S = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const fmt = (n, dec = 2) => new Intl.NumberFormat('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: 'always' }).format(Object.is(n, -0) || !Number.isFinite(n) ? 0 : n);
const eur = (n) => fmt(n).replace('-', '−') + ' €';
const eurS = (n) => (n > 0 ? '+' : '') + eur(n);
const inEur = (n) => (Number.isFinite(n) ? n.toFixed(2).replace('.', ',') : '');
const hrs = (n) => String(r2(n)).replace('.', ',') + ' h';
const longDate = (s) => { const d = parse(s); return `${cap(DAYS[dowIdx(d)])}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`; };
const shortDate = (s) => { const d = parse(s); return `${d.getDate()} ${MON_S[d.getMonth()]}`; };
const fullDate = (s) => `${shortDate(s)} ${s.slice(0, 4)}`;
const relDate = (s) => { const n = diffDays(todayIso(), s); return n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : n === -1 ? 'Ayer' : `${cap(DAYS[dowIdx(parse(s))].slice(0, 3))} ${shortDate(s)}${s.slice(0, 4) !== todayIso().slice(0, 4) ? ' ' + s.slice(0, 4) : ''}`; };
const ymAdd = (ym, n) => { const [y, m] = ym.split('-').map(Number), d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const ymName = (ym) => `${cap(MONTHS[+ym.slice(5) - 1])} ${ym.slice(0, 4)}`;
const monthLast = (ym) => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };
const dueDate = (ym, day) => `${ym}-${pad(Math.min(day, monthLast(ym)))}`;
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const numOk = (v) => typeof v === 'number' && Number.isFinite(v);
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(parse(s)) === s;
const isYm = (s) => typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);

/* Importes: admite "12.50", "12,50 €", "€1.234,56", "1,234.56"… */
function parseAmount(v) {
  let s = String(v ?? '').replace(/−/g, '-').replace(/[^\d.,-]/g, '');
  const neg = s.startsWith('-'); s = s.replace(/-/g, '');
  const c = s.lastIndexOf(','), p = s.lastIndexOf('.');
  if (c >= 0 && p >= 0) s = c > p ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (c >= 0) s = s.replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  if (!/^\d*\.?\d*$/.test(s) || !/\d/.test(s)) return NaN;
  const n = r2(parseFloat(s));
  return neg ? -n : n;
}

/* ---------- Iconos ---------- */
const IC = {
  inicio: '<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  turnos: '<rect x="3.5" y="5" width="17" height="16" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h3M13 14h3M8 17.5h3"/>',
  economia: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3.5"/><path d="M4 7.5V18a2.5 2.5 0 0 0 2.5 2.5H19a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 19 8.5H5"/><circle cx="16.5" cy="14.5" r="1.2"/>'
};
const icon = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
const CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const GEAR = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';

/* ---------- Catálogos ---------- */
const SHIFTS = {
  M: { n: 'Mañana', t: 'Turno de Mañana', work: true },
  T: { n: 'Tarde', t: 'Turno de Tarde', work: true },
  N: { n: 'Noche', t: 'Turno de Noche', work: true },
  L: { n: 'Libre', t: 'Libre' },
  AP: { n: 'Asuntos propios', t: 'Asuntos propios' },
  V: { n: 'Vacaciones', t: 'Vacaciones' },
  X: { n: 'Extra', t: 'Servicio extra', work: true }
};
const SHIFT_TAG = { M: 'M', T: 'T', N: 'N', L: 'L', AP: 'AP', V: 'Vac', X: 'Ext' };
const CATS = {
  super: { n: 'Supermercado', e: '🛒', c: '#22c55e' },
  ocio: { n: 'Ocio y Restauración', e: '🍽️', c: '#f97316' },
  gas: { n: 'Gasolina / Carga', e: '⛽', c: '#38bdf8' },
  compras: { n: 'Compras / Online', e: '📦', c: '#f5b82e' },
  hogar: { n: 'Hogar / Niños', e: '🏠', c: '#ec4899' },
  recibos: { n: 'Recibos / Préstamos', e: '🧾', c: '#8b5cf6' },
  ingreso: { n: 'Ingreso', e: '💶', c: '#4ade80' }
};
const SPEND_CATS = ['super', 'ocio', 'gas', 'compras', 'hogar', 'recibos'];
const TRASPASO = { n: 'Traspaso', e: '🔁', c: '#94a3b8' };
/* Autodetección por comercio (texto sin acentos y en minúsculas). El orden importa. */
const RULES = [
  ['gas', /repsol|tesla|iberdrola|cepsa|moeve|\bshell\b|\bbp\b|\bgalp|ballenoil|plenoil|plenergy|petroprix|petronor|gasolin|supercharg|zunder|ionity|wenea|electrolinera|estacion de servicio/],
  ['super', /mercadona|hiperber|\blidl\b|\baldi\b|carrefour|\bconsum\b|\bdia\b|eroski|alcampo|supermerc|masymas|mas y mas|hipercor|fruter|carnicer|pescader|panader/],
  ['hogar', /\bikea\b|leroy|bricomart|obramat|bricodepot|ferreter|zara home|juguet|toys|prenatal|kiabi|guarder|colegio|escuela|ampa\b|farmacia|pediatr|papeler|tedi\b|\baction\b/],
  ['compras', /amazon|amzn|aliexpress|temu\b|shein|\bzara\b|paypal|\bebay\b|media ?markt|\bfnac\b|corte ingles|decathlon|pccomponentes|\bapple\b|primark|zalando|miravia|wallapop|vinted|pull ?& ?bear|h&m|springfield/],
  ['ocio', /\bbar\b|restaur|\bcafe|cerveceri|pizz|burger|mcdonald|\bkfc\b|kebab|\btapas?\b|taberna|\bmeson\b|asador|sushi|\bwok\b|helader|\bcines?\b|cinesa|yelmo|netflix|spotify|teatro|glovo|just ?eat|uber ?eats|domino|starbucks|hotel|\bpub\b|montaditos|goiko|foster|bodega|chiringuito|gastro|arroceria/],
  ['recibos', /seguro|mapfre|mutua|\bcomunidad\b|aqualia|aigues|movistar|vodafone|\borange\b|\bdigi\b|endesa|naturgy|cofidis|\boney\b/]
];
function detectCat(name) {
  const n = norm(name);
  if (!n) return null;
  if (Object.hasOwn(state.learn, n)) return state.learn[n];
  const r = RULES.find(([, re]) => re.test(n));
  return r ? r[0] : null;
}
const NOTE_KINDS = {
  juicio: { n: 'Juicio', e: '⚖️', re: /juicio|juzgado|vista\b|declarar|citacion/ },
  cita: { n: 'Cita', e: '📅', re: /cita|dentista|medico|pediatra|reunion|fisio|analitica|revision/ },
  gestion: { n: 'Gestión', e: '📋', re: /gestion|llamar|pagar|renovar|enviar|recoger|banco|tramite|itv\b/ },
  comp: { n: 'Compensación', e: '🔄', re: /compensa/ },
  nota: { n: 'Nota', e: '📝', re: /$^/ }
};
const noteKind = (t) => (Object.entries(NOTE_KINDS).find(([, v]) => v.re.test(norm(t))) || ['nota'])[0];

/* ---------- IndexedDB (clave/valor) ---------- */
const DB = {
  db: null, ok: false,
  open() {
    return new Promise((resolve) => {
      try {
        const r = indexedDB.open('gabydaily', 1);
        r.onupgradeneeded = () => { r.result.createObjectStore('kv'); };
        r.onsuccess = () => { DB.db = r.result; DB.ok = true; resolve(true); };
        r.onerror = () => resolve(false);
        r.onblocked = () => resolve(false);
      } catch (e) { resolve(false); }
    });
  },
  /* { ok, v }: así un error de lectura no se confunde con "no hay datos" */
  get(k) {
    return new Promise((resolve) => {
      try { const q = DB.db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => resolve({ ok: true, v: q.result ?? null }); q.onerror = () => resolve({ ok: false }); } catch (e) { resolve({ ok: false }); }
    });
  },
  set(k, v) {
    return new Promise((resolve) => {
      try { const t = DB.db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => resolve(true); t.onerror = () => resolve(false); t.onabort = () => resolve(false); } catch (e) { resolve(false); }
    });
  }
};

/* ---------- Estado ---------- */
const blankState = () => ({
  v: 1, ready: false, rev: 0, avatar: null,
  accounts: [{ id: 'main', kind: 'main', bank: 'Banco', name: 'Cuenta principal', ref: '', bal: 0, ret: 0 }],
  mov: [], loans: [], fixed: [], notes: [], days: {}, learn: {},
  shifts: { start: null, seq: ['M', 'T', 'N'] }
});
let state = blankState();
const ui = { view: 'inicio', calM: null, seg: 'mov', movM: null, q: '', cat: '' };

const str = (v, max = 80) => String(v ?? '').slice(0, max);
const cid = (v) => (typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : uid());
const cnum = (v, d = 0) => (numOk(v) ? r2(v) : d);
/* Valida todo lo que entra (copia importada o base de datos) */
function cleanState(o) {
  const st = blankState();
  if (!isObj(o)) return st;
  st.ready = o.ready !== false; st.rev = numOk(o.rev) ? o.rev : 0;
  if (typeof o.avatar === 'string' && /^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(o.avatar)) st.avatar = o.avatar;
  const arr = (x) => (Array.isArray(x) ? x.filter(isObj) : []);
  st.fixed = arr(o.fixed).filter((f) => isYm(f.next) && numOk(f.amt)).map((f) => ({ id: cid(f.id), name: str(f.name), amt: Math.abs(r2(f.amt)), income: !!f.income, next: f.next, day: clamp(Math.round(cnum(f.day, 1)), 1, 31), est: !!f.est }));
  const acc = arr(o.accounts).map((a) => ({ id: cid(a.id), kind: ['main', 'save', 'joint'].includes(a.kind) ? a.kind : 'save', bank: str(a.bank, 30), name: str(a.name), ref: str(a.ref, 8), bal: cnum(a.bal), ret: Math.max(0, cnum(a.ret)), ...(a.fixed ? { fixed: cid(a.fixed) } : {}) }));
  const m = acc.find((a) => a.kind === 'main');
  if (m) st.accounts = [m, ...acc.filter((a) => a !== m).map((a) => (a.kind === 'main' ? { ...a, kind: 'save' } : a))];
  const ids = new Set(st.accounts.map((a) => a.id));
  st.loans = arr(o.loans).filter((l) => numOk(l.fee) && isYm(l.next)).map((l) => ({ id: cid(l.id), emoji: str(l.emoji || '🏦', 8), name: str(l.name), ref: str(l.ref, 8), fee: Math.abs(r2(l.fee)), left: Math.max(0, Math.round(cnum(l.left))), total: numOk(l.total) ? Math.round(l.total) : null, base: numOk(l.base) ? Math.round(l.base) : Math.max(0, Math.round(cnum(l.left))), pend: numOk(l.pend) ? Math.max(0, r2(l.pend)) : null, next: l.next, day: clamp(Math.round(cnum(l.day, 1)), 1, 31), est: !!l.est }));
  st.mov = arr(o.mov).filter((x) => isDate(x.date) && numOk(x.amt) && 'girt'.includes(x.type) && x.type.length === 1 && ids.has(x.acc) && (x.type !== 't' || ids.has(x.to))).map((x) => ({
    id: cid(x.id), type: x.type, date: x.date, ts: cnum(x.ts), name: str(x.name), cat: Object.hasOwn(CATS, x.cat) ? x.cat : 'compras', amt: r2(x.amt), acc: x.acc, how: str(x.how, 20),
    ...(x.type === 't' ? { to: x.to } : {}), ...(x.loan ? { loan: cid(x.loan), am: cnum(x.am) } : {}), ...(x.fix ? { fix: cid(x.fix) } : {}) }));
  st.notes = arr(o.notes).filter((n) => isDate(n.date)).map((n) => ({ id: cid(n.id), date: n.date, time: /^\d{2}:\d{2}$/.test(n.time) ? n.time : '', text: str(n.text, 300), kind: Object.hasOwn(NOTE_KINDS, n.kind) ? n.kind : 'nota', done: !!n.done }));
  if (isObj(o.days)) for (const d of Object.keys(o.days)) {
    const x = o.days[d]; if (!isDate(d) || !isObj(x)) continue;
    const y = {}; if (Object.hasOwn(SHIFTS, x.s)) y.s = x.s;
    ['hx', 'hn'].forEach((k) => { if (numOk(x[k]) && x[k] > 0) y[k] = Math.min(24, r2(x[k])); });
    if (Object.keys(y).length) st.days[d] = y;
  }
  if (isObj(o.learn)) for (const k of Object.keys(o.learn)) if (SPEND_CATS.includes(o.learn[k]) && k !== '__proto__') st.learn[str(k)] = o.learn[k];
  if (isObj(o.shifts)) {
    if (isDate(o.shifts.start)) st.shifts.start = o.shifts.start;
    if (Array.isArray(o.shifts.seq) && o.shifts.seq.length && o.shifts.seq.every((s) => ['M', 'T', 'N'].includes(s))) st.shifts.seq = o.shifts.seq.slice(0, 12);
  }
  return st;
}

/* ---------- Guardado y sincronía entre pestañas ---------- */
const LS = 'gabydaily.state';
const chan = 'BroadcastChannel' in window ? new BroadcastChannel('gabydaily') : null;
let writing = Promise.resolve(), locked = false;
function save() {
  if (locked) { toast('No se han podido leer tus datos: recarga la app'); return; }
  state.rev++;
  const snap = JSON.parse(JSON.stringify(state));
  writing = writing.then(async () => {
    let ok = false;
    if (DB.ok) ok = await DB.set('state', snap);
    else { try { localStorage.setItem(LS, JSON.stringify(snap)); ok = true; } catch (e) { ok = false; } }
    if (ok) { if (chan) chan.postMessage(snap.rev); } else toast('No se han podido guardar los datos');
  });
}
async function readStore() {
  if (DB.ok) return DB.get('state');
  try { return { ok: true, v: JSON.parse(localStorage.getItem(LS) || 'null') }; } catch (e) { return { ok: false }; }
}
/* Apple Pay abre una pestaña nueva cada vez: las que ya estaban abiertas releen los datos
   para no machacar con una copia antigua lo que se haya guardado en otra. */
async function resync() {
  await writing;
  const r = await readStore();
  if (r.ok && isObj(r.v) && numOk(r.v.rev) && r.v.rev !== state.rev) { state = cleanState(r.v); if (!sheetOpen()) render(true); }
}
if (chan) chan.onmessage = resync;

/* =====================================================================
   LÓGICA: TURNOS
   ===================================================================== */
function baseCode(date) {
  const { start, seq } = state.shifts;
  if (!start || date < start) return null;
  const n = diffDays(start, date);
  return n % 14 < 7 ? seq[Math.floor(n / 14) % seq.length] : 'L';
}
const codeOf = (date) => (state.days[date] && state.days[date].s) || baseCode(date);
const isWork = (c) => !!c && !!SHIFTS[c].work;
function nextDay(date, test) { for (let i = 1; i <= 400; i++) { const d = addDays(date, i); if (test(codeOf(d))) return { date: d, n: i, code: codeOf(d) }; } return null; }
const faltan = (n) => (n === 1 ? 'Falta 1 día' : `Faltan ${n} días`);
function shiftInfo(date) {
  const code = codeOf(date), base = baseCode(date), nw = nextDay(date, isWork), nf = nextDay(date, (c) => c && !isWork(c));
  const enter = nw ? `${faltan(nw.n)} para entrar de ${SHIFTS[nw.code].n}` : '';
  const inBlock = base && base !== 'L', pos = inBlock ? (diffDays(state.shifts.start, date) % 14) + 1 : 0;
  if (!code) return { code: '0', title: enter || 'Cuadrante sin configurar', sub: state.shifts.start ? `Tu cuadrante arranca el ${longDate(state.shifts.start).toLowerCase()}. Hoy no tiene turno asignado.` : 'Configura tu patrón 7/7 en Ajustes.' };
  if (code === 'L') return { code, title: `Libre${enter ? ' · ' + enter : ''}`, sub: nw ? `Entras el ${longDate(nw.date).toLowerCase()}` : '' };
  if (isWork(code)) return { code, title: (inBlock ? `Día ${pos} de 7 · ` : '') + SHIFTS[code].t, sub: nf ? `${nf.n === 1 ? 'Mañana ya no trabajas' : `${plural(nf.n, 'día', 'días')} hasta tu próximo día sin servicio`} · ${longDate(nf.date).toLowerCase()}` : '' };
  return { code, title: (inBlock ? `Día ${pos} de 7 · ` : '') + SHIFTS[code].t, sub: nw ? `Vuelves el ${longDate(nw.date).toLowerCase()} de ${SHIFTS[nw.code].n}` : '' };
}
function shiftStats(from, to) {
  const s = { M: 0, T: 0, N: 0, L: 0, AP: 0, V: 0, X: 0, hx: 0, hn: 0 };
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const c = codeOf(d), x = state.days[d]; if (c) s[c]++;
    if (x) { s.hx += x.hx || 0; s.hn += x.hn || 0; }
  }
  return s;
}
const notesOf = (d) => state.notes.filter((n) => n.date === d).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));

/* =====================================================================
   LÓGICA: ECONOMÍA
   ===================================================================== */
const mainAcc = () => state.accounts[0];
const accBy = (id) => state.accounts.find((a) => a.id === id);
const avail = (a) => r2(a.bal - (a.ret || 0));
const saveAccs = () => state.accounts.filter((a) => a.kind === 'save');
const savings = () => r2(saveAccs().reduce((t, a) => t + a.bal, 0));
const liquid = () => r2(avail(mainAcc()) + savings());
const accLabel = (a) => a.name + (a.ref ? ` (•${a.ref})` : '');

function applyMov(m, sign) {
  const a = accBy(m.acc);
  if (m.type === 't') { const b = accBy(m.to); if (a) a.bal = r2(a.bal - sign * m.amt); if (b) b.bal = r2(b.bal + sign * m.amt); }
  else if (a) a.bal = r2(a.bal + sign * m.amt);
}
function addMov(m) { const x = { id: uid(), ts: Date.now(), ...m }; state.mov.push(x); applyMov(x, 1); return x; }
function delMov(id) {
  const m = state.mov.find((x) => x.id === id); if (!m) return;
  applyMov(m, -1);
  const l = m.loan && state.loans.find((x) => x.id === m.loan);
  if (l) { l.left++; l.next = ymAdd(l.next, -1); if (l.pend != null) l.pend = r2(l.pend + (m.am || 0)); }
  const f = m.fix && state.fixed.find((x) => x.id === m.fix);
  if (f) f.next = ymAdd(f.next, -1);
  state.mov = state.mov.filter((x) => x !== m);
}
const inMonth = (ym) => state.mov.filter((m) => m.date.startsWith(ym));
/* Gasto diario: tarjeta, Apple Pay y online; los recibos y préstamos van aparte */
const cardSpend = (ym) => r2(-inMonth(ym).filter((m) => m.type === 'g' && m.cat !== 'recibos').reduce((t, m) => t + m.amt, 0));
function byCat(ym) {
  const o = {};
  inMonth(ym).forEach((m) => { if (m.type === 'g' || (m.type === 'r' && m.amt < 0)) o[m.cat] = (o[m.cat] || 0) - m.amt; });
  return Object.entries(o).map(([k, v]) => ({ k, v: r2(v) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
}

/* Interés mensual implícito: el que deja la deuda a cero con las cuotas que quedan */
function impliedRate(pend, fee, n) {
  if (!(pend > 0) || pend >= fee * n) return 0;
  let lo = 0, hi = 0.2;
  for (let i = 0; i < 80; i++) { const r = (lo + hi) / 2, pv = fee * (1 - Math.pow(1 + r, -n)) / r; if (pv > pend) lo = r; else hi = r; }
  return (lo + hi) / 2;
}
const loanActive = () => state.loans.filter((l) => l.left > 0);
const loanEnd = (l) => ymAdd(l.next, l.left - 1);
function payLoan(l, amt, date) {
  let am = 0;
  if (l.pend != null) { am = l.left <= 1 ? l.pend : clamp(r2(amt - l.pend * impliedRate(l.pend, l.fee, l.left)), 0, l.pend); l.pend = r2(l.pend - am); }
  l.left--; l.next = ymAdd(l.next, 1);
  addMov({ type: 'r', date, name: l.name, cat: 'recibos', amt: -amt, acc: mainAcc().id, how: 'Recibo', loan: l.id, am });
}
function payFixed(f, amt, date) {
  f.next = ymAdd(f.next, 1);
  addMov({ type: f.income ? 'i' : 'r', date, name: f.name, cat: f.income ? 'ingreso' : 'recibos', amt: f.income ? amt : -amt, acc: mainAcc().id, how: f.income ? 'Ingreso' : 'Recibo', fix: f.id });
}
function dues() {
  return [...loanActive().map((l) => ({ kind: 'loan', id: l.id, e: l.emoji, name: l.name, amt: l.fee, date: dueDate(l.next, l.day), est: l.est, extra: plural(l.left, 'cuota', 'cuotas') })),
    ...state.fixed.map((f) => ({ kind: 'fixed', id: f.id, e: f.income ? '💶' : '🧾', name: f.name, amt: f.amt, date: dueDate(f.next, f.day), est: f.est, income: f.income }))]
    .sort((a, b) => a.date.localeCompare(b.date) || b.amt - a.amt);
}
function release() {
  const g = {}; loanActive().forEach((l) => { const e = loanEnd(l); (g[e] = g[e] || []).push(l); });
  let acc = 0;
  return Object.keys(g).sort().map((ym) => { acc = r2(acc + g[ym].reduce((t, l) => t + l.fee, 0)); return { ym, acc, names: g[ym].map((l) => l.name) }; });
}

/* ---------- Apple Pay: lectura de parámetros ---------- */
const PAY_KEYS = 'pay|amount|merchant|date|card|name';
function parsePay(text) {
  const i = text.search(/(^|[?#&])pay=1(&|$)/); if (i < 0) return null;
  const q = text.slice(i).replace(/^[?#&]/, ''), o = {};
  /* Solo corta en "&" si detrás viene un parámetro conocido: así "H&M" sin codificar no se rompe */
  q.split(new RegExp(`&(?=(?:${PAY_KEYS})=)`)).forEach((p) => {
    const k = p.indexOf('='); let v = p.slice(k + 1).replace(/\+/g, ' ');
    try { v = decodeURIComponent(v); } catch (e) { /* sin codificar */ }
    o[p.slice(0, k)] = v.trim();
  });
  const a = Math.abs(parseAmount(o.amount));
  return { amt: a > 0 && a < 1e6 ? a : NaN, name: str(o.merchant || o.name, 60), date: isDate(o.date) ? o.date : todayIso() };
}
const parsePays = (t) => String(t).split(/\r?\n/).map((x) => parsePay(x.trim())).filter(Boolean).slice(0, 50);
const payUrl = (p) => `${location.origin}${location.pathname}?pay=1&amount=${numOk(p.amt) ? p.amt.toFixed(2) : ''}&merchant=${encodeURIComponent(p.name)}&date=${p.date}`;
const appUrl = () => `webapp://${location.host}${location.pathname}`;
const isStandalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
let payQueue = [];

/* =====================================================================
   COMPONENTES
   ===================================================================== */
function donut(parts, { size = 140, stroke = 22, center = '' } = {}) {
  const total = parts.reduce((a, p) => a + p.v, 0) || 1, r = (size - stroke) / 2, c = 2 * Math.PI * r, m = size / 2;
  let acc = 0;
  const arcs = parts.map((p) => {
    const len = (p.v / total) * c, vis = parts.length === 1 ? c : Math.max(len - 2, 0.5);
    const el = `<circle cx="${m}" cy="${m}" r="${r}" fill="none" stroke="${p.color}" stroke-width="${stroke}" stroke-dasharray="${vis.toFixed(2)} ${(c - vis).toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}"/>`;
    acc += len; return el;
  }).join('');
  return `<div class="ringwrap"><svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><g transform="rotate(-90 ${m} ${m})">${arcs}</g></svg><div class="rc">${center}</div></div>`;
}
const topbar = (title, back = false) => `<div class="topbar">${back ? '<button class="back" data-act="nav" data-v="inicio" aria-label="Volver"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>' : ''}<h2 ${back ? '' : 'class="left"'}>${esc(title)}</h2></div>`;
const cic = (c) => `<span class="cic" style="--cc:${c.c}">${c.e}</span>`;
const head = (t, right = '') => `<div class="sect sm" style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span>${t}</span>${right}</div>`;
const field = (label, html) => `<div class="field"><label>${label}</label>${html}</div>`;
const inp = (id, v = '', attrs = '') => `<input class="in full" id="${id}" value="${esc(v)}" autocomplete="off" ${attrs}>`;
const money = (id, v, attrs = '') => inp(id, inEur(v), `type="text" inputmode="decimal" ${attrs}`);

let sel = {};
const chips = (g, opts, on) => { sel[g] = on; return `<div class="wrapchips" data-g="${g}">${opts.map(([v, t, cls = '']) => `<button type="button" class="chip ${cls} ${v === on ? 'on' : ''}" data-act="pick" data-g="${g}" data-v="${v}" aria-pressed="${v === on}">${t}</button>`).join('')}</div>`; };
function setPick(g, v) { sel[g] = v; $$(`[data-act=pick][data-g=${g}]`).forEach((b) => { const o = b.dataset.v === v; b.classList.toggle('on', o); b.setAttribute('aria-pressed', o); }); }

function openSheet(html) {
  const s = $('#sheet');
  s.innerHTML = `<div class="sh-back" data-act="sheetClose"></div><div class="sh-panel" role="dialog" aria-modal="true"><button class="sh-x" data-act="sheetClose" aria-label="Cerrar">✕</button><div class="sh-body">${html}</div></div>`;
  s.classList.add('open'); document.body.classList.add('lock');
}
function closeSheet() { const s = $('#sheet'); s.classList.remove('open'); s.innerHTML = ''; document.body.classList.remove('lock'); }
const sheetOpen = () => $('#sheet').classList.contains('open');
const sheetTitle = (t, sub = '') => `<h3 style="margin:0 40px 2px 0">${t}</h3>${sub ? `<div class="sub">${sub}</div>` : ''}`;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2600); }
const done = (msg) => { save(); closeSheet(); render(true); if (msg) toast(msg); };

/* =====================================================================
   VISTAS
   ===================================================================== */
const views = {};
const header = () => `<div class="hdr">
    <button class="avatar" data-act="avatar" aria-label="Cambiar foto"><img src="${esc(state.avatar || './avatar.png')}" alt="GaBy"></button>
    <div class="brand"><h1>GaBy<i>DaiLy</i></h1><p>Turnos, notas y economía</p></div>
    <button class="gear" data-act="nav" data-v="ajustes" aria-label="Ajustes">${GEAR}</button></div>`;
const welcome = () => header() + `<div class="card mt2"><h3>Carga tus datos</h3><p class="sub" style="font-size:15px;line-height:1.45;margin:0 0 14px">Importa el archivo de datos iniciales o una copia de seguridad. Se guarda solo en este dispositivo.</p>
    <button class="btn-gold" data-act="importAll">Importar mis datos</button>
    <div class="mt"><button class="btn-ghost wide" data-act="startBlank">Empezar de cero</button></div></div>
    <div class="note" style="margin:12px 4px">El icono instalado y Safari guardan los datos por separado: impórtalos en el que vayas a usar.</div>`;

/* ---------- INICIO ---------- */
function shiftCard() {
  const t = todayIso(), s = shiftInfo(t), from = state.shifts.start && t < state.shifts.start && !codeOf(t) ? state.shifts.start : t;
  let w = '';
  for (let i = 0; i < 7; i++) { const d = addDays(from, i), c = codeOf(d); w += `<button class="w7 ${d === t ? 't' : ''}" data-act="day" data-d="${d}">${DAYS_S[dowIdx(parse(d))]} ${parse(d).getDate()}<b class="${c ? 'sbg s-' + c : ''}">${c ? SHIFT_TAG[c] : '–'}</b></button>`; }
  return `<div class="card hero turno s-${s.code}"><div class="tl">Hoy, ${longDate(t).toLowerCase()}</div><h3>${esc(s.title)}</h3><p>${esc(s.sub)}</p><div class="week7">${w}</div></div>`;
}
function dueRow(d) {
  const late = d.date < todayIso();
  return `<div class="li"><span class="semo">${esc(d.e)}</span><div class="lt" data-act="${d.kind === 'loan' ? 'loanEdit' : 'fixedEdit'}" data-id="${d.id}"><b>${esc(d.name)}</b><small class="${late ? 'late' : ''}">${late ? 'Sin registrar · ' : ''}${d.est ? '≈ ' : ''}${relDate(d.date)}${d.extra ? ' · ' + d.extra : ''}</small></div>
    <div class="lv ${d.income ? 'pos' : ''}">${d.income ? '+' : '−'}${eur(d.amt)}</div><button class="okb" data-act="due" data-kind="${d.kind}" data-id="${d.id}" aria-label="Registrar ${esc(d.name)}">✓</button></div>`;
}
const noteRow = (n, withDate) => `<div class="li ${n.done ? 'done' : ''}"><button class="chk ${n.done ? 'on' : ''}" data-act="noteChk" data-id="${n.id}" aria-label="Marcar como hecha">${CHECK}</button><div class="lt" data-act="noteEdit" data-id="${n.id}"><b>${NOTE_KINDS[n.kind].e} ${esc(n.text)}</b><small>${[withDate ? relDate(n.date) : '', n.time, NOTE_KINDS[n.kind].n].filter(Boolean).join(' · ')}</small></div><button class="xbtn" data-act="noteDel" data-id="${n.id}" aria-label="Borrar nota">✕</button></div>`;
views.inicio = () => {
  const t = todayIso(), ym = t.slice(0, 7), m = mainAcc(), all = dues(), lim = addDays(t, 30), soon = r2(all.filter((d) => !d.income && d.date <= lim).reduce((a, d) => a + d.amt, 0));
  const today = notesOf(t), next = state.notes.filter((n) => !n.done && n.date > t).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 4), late = state.notes.filter((n) => !n.done && n.date < t && n.date >= addDays(t, -14));
  return header() + `<div class="mt2">${shiftCard()}</div>
  <div class="card liq mt"><div class="sub">Liquidez inmediata</div><div class="big">${eur(liquid())}</div>
    <div class="split"><div><b>${eur(avail(m))}</b><span>Disponible ${esc(m.bank)}</span></div><div><b>${eur(savings())}</b><span>Ahorro ${esc(saveAccs()[0] ? saveAccs()[0].bank : '')}</span></div></div></div>
  <div class="row2">
    <button class="card kpi warm sm" style="text-align:left;align-items:flex-start" data-act="goSeg" data-v="mov"><span class="ico">💳</span><span class="val">${eur(cardSpend(ym))}</span><span class="lbl">Tarjeta / Apple Pay en ${MONTHS[+ym.slice(5) - 1]}</span></button>
    <button class="card kpi blue sm" style="text-align:left;align-items:flex-start" data-act="goSeg" data-v="loans"><span class="ico">🧾</span><span class="val">${eur(soon)}</span><span class="lbl">Recibos en los próximos 30 días</span></button></div>
  <div class="btn-row mt" style="flex-wrap:nowrap"><button class="btn-gold" data-act="movNew">＋ Gasto</button><button class="btn-ghost" style="white-space:nowrap" data-act="payPaste">📋 Pegar pago</button></div>
  ${head('Notas y recordatorios', '<button class="btn-ghost calbtn" data-act="noteNew">＋ Otro día</button>')}
  <div class="card" style="padding:12px 14px"><div class="form" style="margin:0 0 4px"><input id="qn" placeholder="Nota para hoy: juicio, cita…" autocomplete="off" maxlength="300" aria-label="Nota para hoy"><button class="btn-gold" data-act="noteQuick">Añadir</button></div>
    ${late.map((n) => noteRow(n, true)).join('')}${today.map((n) => noteRow(n)).join('') || (late.length ? '' : '<div class="empty" style="padding:12px">Nada apuntado para hoy</div>')}
    ${next.length ? `<div class="dayh">Próximos días</div>${next.map((n) => noteRow(n, true)).join('')}` : ''}</div>
  ${head('Próximos recibos', '<button class="btn-ghost calbtn" data-act="goSeg" data-v="loans">Ver todos</button>')}
  <div class="card" style="padding:4px 14px">${all.slice(0, 5).map(dueRow).join('') || '<div class="empty">Sin recibos programados</div>'}</div>
  <div class="note" style="margin:8px 4px">Pulsa ✓ cuando te lo cobren: se apunta el movimiento y baja el saldo.${all.slice(0, 5).some((d) => d.est) ? ' «≈» indica día aproximado; toca el nombre para corregirlo.' : ''}</div>`;
};

/* ---------- TURNOS ---------- */
function calMonthDefault() { const t = todayIso(), s = state.shifts.start; return (s && t < s ? s : t).slice(0, 7); }
views.turnos = () => {
  const ym = ui.calM || (ui.calM = calMonthDefault()), y = ym.slice(0, 4), n = monthLast(ym), t = todayIso(), noted = new Set(state.notes.map((x) => x.date));
  let c = DAYS_S.map((x) => `<div class="h">${x}</div>`).join('') + '<div></div>'.repeat(dowIdx(parse(ym + '-01')));
  for (let i = 1; i <= n; i++) {
    const d = `${ym}-${pad(i)}`, k = codeOf(d), x = state.days[d] || {}, h = (x.hx || 0) + (x.hn || 0);
    c += `<button class="c ${k ? 'sbg s-' + k : ''} ${d === t ? 't' : ''}" data-act="day" data-d="${d}" aria-label="${i}, ${k ? SHIFTS[k].n : 'sin turno'}${noted.has(d) ? ', con nota' : ''}"><span class="n">${i}</span><span class="k">${k ? SHIFT_TAG[k] : ''}</span><span class="m">${noted.has(d) ? '<u></u>' : ''}${h ? '+' + String(r2(h)).replace('.', ',') : ''}</span></button>`;
  }
  const a = shiftStats(`${ym}-01`, `${ym}-${n}`), b = shiftStats(`${y}-01-01`, `${y}-12-31`), work = (s) => s.M + s.T + s.N + s.X;
  const mn = state.notes.filter((x) => x.date.startsWith(ym)).sort((p, q) => (p.date + p.time).localeCompare(q.date + q.time));
  return topbar('Turnos 7/7') + shiftCard() + `
  <div class="card mt"><div class="mhead"><button data-act="calShift" data-v="-1" aria-label="Mes anterior">‹</button><button data-act="calToday" style="width:auto;color:var(--txt)"><b>${ymName(ym)}</b></button><button data-act="calShift" data-v="1" aria-label="Mes siguiente">›</button></div>
    <div class="cal scal">${c}</div>
    <div class="lgd">${Object.keys(SHIFTS).map((k) => `<span class="s-${k}"><i></i>${SHIFTS[k].n}</span>`).join('')}</div>
    <div class="note">Toca un día para cambiar el turno o añadir nota y horas. ● nota · +n horas extra o nocturnas.</div></div>
  ${head('Contador')}
  <div class="card"><table class="tbl"><tr><th></th><th>${cap(MONTHS[+ym.slice(5) - 1])}</th><th>${y}</th></tr>
    ${Object.keys(SHIFTS).map((k) => `<tr class="s-${k}"><td><i></i>${SHIFTS[k].n}</td><td>${a[k]}</td><td>${b[k]}</td></tr>`).join('')}
    <tr><td>Días trabajados</td><td>${work(a)}</td><td>${work(b)}</td></tr>
    <tr><td>Horas extra</td><td>${hrs(a.hx)}</td><td>${hrs(b.hx)}</td></tr>
    <tr><td>Horas nocturnas</td><td>${hrs(a.hn)}</td><td>${hrs(b.hn)}</td></tr></table></div>
  ${mn.length ? head('Notas del mes') + `<div class="card" style="padding:4px 14px">${mn.map((x) => noteRow(x, true)).join('')}</div>` : ''}`;
};
function daySheet(d) {
  const x = state.days[d] || {}, base = baseCode(d), ns = notesOf(d);
  openSheet(sheetTitle(longDate(d), `Patrón: ${base ? SHIFTS[base].n : 'sin turno'}`) +
    `<div class="flabel">Turno</div>${chips('shift', [['', 'Según patrón'], ...Object.keys(SHIFTS).map((k) => [k, SHIFTS[k].n, 'sbg s-' + k])], x.s || '')}
    ${field('Aplicar el turno hasta (para varios días seguidos)', inp('dUntil', d, `type="date" min="${d}"`))}
    <div class="grid2">${field('Horas extra', inp('dHx', x.hx ? String(x.hx).replace('.', ',') : '', 'type="text" inputmode="decimal" placeholder="0"'))}${field('Horas nocturnas', inp('dHn', x.hn ? String(x.hn).replace('.', ',') : '', 'type="text" inputmode="decimal" placeholder="0"'))}</div>
    ${ns.length ? `<div class="flabel">Notas</div>${ns.map((n) => noteRow(n)).join('')}` : ''}
    <div class="flabel">Añadir nota</div>${chips('nk', Object.entries(NOTE_KINDS).map(([k, v]) => [k, `${v.e} ${v.n}`]), 'nota')}
    <div class="grid2" style="grid-template-columns:1fr 112px;margin-top:10px">${inp('dNote', '', 'placeholder="Juicio, dentista…" maxlength="300" data-inp="noteKind" aria-label="Texto de la nota"')}${inp('dTime', '', 'type="time" aria-label="Hora"')}</div>
    <div class="mt2"><button class="btn-gold" data-act="daySave" data-d="${d}">Guardar</button></div>`);
}
function noteSheet(n) {
  const e = n || { id: '', date: addDays(todayIso(), 1), time: '', text: '', kind: 'nota' };
  openSheet(sheetTitle(n ? 'Editar nota' : 'Nueva nota') + chips('nk', Object.entries(NOTE_KINDS).map(([k, v]) => [k, `${v.e} ${v.n}`]), e.kind) +
    field('Texto', `<textarea class="in plain" id="nText" maxlength="300" ${n ? '' : 'data-inp="noteKind"'}>${esc(e.text)}</textarea>`) +
    `<div class="grid2">${field('Fecha', inp('nDate', e.date, 'type="date"'))}${field('Hora (opcional)', inp('nTime', e.time, 'type="time"'))}</div>
    <div class="mt2"><button class="btn-gold" data-act="noteSave" data-id="${e.id}">Guardar</button></div>`);
}

/* ---------- ECONOMÍA ---------- */
function movRow(m) {
  const c = m.type === 't' ? TRASPASO : CATS[m.cat], a = accBy(m.acc), b = m.type === 't' ? accBy(m.to) : null;
  const sub = m.type === 't' ? `${a.bank} •${a.ref} → ${b.bank} •${b.ref}` : c.n + (m.acc !== mainAcc().id ? ` · ${a.bank} •${a.ref}` : m.how === 'Apple Pay' ? ' · Apple Pay' : '');
  return `<button class="li mv" data-act="movEdit" data-id="${m.id}">${cic(c)}<span class="lt"><b>${esc(m.name || c.n)}</b><small>${esc(sub)}</small></span><span class="lv ${m.type !== 't' && m.amt > 0 ? 'pos' : ''}">${m.type === 't' ? eur(m.amt) : eurS(m.amt)}</span></button>`;
}
function movList() {
  const q = norm(ui.q), src = q ? state.mov : inMonth(ui.movM), qa = parseAmount(ui.q);
  const list = src.filter((m) => (!ui.cat || (m.type !== 't' && m.cat === ui.cat)) && (!q || norm(m.name).includes(q) || (m.type !== 't' && norm(CATS[m.cat].n).includes(q)) || (/^[\d.,\s€-]+$/.test(ui.q) && Math.abs(m.amt) === Math.abs(qa)))).sort((a, b) => b.date.localeCompare(a.date) || b.ts - a.ts);
  if (!list.length) return `<div class="card empty">${state.mov.length ? 'Ningún movimiento coincide.' : 'Aún no hay movimientos. Añade el primero con «＋ Gasto».'}</div>`;
  const g = {}; list.slice(0, 400).forEach((m) => { (g[m.date] = g[m.date] || []).push(m); });
  return (q ? `<div class="dayh"><span>${plural(list.length, 'resultado', 'resultados')} en todos los meses</span></div>` : '') +
    Object.keys(g).map((d) => { const s = r2(g[d].reduce((t, m) => t + (m.type === 't' ? 0 : m.amt), 0)); return `<div class="dayh"><span>${relDate(d)}</span><span>${s ? eurS(s) : ''}</span></div><div class="card" style="padding:2px 14px">${g[d].map(movRow).join('')}</div>`; }).join('');
}
const ecoViews = {
  mov() {
    const ym = ui.movM, cats = byCat(ym), tot = r2(cats.reduce((t, x) => t + x.v, 0)), inc = r2(inMonth(ym).filter((m) => m.type === 'i').reduce((t, m) => t + m.amt, 0));
    return `<div class="btn-row" style="flex-wrap:nowrap"><button class="btn-gold" data-act="movNew">＋ Gasto</button><button class="btn-ghost" style="white-space:nowrap" data-act="payPaste">📋 Pegar pago</button></div>
    <div class="card mt"><div class="mhead"><button data-act="movShift" data-v="-1" aria-label="Mes anterior">‹</button><b>${ymName(ym)}</b><button data-act="movShift" data-v="1" aria-label="Mes siguiente">›</button></div>
      ${cats.length ? `<div class="donutRow">${donut(cats.map((x) => ({ v: x.v, color: CATS[x.k].c })), { center: `<b style="font-size:${tot >= 1000 ? 14 : 16}px">${eur(tot)}</b><small>gastado</small>` })}<div class="leg">${cats.map((x) => `<div><i style="background:${CATS[x.k].c}"></i><span>${CATS[x.k].n}<br><small class="sub">${Math.round(x.v / tot * 100)} %</small></span><b>${eur(x.v)}</b></div>`).join('')}</div></div>` : '<div class="empty">Sin gastos este mes</div>'}
      ${inc ? `<div class="note">Ingresos del mes: <b style="color:#4ade80">+${eur(inc)}</b></div>` : ''}</div>
    <input class="in full mt" type="search" placeholder="Buscar concepto, categoría o importe" value="${esc(ui.q)}" data-inp="movQ" autocomplete="off" aria-label="Buscar movimientos">
    <div class="chips"><button class="chip ${ui.cat ? '' : 'on'}" data-act="movCat" data-v="">Todas</button>${Object.keys(CATS).map((k) => `<button class="chip ${ui.cat === k ? 'on' : ''}" data-act="movCat" data-v="${k}">${CATS[k].e} ${CATS[k].n}</button>`).join('')}</div>
    <div id="movList">${movList()}</div>`;
  },
  acc() {
    const row = (a) => {
      const f = a.kind === 'joint' && state.fixed.find((x) => x.id === a.fixed);
      const sub = a.kind === 'main' ? `Saldo ${eur(a.bal)} · retenido ${eur(a.ret)}` : a.kind === 'joint' ? 'Aportación mensual' : 'Toca para sumar intereses o editar';
      return `<button class="li accr" data-act="${f ? 'fixedEdit' : 'accEdit'}" data-id="${f ? f.id : a.id}"><span class="bank ${/open/i.test(a.bank) ? 'o' : ''}">${esc(a.bank.slice(0, 4).toUpperCase())}</span><span class="lt"><b>${esc(a.name)}</b><small>${a.ref ? '•' + esc(a.ref) + ' · ' : ''}${sub}</small></span><span class="lv">${a.kind === 'joint' ? (f ? eur(f.amt) : '—') : eur(avail(a))}${a.kind === 'main' ? '<small>disponible</small>' : ''}</span></button>`;
    };
    const inc = r2(state.fixed.filter((f) => f.income).reduce((t, f) => t + f.amt, 0)), fx = r2(state.fixed.filter((f) => !f.income).reduce((t, f) => t + f.amt, 0)), ln = r2(loanActive().reduce((t, l) => t + l.fee, 0));
    const li = (n, v, cls = '') => `<div class="li"><div class="lt"><b>${n}</b></div><div class="lv ${cls}">${v}</div></div>`;
    return `<div class="card" style="padding:4px 14px">${state.accounts.map(row).join('')}</div>
    <div class="btn-row mt"><button class="btn-ghost" style="flex:1" data-act="movNew" data-t="t">🔁 Traspaso</button><button class="btn-ghost" style="flex:1" data-act="movNew" data-t="i">💶 Ingreso</button></div>
    ${head('Presupuesto mensual')}<div class="card" style="padding:4px 14px">${li('Ingresos fijos', '+' + eur(inc), 'pos')}${li('Préstamos y aplazados', '−' + eur(ln))}${li('Otros fijos', '−' + eur(fx))}${li('Queda para el día a día', eur(r2(inc - ln - fx)))}</div>`;
  },
  loans() {
    const act = loanActive(), old = state.loans.filter((l) => !l.left), fee = r2(act.reduce((t, l) => t + l.fee, 0)), rel = release(), max = rel.length ? rel[rel.length - 1].acc : 1;
    const known = r2(act.reduce((t, l) => t + (l.pend != null ? l.pend : l.fee * l.left), 0));
    const card = (l) => {
      const tot = l.total || l.base || l.left, paid = Math.max(0, tot - l.left), pct = tot ? paid / tot * 100 : 0;
      return `<div class="card loan" data-act="loanEdit" data-id="${l.id}"><div class="lh"><span class="semo">${esc(l.emoji)}</span><div class="lt"><b>${esc(l.name)}</b><div class="sub">${l.ref ? '•' + esc(l.ref) + ' · ' : ''}vence ${fullDate(dueDate(loanEnd(l), l.day)).replace(/^\d+ /, l.est ? '' : '$&')}</div></div><div class="lv" style="font-weight:700;white-space:nowrap">${eur(l.fee)}<small class="sub" style="display:block;text-align:right">al mes</small></div></div>
        <div class="bar g"><i style="width:${pct.toFixed(1)}%"></i></div>
        <div class="lf"><span>${l.total ? `${paid} de ${l.total} pagadas · quedan ${l.left}` : `Quedan ${plural(l.left, 'cuota', 'cuotas')}${paid ? ` · ${paid} registradas` : ''}`}</span><b>${l.pend != null ? eur(l.pend) : '≈ ' + eur(r2(l.fee * l.left))}</b></div></div>`;
    };
    return `<div class="row2"><div class="stat"><b>${fmt(fee)}<small>€</small></b><span>Cuotas al mes</span></div><div class="stat"><b>${fmt(known)}<small>€</small></b><span>Pendiente en total</span></div></div>
    ${rel.length ? `<div class="card mt"><h3 style="margin-bottom:4px">Ahorro mensual que liberas</h3><div class="sub">Acumulado al terminar la última cuota de cada mes</div>
      ${rel.map((x) => `<div class="free"><span>${cap(MON_S[+x.ym.slice(5) - 1])} ${x.ym.slice(0, 4)}</span><div><div class="bar g"><i style="width:${(x.acc / max * 100).toFixed(1)}%"></i></div></div><b>+${eur(x.acc)}</b></div><small class="sub" style="display:block;margin-top:3px">${esc(x.names.join(' + '))}</small>`).join('')}</div>` : ''}
    ${head('Préstamos y aplazados', '<button class="btn-ghost calbtn" data-act="loanEdit">＋ Añadir</button>')}<div class="gap">${act.map(card).join('') || '<div class="card empty">Sin préstamos activos 🎉</div>'}</div>
    ${old.length ? `<div class="note" style="margin:10px 4px">Terminados: ${old.map((l) => esc(l.name)).join(', ')}</div>` : ''}
    ${head('Calendario de cargos', '<button class="btn-ghost calbtn" data-act="fixedEdit">＋ Fijo</button>')}<div class="card" style="padding:4px 14px">${dues().map(dueRow).join('') || '<div class="empty">Nada programado</div>'}</div>
    <div class="note" style="margin:8px 4px">Al registrar una cuota, el capital pendiente baja descontando el interés que se deduce de tu cuota y plazo. Es una estimación: corrígelo con la cifra del banco cuando quieras.</div>`;
  }
};
views.economia = () => {
  if (!ui.movM) ui.movM = todayIso().slice(0, 7);
  return topbar('Economía') + `<div class="card liq"><div class="sub">Liquidez total</div><div class="big">${eur(liquid())}</div><div class="split"><div><b>${eur(avail(mainAcc()))}</b><span>Disponible ${esc(mainAcc().bank)}${mainAcc().ref ? ' •' + esc(mainAcc().ref) : ''}</span></div><div><b>${eur(savings())}</b><span>Ahorro ${esc(saveAccs()[0] ? saveAccs()[0].bank : '')}</span></div></div></div>
  <div class="seg mt">${[['mov', 'Movimientos'], ['acc', 'Cuentas'], ['loans', 'Préstamos']].map(([k, n]) => `<button class="${ui.seg === k ? 'on' : ''}" data-act="seg" data-v="${k}">${n}</button>`).join('')}</div>${ecoViews[ui.seg]()}`;
};

/* Gasto / ingreso / traspaso */
const accOpts = (on) => state.accounts.filter((a) => a.kind !== 'joint').map((a) => `<option value="${a.id}" ${a.id === on ? 'selected' : ''}>${esc(accLabel(a))}</option>`).join('');
const catChips = (on) => chips('cat', SPEND_CATS.map((k) => [k, `${CATS[k].e} ${CATS[k].n}`]), on || '');
function movSheet(m, type) {
  const e = m || { id: '', type: type || 'g', name: '', amt: NaN, date: todayIso(), cat: '', acc: mainAcc().id, how: 'Tarjeta' };
  sel = { manual: !!m };
  if (m && m.type === 'r') {
    openSheet(sheetTitle(esc(m.name), `${longDate(m.date)} · Recibos / Préstamos`) + `<div class="big mt">${eurS(m.amt)}</div><div class="note">Si lo borras, se devuelve el importe al saldo y la cuota vuelve a quedar pendiente.</div><div class="mt"><button class="btn-ghost danger wide" data-act="movDel" data-id="${m.id}">Borrar movimiento</button></div>`); return;
  }
  const other = saveAccs()[0];
  openSheet(sheetTitle(m ? 'Editar movimiento' : 'Nuevo movimiento') + chips('type', [['g', 'Gasto'], ['i', 'Ingreso'], ['t', 'Traspaso']], e.type) +
    field('Importe (€)', `<input class="in amt" id="mAmt" type="text" inputmode="decimal" placeholder="0,00" value="${inEur(Math.abs(e.amt))}">`) +
    field('Concepto', inp('mName', e.name, 'placeholder="Mercadona, Repsol…" maxlength="60" data-inp="movName"')) +
    `<div data-only="g"><div class="flabel">Categoría</div>${catChips(e.cat)}<div class="flabel">Pagado con</div>${chips('how', [['Tarjeta', '💳 Tarjeta'], ['Apple Pay', 'Apple Pay'], ['Online', '🌐 Online']], e.how)}</div>
    <div class="grid2">${field('Fecha', inp('mDate', e.date, 'type="date"'))}<div class="field"><label id="mAccL">Cuenta</label><select class="in full" id="mAcc">${accOpts(e.acc)}</select></div></div>
    <div data-only="t">${field('Hacia', `<select class="in full" id="mTo">${accOpts(e.to || (other && other.id))}</select>`)}</div>
    <div class="mt2"><button class="btn-gold" data-act="movSave" data-id="${e.id}">Guardar</button></div>${m ? `<div class="mt"><button class="btn-ghost danger wide" data-act="movDel" data-id="${m.id}">Borrar</button></div>` : ''}`);
  movType();
  if (!m) $('#mAmt').focus();
}
function movType() { $$('[data-only]').forEach((x) => x.classList.toggle('hide', x.dataset.only !== sel.type)); const l = $('#mAccL'); if (l) l.textContent = sel.type === 't' ? 'Desde' : 'Cuenta'; }

/* Modal rápido de Apple Pay */
function paySheet(p) {
  sel = { manual: false };
  const cat = detectCat(p.name), dup = numOk(p.amt) && state.mov.some((m) => m.date === p.date && m.amt === -p.amt && norm(m.name) === norm(p.name));
  openSheet(`<span class="paybadge">Apple Pay</span>${payQueue.length ? `<span class="sub" style="margin-left:8px">y ${payQueue.length} más</span>` : ''}
    <input class="in amt mt" id="pAmt" type="text" inputmode="decimal" placeholder="0,00" value="${inEur(p.amt)}" aria-label="Importe en euros">
    ${field('Comercio', inp('pName', p.name, 'maxlength="60" data-inp="movName"'))}
    <div class="flabel" id="catHint">${cat ? 'Categoría detectada' : 'Elige la categoría'}</div>${catChips(cat)}
    ${dup ? '<div class="warnbox">Ya hay un gasto igual en esa fecha. Guárdalo solo si es otro pago.</div>' : ''}
    ${state.ready ? '' : '<div class="warnbox">Aquí no están cargados tus datos. Si usas el icono instalado, copia el pago y pégalo allí.</div>'}
    <div class="mt2">${state.ready ? `<button class="btn-gold" data-act="paySave" data-d="${p.date}">Guardar gasto</button>` : `<button class="btn-gold" data-act="payCopy" data-d="${p.date}">Copiar para la app instalada</button>`}</div>
    ${state.ready && !isStandalone() ? `<div class="mt"><button class="btn-ghost wide" data-act="payCopy" data-d="${p.date}">Copiar para la app instalada</button></div>` : ''}`);
  if (!numOk(p.amt)) $('#pAmt').focus();
}
function pasteSheet() {
  openSheet(sheetTitle('Pegar pago de Apple Pay', 'Pega el enlace que copió el atajo. Puedes pegar varios, uno por línea.') + field('Enlace', '<textarea class="in plain" id="ppText"></textarea>') + '<div class="mt"><button class="btn-gold" data-act="payText">Continuar</button></div>');
}
function startPays(list) { payQueue = list.slice(1); paySheet(list[0]); }

/* Cuentas, préstamos y fijos */
function accSheet(a) {
  openSheet(sheetTitle(esc(a.name), a.ref ? '•' + esc(a.ref) : '') +
    (a.kind === 'save' ? `<div class="flabel">Sumar intereses o ingreso</div><div class="form" style="margin-top:6px">${money('aInt', NaN, 'placeholder="0,00" aria-label="Importe a sumar"')}<button class="btn-gold" data-act="accInt" data-id="${a.id}">Sumar</button></div><div class="mt"><button class="btn-ghost wide" data-act="movNew" data-t="t">🔁 Hacer un traspaso</button></div><div class="sect sm">Corregir</div>` : '') +
    `<div class="grid2">${field('Saldo actual (€)', money('aBal', a.bal))}${a.kind === 'main' ? field('Retenido (€)', money('aRet', a.ret)) : ''}</div>
    ${a.kind === 'main' && a.ret ? `<div class="mt"><button class="btn-ghost wide" data-act="accRet" data-id="${a.id}">Las retenciones ya se han cobrado</button></div><div class="note">Baja el saldo actual en ${eur(a.ret)} y deja lo retenido a cero. El disponible no cambia.</div>` : ''}
    ${field('Nombre', inp('aName', a.name, 'maxlength="80"'))}<div class="mt2"><button class="btn-gold" data-act="accSave" data-id="${a.id}">Guardar</button></div>`);
}
const dayFromDate = (d) => (parse(d).getDate() === monthLast(d.slice(0, 7)) ? 31 : parse(d).getDate());
function loanSheet(l) {
  const e = l || { id: '', name: '', fee: NaN, left: '', total: '', pend: null, next: todayIso().slice(0, 7), day: 1 };
  openSheet(sheetTitle(l ? 'Editar préstamo' : 'Nuevo préstamo o aplazado') + field('Nombre', inp('lName', e.name, 'maxlength="80"')) +
    `<div class="grid2">${field('Cuota mensual (€)', money('lFee', e.fee))}${field('Pendiente (€, opcional)', money('lPend', e.pend ?? NaN))}${field('Cuotas pendientes', inp('lLeft', e.left, 'inputmode="numeric"'))}${field('Cuotas totales (opcional)', inp('lTotal', e.total ?? '', 'inputmode="numeric"'))}</div>
    ${field('Fecha del próximo cargo', inp('lNext', dueDate(e.next, e.day), 'type="date"'))}<div class="note">Si es el último día del mes, se repetirá a fin de mes.</div>
    <div class="mt2"><button class="btn-gold" data-act="loanSave" data-id="${e.id}">Guardar</button></div>${l ? `<div class="mt"><button class="btn-ghost danger wide" data-act="loanDel" data-id="${l.id}">Eliminar</button></div>` : ''}`);
}
function fixedSheet(f) {
  const e = f || { id: '', name: '', amt: NaN, income: false, next: todayIso().slice(0, 7), day: parse(todayIso()).getDate() };
  openSheet(sheetTitle(f ? 'Editar fijo mensual' : 'Nuevo fijo mensual') + chips('fx', [['g', 'Recibo'], ['i', 'Ingreso']], e.income ? 'i' : 'g') + field('Nombre', inp('fName', e.name, 'maxlength="80" placeholder="Seguro, luz, comunidad…"')) +
    `<div class="grid2">${field('Importe (€)', money('fAmt', e.amt))}${field('Próximo cargo', inp('fNext', dueDate(e.next, e.day), 'type="date"'))}</div><div class="mt2"><button class="btn-gold" data-act="fixedSave" data-id="${e.id}">Guardar</button></div>${f ? `<div class="mt"><button class="btn-ghost danger wide" data-act="fixedDel" data-id="${f.id}">Eliminar</button></div>` : ''}`);
}
function dueSheet(kind, id) {
  const d = dues().find((x) => x.kind === kind && x.id === id); if (!d) return;
  openSheet(sheetTitle(`${esc(d.e)} ${esc(d.name)}`, d.income ? 'Registrar ingreso' : 'Registrar cargo') + `<div class="grid2">${field('Importe (€)', money('dueAmt', d.amt))}${field('Fecha', inp('dueDate', d.date < todayIso() ? d.date : todayIso(), 'type="date"'))}</div>
    <div class="note">${d.income ? 'Se suma a' : 'Se descuenta de'} ${esc(accLabel(mainAcc()))}.</div><div class="mt2"><button class="btn-gold" data-act="dueSave" data-kind="${kind}" data-id="${id}">${d.income ? 'Ya lo he cobrado' : 'Ya me lo han cobrado'}</button></div>`);
}

/* ---------- AJUSTES ---------- */
views.ajustes = () => {
  const u = `${location.origin}${location.pathname}?pay=1&amount=`;
  return topbar('Ajustes', true) + `
  <div class="card"><h3>Cuadrante 7/7</h3><div class="sub">Primer día de trabajo (la rotación sigue desde ahí: 7 de trabajo y 7 libres).</div>
    <div class="grid2">${field('Arranque', inp('setStart', state.shifts.start || '', 'type="date"'))}${field('Orden de turnos', `<select class="in full" id="setSeq">${['MTN', 'TNM', 'NMT', 'MNT', 'NTM', 'TMN'].map((s) => `<option ${s === state.shifts.seq.join('') ? 'selected' : ''} value="${s}">${s.split('').join(' → ')}</option>`).join('')}</select>`)}</div>
    <div class="mt"><button class="btn-ghost" data-act="patSave">Guardar patrón</button></div></div>
  <div class="card"><h3>Apple Pay automático</h3>
    <div class="sub" style="line-height:1.45">Safari y el icono instalado guardan los datos por separado. Usa siempre la misma forma.</div>
    <details open><summary>Con el icono instalado</summary><ol class="steps"><li>Atajos → Automatización → ＋ → <b>Cartera</b> (o Transacción). Elige tus tarjetas y «Ejecutar inmediatamente».</li><li>Acción <b>Texto</b>: pega el enlace base y añade las variables de «Entrada del atajo», <b>Importe</b> y <b>Comercio</b>, en su sitio:<span class="code">${esc(u)}[Importe]&merchant=[Comercio]</span></li><li>Acción <b>Copiar al portapapeles</b> con ese texto.</li><li>Acción <b>Abrir URL</b> con esta dirección, sin nada más:<span class="code">${esc(appUrl())}</span></li><li>Al abrirse la app, pulsa <b>📋 Pegar pago</b> y guarda.</li></ol><div class="note">Copia la dirección desde el icono instalado, no desde Safari. El portapapeles solo guarda el último pago.</div></details>
    <details><summary>Todo en Safari, sin pegar</summary><ol class="steps"><li>Importa tus datos en Safari. Si quieres icono, añádelo con <b>«Abrir como app web» desactivado</b>.</li><li>En la automatización, usa <b>Codificar URL</b> con el Importe y otra con el Comercio.</li><li>Acción <b>Abrir URL</b> con el enlace base y esos dos resultados. El modal se abre ya relleno.</li></ol></details>
    <div class="btn-row mt"><button class="btn-ghost" data-act="payCopyBase">Copiar enlace base</button><button class="btn-ghost" data-act="payCopyApp">Copiar dirección de la app</button><button class="btn-ghost" data-act="payTest">Probar el modal</button></div></div>
  <div class="card"><h3>Copia de seguridad</h3><div class="sub">Tus datos solo están en este dispositivo. Exporta una copia de vez en cuando y guárdala en iCloud.</div>
    <div class="btn-row mt"><button class="btn-ghost" data-act="exportAll">⬇︎ Exportar todo</button><button class="btn-ghost" data-act="importAll">⬆︎ Importar</button></div><div class="note" id="storeInfo"></div></div>
  <div class="card"><h3>Foto de perfil</h3><div class="btn-row"><button class="btn-ghost" data-act="avatar">Cambiar foto</button>${state.avatar ? '<button class="btn-ghost" data-act="avatarReset">Usar avatar.png</button>' : ''}</div></div>
  <div class="card"><h3>Borrar datos</h3><button class="btn-ghost danger" data-act="wipe">Borrar todo de este dispositivo</button></div>`;
};
async function storeInfo() {
  let t = DB.ok ? 'Guardado en IndexedDB' : 'IndexedDB no disponible: se usa localStorage';
  try { const e = await navigator.storage.estimate(), p = await navigator.storage.persisted(); t += ` · ${(e.usage / 1048576).toFixed(1).replace('.', ',')} MB usados${p ? ' · almacenamiento persistente' : ''}`; } catch (e) { /* opcional */ }
  const el = $('#storeInfo'); if (el) el.textContent = t;
}

/* =====================================================================
   RENDER Y ACCIONES
   ===================================================================== */
function render(keep) {
  const y = window.scrollY;
  let html;
  try { html = !state.ready && ui.view !== 'ajustes' ? welcome() : views[ui.view](); }
  catch (e) { console.error(e); html = '<div class="card empty">No se ha podido mostrar esta pantalla.<div class="mt"><button class="btn-gold" data-act="nav" data-v="ajustes">Ir a Ajustes y exportar una copia</button></div></div>'; }
  $('#app').innerHTML = html;
  $$('.avatar img').forEach((i) => { i.onerror = () => { const s = document.createElement('span'); s.className = 'ini'; s.textContent = 'GB'; i.replaceWith(s); }; });
  $$('#nav button').forEach((b) => { b.classList.toggle('on', b.dataset.v === (ui.view === 'ajustes' ? 'inicio' : ui.view)); const s = $('.ni', b); if (!s.firstChild) s.innerHTML = icon(b.dataset.v); });
  if (keep) window.scrollTo(0, y); else window.scrollTo(0, 0);
  if (ui.view === 'ajustes') storeInfo();
}
const val = (id) => { const e = $('#' + id); return e ? e.value.trim() : ''; };
const readAmt = (id) => { const n = parseAmount(val(id)); return n > 0 && n < 1e7 ? n : NaN; };
async function copyText(t, ok) { try { await navigator.clipboard.writeText(t); toast(ok); return true; } catch (e) { openSheet(sheetTitle('Copia este texto') + `<textarea class="in plain mt">${esc(t)}</textarea>`); return false; } }
function exportJson(obj, name) {
  const file = new File([JSON.stringify(obj, null, 2)], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: 'GaByDaiLy' }).catch(() => {}); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); toast('Copia exportada');
}
function importData(text) {
  try {
    const o = JSON.parse(text);
    if (!isObj(o) || o.app !== 'GaByDaiLy' || !Array.isArray(o.accounts)) throw 0;
    if (state.ready && !confirm('Esto sustituye todos los datos actuales por los del archivo. ¿Continuar?')) return;
    const rev = state.rev, av = state.avatar;
    state = cleanState(o); state.rev = rev; if (!state.avatar) state.avatar = av;
    locked = false; ui.calM = null; ui.view = ui.view === 'ajustes' ? 'inicio' : ui.view; save(); render(); toast('Datos cargados ✓');
  } catch (e) { toast('Ese archivo no es una copia de GaByDaiLy'); }
}
function resizeImage(file, max, cb) {
  const u = URL.createObjectURL(file), img = new Image();
  img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); cb(c.toDataURL('image/jpeg', 0.85)); };
  img.onerror = () => toast('No se ha podido leer la imagen'); img.src = u;
}
function learn(name, cat) { const n = norm(name); if (n && SPEND_CATS.includes(cat) && detectCat(name) !== cat) state.learn[n] = cat; }

const actions = {
  nav: (el) => { ui.view = el.dataset.v; if (ui.view === 'turnos') ui.calM = null; ui.q = ''; render(); },
  sheetClose: () => { payQueue = []; closeSheet(); },
  pick: (el) => { const { g, v } = el.dataset; setPick(g, v); if (g === 'type') movType(); if (g === 'cat' || g === 'nk') sel.manual = true; },
  startBlank: () => { state = blankState(); state.ready = true; save(); render(); },

  /* turnos y notas */
  day: (el) => daySheet(el.dataset.d),
  calShift: (el) => { ui.calM = ymAdd(ui.calM, +el.dataset.v); render(true); },
  calToday: () => { ui.calM = calMonthDefault(); render(true); },
  daySave: (el) => {
    const d = el.dataset.d, until = val('dUntil'), h = {};
    for (const [k, id] of [['hx', 'dHx'], ['hn', 'dHn']]) { const v = val(id) ? parseAmount(val(id)) : 0; if (!(v >= 0 && v <= 24)) { toast('Las horas deben estar entre 0 y 24'); return; } h[k] = v; }
    const end = isDate(until) && until > d ? until : d;
    if (diffDays(d, end) > 92) { toast('Máximo 3 meses de una vez'); return; }
    for (let x = d; x <= end; x = addDays(x, 1)) {
      const o = { ...(state.days[x] || {}) };
      if (sel.shift) o.s = sel.shift; else delete o.s;
      if (x === d) ['hx', 'hn'].forEach((k) => { if (h[k]) o[k] = h[k]; else delete o[k]; });
      if (Object.keys(o).length) state.days[x] = o; else delete state.days[x];
    }
    const t = val('dNote'); if (t) state.notes.push({ id: uid(), date: d, time: val('dTime'), text: str(t, 300), kind: sel.nk, done: false });
    done('Día guardado ✓');
  },
  patSave: () => { const s = val('setStart'); if (!isDate(s)) { toast('Elige la fecha de arranque'); return; } state.shifts = { start: s, seq: $('#setSeq').value.split('') }; save(); render(true); toast('Patrón guardado ✓'); },
  noteQuick: () => { const t = val('qn'); if (!t) { $('#qn').focus(); return; } state.notes.push({ id: uid(), date: todayIso(), time: '', text: str(t, 300), kind: noteKind(t), done: false }); save(); render(true); },
  noteNew: () => noteSheet(),
  noteEdit: (el) => { const n = state.notes.find((x) => x.id === el.dataset.id); if (n) noteSheet(n); },
  noteSave: (el) => {
    const t = val('nText'), d = val('nDate'); if (!t || !isDate(d)) { toast('Escribe la nota y elige la fecha'); return; }
    const n = state.notes.find((x) => x.id === el.dataset.id), o = { date: d, time: val('nTime'), text: str(t, 300), kind: sel.nk };
    if (n) Object.assign(n, o); else state.notes.push({ id: uid(), done: false, ...o });
    done('Nota guardada ✓');
  },
  noteChk: (el) => { const n = state.notes.find((x) => x.id === el.dataset.id); if (!n) return; n.done = !n.done; save(); if (sheetOpen()) { el.classList.toggle('on', n.done); el.closest('.li').classList.toggle('done', n.done); } render(true); },
  noteDel: (el) => { if (!confirm('¿Borrar esta nota?')) return; state.notes = state.notes.filter((x) => x.id !== el.dataset.id); save(); if (sheetOpen()) el.closest('.li').remove(); render(true); },

  /* economía */
  goSeg: (el) => { ui.view = 'economia'; ui.seg = el.dataset.v; ui.movM = todayIso().slice(0, 7); render(); },
  seg: (el) => { ui.seg = el.dataset.v; render(true); },
  movShift: (el) => { ui.movM = ymAdd(ui.movM, +el.dataset.v); render(true); },
  movCat: (el) => { ui.cat = el.dataset.v; const x = $('.chips').scrollLeft; render(true); $('.chips').scrollLeft = x; },
  movNew: (el) => movSheet(null, el.dataset.t),
  movEdit: (el) => { const m = state.mov.find((x) => x.id === el.dataset.id); if (m) movSheet(m); },
  movSave: (el) => {
    const amt = readAmt('mAmt'), date = val('mDate'), type = sel.type, name = str(val('mName'), 60), acc = val('mAcc'), to = val('mTo');
    if (!numOk(amt)) { toast('Indica un importe válido'); $('#mAmt').focus(); return; }
    if (!isDate(date)) { toast('Fecha no válida'); return; }
    if (type === 'g' && !sel.cat) { toast('Elige una categoría'); return; }
    if (type === 't' && acc === to) { toast('Elige dos cuentas distintas'); return; }
    const o = { type, date, name: name || (type === 't' ? 'Traspaso' : type === 'i' ? 'Ingreso' : CATS[sel.cat].n), cat: type === 'g' ? sel.cat : 'ingreso', amt: type === 'g' ? -amt : amt, acc, how: type === 'g' ? sel.how : '' };
    if (type === 't') o.to = to;
    if (type === 'g') learn(name, sel.cat);
    const old = state.mov.find((x) => x.id === el.dataset.id);
    if (old) {
      applyMov(old, -1);
      if (old.fix && type === 'i') o.fix = old.fix;
      state.mov[state.mov.indexOf(old)] = { id: old.id, ts: old.ts, ...o }; applyMov(o, 1);
    } else addMov(o);
    if (ui.view === 'economia') ui.movM = date.slice(0, 7);
    done(`Guardado · disponible ${eur(avail(mainAcc()))}`);
  },
  movDel: (el) => { if (!confirm('¿Borrar este movimiento? El saldo volverá a como estaba.')) return; delMov(el.dataset.id); done('Movimiento borrado'); },
  paySave: (el) => {
    const amt = readAmt('pAmt'), name = str(val('pName'), 60);
    if (!numOk(amt)) { toast('Indica el importe'); $('#pAmt').focus(); return; }
    if (!sel.cat) { toast('Elige una categoría'); return; }
    learn(name, sel.cat);
    addMov({ type: 'g', date: el.dataset.d, name: name || CATS[sel.cat].n, cat: sel.cat, amt: -amt, acc: mainAcc().id, how: 'Apple Pay' });
    done(`Guardado · disponible ${eur(avail(mainAcc()))}`);
    if (payQueue.length) startPays(payQueue);
  },
  payCopy: async (el) => { if (await copyText(payUrl({ amt: readAmt('pAmt'), name: val('pName'), date: el.dataset.d }), 'Copiado: abre GaByDaiLy y pulsa «Pegar pago»')) closeSheet(); },
  payCopyBase: () => copyText(`${location.origin}${location.pathname}?pay=1&amount=&merchant=`, 'Enlace base copiado'),
  payCopyApp: () => copyText(appUrl(), 'Dirección de la app copiada'),
  payTest: () => startPays([{ amt: 12.5, name: 'Mercadona', date: todayIso() }]),
  payPaste: async () => { let l = []; try { l = parsePays(await navigator.clipboard.readText()); } catch (e) { /* sin permiso */ } if (l.length) startPays(l); else pasteSheet(); },
  payText: () => { const l = parsePays(val('ppText')); if (l.length) startPays(l); else toast('No encuentro ningún pago en ese texto'); },

  accEdit: (el) => accSheet(accBy(el.dataset.id)),
  accSave: (el) => {
    const a = accBy(el.dataset.id), b = parseAmount(val('aBal')), r = a.kind === 'main' ? parseAmount(val('aRet') || '0') : 0;
    if (!numOk(b) || !(r >= 0)) { toast('Revisa los importes'); return; }
    a.bal = b; a.ret = r; a.name = val('aName') || a.name; done('Cuenta actualizada ✓');
  },
  accRet: (el) => { const a = accBy(el.dataset.id); a.bal = r2(a.bal - a.ret); a.ret = 0; done('Retenciones liquidadas ✓'); },
  accInt: (el) => { const n = readAmt('aInt'); if (!numOk(n)) { toast('Indica el importe'); return; } addMov({ type: 'i', date: todayIso(), name: 'Intereses / ingreso', cat: 'ingreso', amt: n, acc: el.dataset.id, how: '' }); done('Sumado ✓'); },

  due: (el) => dueSheet(el.dataset.kind, el.dataset.id),
  dueSave: (el) => {
    const n = readAmt('dueAmt'), d = val('dueDate'); if (!numOk(n) || !isDate(d)) { toast('Revisa importe y fecha'); return; }
    if (el.dataset.kind === 'loan') payLoan(state.loans.find((x) => x.id === el.dataset.id), n, d); else payFixed(state.fixed.find((x) => x.id === el.dataset.id), n, d);
    done(`Registrado · disponible ${eur(avail(mainAcc()))}`);
  },
  loanEdit: (el) => loanSheet(state.loans.find((x) => x.id === el.dataset.id)),
  loanSave: (el) => {
    const fee = readAmt('lFee'), left = parseInt(val('lLeft'), 10), total = val('lTotal') ? parseInt(val('lTotal'), 10) : null, pend = val('lPend') ? parseAmount(val('lPend')) : null, nx = val('lNext'), name = val('lName');
    if (!name || !numOk(fee) || !(left >= 0 && left < 600) || (total != null && !(total >= left)) || (pend != null && !(pend >= 0)) || !isDate(nx)) { toast('Revisa los campos: faltan datos o no cuadran'); return; }
    const l = state.loans.find((x) => x.id === el.dataset.id), o = { name, fee, left, total, pend, next: nx.slice(0, 7) };
    if (!l || nx !== dueDate(l.next, l.day)) { o.day = dayFromDate(nx); o.est = false; }
    if (l) { o.base = Math.max(l.base, left); Object.assign(l, o); } else state.loans.push({ id: uid(), emoji: '🏦', ref: '', base: left, ...o });
    done('Guardado ✓');
  },
  loanDel: (el) => { if (!confirm('¿Eliminar este préstamo? Los movimientos ya registrados se conservan.')) return; state.loans = state.loans.filter((x) => x.id !== el.dataset.id); done('Eliminado'); },
  fixedEdit: (el) => fixedSheet(state.fixed.find((x) => x.id === el.dataset.id)),
  fixedSave: (el) => {
    const amt = readAmt('fAmt'), nx = val('fNext'), name = val('fName'); if (!name || !numOk(amt) || !isDate(nx)) { toast('Completa nombre, importe y fecha'); return; }
    const f = state.fixed.find((x) => x.id === el.dataset.id), o = { name, amt, income: sel.fx === 'i', next: nx.slice(0, 7) };
    if (!f || nx !== dueDate(f.next, f.day)) { o.day = dayFromDate(nx); o.est = false; }
    if (f) Object.assign(f, o); else state.fixed.push({ id: uid(), ...o });
    done('Guardado ✓');
  },
  fixedDel: (el) => { if (!confirm('¿Eliminar este fijo mensual?')) return; state.fixed = state.fixed.filter((x) => x.id !== el.dataset.id); done('Eliminado'); },

  /* ajustes */
  avatar: () => $('#fileAvatar').click(),
  avatarReset: () => { state.avatar = null; save(); render(true); },
  exportAll: () => exportJson({ app: 'GaByDaiLy', version: 1, exported: new Date().toISOString(), ...state }, `gabydaily-copia-${todayIso()}.json`),
  importAll: () => $('#fileImport').click(),
  wipe: () => { if (!confirm('¿Borrar todos los datos de este dispositivo? No se puede deshacer. Exporta antes una copia.')) return; const rev = state.rev; state = blankState(); state.rev = rev; save(); ui.view = 'inicio'; render(); }
};
const inputs = {
  movQ: (el) => { ui.q = el.value; $('#movList').innerHTML = movList(); },
  movName: (el) => { if (sel.manual || (sel.type && sel.type !== 'g')) return; const c = detectCat(el.value); setPick('cat', c || ''); const h = $('#catHint'); if (h) h.textContent = c ? 'Categoría detectada' : 'Elige la categoría'; },
  noteKind: (el) => { if (!sel.manual) setPick('nk', noteKind(el.value)); }
};
document.addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el && actions[el.dataset.act]) actions[el.dataset.act](el); });
document.addEventListener('input', (e) => { const el = e.target.closest('[data-inp]'); if (el && inputs[el.dataset.inp]) inputs[el.dataset.inp](el); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && sheetOpen()) actions.sheetClose();
  if (e.key === 'Enter' && e.target.matches('input')) { if (e.target.id === 'qn') actions.noteQuick(); else e.target.blur(); }
});
let lastDay = todayIso();
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) return;
  await resync();
  if (todayIso() !== lastDay) { lastDay = todayIso(); if (!sheetOpen()) render(true); }
});

/* =====================================================================
   ARRANQUE
   ===================================================================== */
async function boot() {
  const pay = parsePay(location.search) || parsePay(location.hash);
  /* Se limpia la dirección para que recargar la pestaña no vuelva a proponer el mismo pago */
  if (pay) history.replaceState(null, '', location.pathname);
  await DB.open();
  const r = await readStore();
  if (!r.ok) { locked = true; toast('No se han podido leer tus datos: recarga la app'); }
  else if (isObj(r.v)) { state = cleanState(r.v); }
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* opcional */ }
  $('#fileImport').addEventListener('change', (e) => { const f = e.target.files[0]; if (f) f.text().then(importData); e.target.value = ''; });
  $('#fileAvatar').addEventListener('change', (e) => { const f = e.target.files[0]; if (f) resizeImage(f, 320, (d) => { state.avatar = d; save(); render(true); }); e.target.value = ''; });
  render();
  if (pay) startPays([pay]);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot();
