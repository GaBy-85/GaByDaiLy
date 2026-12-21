/* GaByDaiLy · app.js (v3)
   5 pestañas: Inicio · Turnos · Trabajo · UNIPRO · Economía
   Datos en IndexedDB de este dispositivo. Este archivo NO contiene datos personales:
   saldos, préstamos, notas y cuadrante se cargan importando el JSON de datos. */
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
  economia: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3.5"/><path d="M4 7.5V18a2.5 2.5 0 0 0 2.5 2.5H19a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 19 8.5H5"/><circle cx="16.5" cy="14.5" r="1.2"/>',
  trabajo: '<path d="M12 2.8l7.5 2.7v5.6c0 4.7-3.1 8.3-7.5 10.1-4.4-1.8-7.5-5.4-7.5-10.1V5.5z"/><path d="M8.8 12l2.3 2.3 4.2-4.5"/>',
  unipro: '<path d="M2 9.5L12 5l10 4.5L12 14z"/><path d="M6 11.5V17c1.6 1.4 3.7 2 6 2s4.4-.6 6-2v-5.5M22 9.5V15"/>'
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
  XM: { n: 'Extra mañana', t: 'Turno extra de Mañana', work: true },
  XT: { n: 'Extra tarde', t: 'Turno extra de Tarde', work: true },
  XN: { n: 'Extra noche', t: 'Turno extra de Noche', work: true },
  X: { n: 'Extra sin tipo', t: 'Servicio extra', work: true }
};
const SHIFT_TAG = { M: 'M', T: 'T', N: 'N', L: 'L', AP: 'AP', V: 'Vac', XM: 'EX/M', XT: 'EX/T', XN: 'EX/N', X: 'Ext' };
const EXTRA = ['XM', 'XT', 'XN', 'X'];
/* «Extra sin tipo» solo para días apuntados con la versión anterior */
const shiftKeys = (used) => Object.keys(SHIFTS).filter((k) => k !== 'X' || used);
const CATS = {
  super: { n: 'Supermercado', e: '🛒', c: '#22c55e' },
  ocio: { n: 'Ocio y Restauración', e: '🍽️', c: '#f97316' },
  gas: { n: 'Gasolina / Carga', e: '⛽', c: '#38bdf8' },
  compras: { n: 'Compras / Online', e: '📦', c: '#f5b82e' },
  hogar: { n: 'Hogar / Niños', e: '🏠', c: '#ec4899' },
  salud: { n: 'Salud', e: '💊', c: '#2dd4bf' },
  efectivo: { n: 'Cajero', e: '🏧', c: '#a3a3a3' },
  otros: { n: 'Otros', e: '🔖', c: '#7c8db5' },
  recibos: { n: 'Recibos / Préstamos', e: '🧾', c: '#8b5cf6' },
  ingreso: { n: 'Ingreso', e: '💶', c: '#4ade80' }
};
const SPEND_CATS = ['super', 'ocio', 'gas', 'compras', 'hogar', 'salud', 'efectivo', 'otros', 'recibos'];
const TRASPASO = { n: 'Traspaso', e: '🔁', c: '#94a3b8' };
/* Autodetección por comercio (texto sin acentos y en minúsculas). El orden importa. */
const RULES = [
  ['salud', /farmacia|pediatr|clinica|dental|dentista|hospital|\bfisio|optica/],
  ['efectivo', /cajero|efectivo a debito|reintegro/],
  ['gas', /repsol|tesla|iberdrola|cepsa|moeve|\bshell\b|\bbp\b|\bgalp|ballenoil|plenoil|plenergy|petroprix|petronor|gasolin|supercharg|zunder|ionity|wenea|electrolinera|estacion de servicio/],
  ['super', /mercadona|hiperber|\blidl\b|\baldi\b|carrefour|\bconsum\b|\bdia\b|eroski|alcampo|supermerc|masymas|mas y mas|hipercor|fruter|carnicer|pescader|panader/],
  ['hogar', /\bikea\b|leroy|bricomart|obramat|bricodepot|ferreter|zara home|juguet|toys|prenatal|kiabi|guarder|colegio|escuela|ampa\b|papeler|tedi\b|\baction\b/],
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
/* ---------- Baremo de la bolsa de servicios extraordinarios ---------- */
const PTS = {
  ate: { b: 1, v: 0.5, n: 'Atestado', e: '📄' }, dil: { b: 1, v: 0.25, n: 'Diligencia judicial', e: '⚖️' }, aux: { b: 1, v: 0.2, n: 'Auxilio', e: '🚑' }, apr: { b: 1, v: 0.25, n: 'Acta aprehensión LO 4/2015', e: '🌿' },
  den: { b: 2, v: 0.1, n: 'Denuncia de tráfico', e: '🚦' }, ctl: { b: 2, v: 0.3, n: 'Control', e: '🛑' }, inm: { b: 2, v: 0.2, n: 'Inmovilización o retirada', e: '🚚' }, aba: { b: 2, v: 0.2, n: 'Vehículo abandonado', e: '🚗' },
  not: { b: 3, v: 0.1, n: 'Notificación', e: '✉️' }, adm: { b: 3, v: 0.25, n: 'Denuncia administrativa', e: '🏛️' }, ins: { b: 3, v: 0.25, n: 'Inspección', e: '🔎' },
  csn: { b: 0, v: 0, n: 'Control sin novedad', e: '⚪' }, otr: { b: 0, v: 0, n: 'Otra, sin puntos', e: '•' }
};
const BLOCKS = [[1, 'Operativa', 3.5], [2, 'Tráfico', 2.5], [3, 'Administrativo', 2]];
const MIN_DEN = 5;
const EV_KINDS = { examen: { n: 'Examen', e: '📝' }, entrega: { n: 'Entrega', e: '📤' }, clase: { n: 'Clase', e: '🎧' }, plazo: { n: 'Plazo', e: '⏰' }, inicio: { n: 'Inicio', e: '🚀' } };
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
  v: 2, ready: false, rev: 0, avatar: null,
  accounts: [{ id: 'main', kind: 'main', bank: 'Banco', name: 'Cuenta principal', ref: '', bal: 0, ret: 0 }],
  mov: [], loans: [], fixed: [], notes: [], days: {}, learn: {},
  shifts: { start: null, seq: ['M', 'T', 'N'] },
  months: {}, bank: { own: [], partner: [], rules: [] },
  uni: { subj: [], ev: [] },
  work: { acts: [], cfg: { pol: null, army: null, gap: 0, rule: 'art10' }, mon: {} },
  venc: []
});
let state = blankState();
const ui = { view: 'inicio', calM: null, seg: 'mov', movM: null, q: '', cat: '', year: null, mSel: null, wseg: 'acts', wq: '', wf: '', wM: null, evAll: false };

const str = (v, max = 80) => String(v ?? '').slice(0, max);
const cid = (v) => (typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : uid());
const cnum = (v, d = 0) => (numOk(v) ? r2(v) : d);
/* Resumen de un mes sacado del extracto: solo totales, sin movimientos.
   n nómina · p prestación · o otros ingresos · b Bizum neto · g gasto · j a la conjunta · k préstamos cancelados · x a tu pareja · pr préstamo recibido */
const MF = ['n', 'p', 'o', 'b', 'g', 'j', 'k', 'x', 'pr'];
function cleanMonth(o) {
  const m = { to: isDate(o.to) ? o.to : '', cnt: Math.max(0, Math.round(cnum(o.cnt))), cats: {} };
  MF.forEach((k) => { m[k] = cnum(o[k]); });
  if (isObj(o.cats)) for (const k of SPEND_CATS) if (numOk(o.cats[k])) m.cats[k] = r2(o.cats[k]);
  return m;
}
/* Valida todo lo que entra (copia importada o base de datos) */
function cleanState(o) {
  const st = blankState();
  if (!isObj(o)) return st;
  st.ready = o.ready !== false; st.rev = numOk(o.rev) ? o.rev : 0;
  if (typeof o.avatar === 'string' && /^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(o.avatar)) st.avatar = o.avatar;
  const arr = (x) => (Array.isArray(x) ? x.filter(isObj) : []);
  st.fixed = arr(o.fixed).filter((f) => isYm(f.next) && numOk(f.amt)).map((f) => ({ id: cid(f.id), name: str(f.name), amt: Math.abs(r2(f.amt)), income: !!f.income, next: f.next, day: clamp(Math.round(cnum(f.day, 1)), 1, 31), est: !!f.est, ...(f.jt ? { jt: true } : {}) }));
  const acc = arr(o.accounts).map((a) => ({ id: cid(a.id), kind: ['main', 'save', 'joint'].includes(a.kind) ? a.kind : 'save', bank: str(a.bank, 30), name: str(a.name), ref: str(a.ref, 8), bal: cnum(a.bal), ret: Math.max(0, cnum(a.ret)), ...(a.fixed ? { fixed: cid(a.fixed) } : {}) }));
  const m = acc.find((a) => a.kind === 'main');
  if (m) st.accounts = [m, ...acc.filter((a) => a !== m).map((a) => (a.kind === 'main' ? { ...a, kind: 'save' } : a))];
  const ids = new Set(st.accounts.map((a) => a.id));
  st.loans = arr(o.loans).filter((l) => numOk(l.fee) && isYm(l.next)).map((l) => ({ id: cid(l.id), emoji: str(l.emoji || '🏦', 8), name: str(l.name), ref: str(l.ref, 8), fee: Math.abs(r2(l.fee)), left: Math.max(0, Math.round(cnum(l.left))), total: numOk(l.total) ? Math.round(l.total) : null, base: numOk(l.base) ? Math.round(l.base) : Math.max(0, Math.round(cnum(l.left))), pend: numOk(l.pend) ? Math.max(0, r2(l.pend)) : null, next: l.next, day: clamp(Math.round(cnum(l.day, 1)), 1, 31), est: !!l.est, ...(l.info ? { info: true } : {}) }));
  st.mov = arr(o.mov).filter((x) => isDate(x.date) && numOk(x.amt) && 'girt'.includes(x.type) && x.type.length === 1 && ids.has(x.acc) && (x.type !== 't' || ids.has(x.to))).map((x) => ({
    id: cid(x.id), type: x.type, date: x.date, ts: cnum(x.ts), name: str(x.name), cat: Object.hasOwn(CATS, x.cat) ? x.cat : 'compras', amt: r2(x.amt), acc: x.acc, how: str(x.how, 20),
    ...(x.type === 't' ? { to: x.to } : {}), ...(x.loan ? { loan: cid(x.loan), am: cnum(x.am) } : {}), ...(x.fix ? { fix: cid(x.fix) } : {}), ...(x.jt ? { jt: true } : {}), ...(x.type === 'i' && 'npo'.includes(x.sub) && x.sub ? { sub: x.sub[0] } : {}) }));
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
  if (isObj(o.months)) for (const ym of Object.keys(o.months)) { if (isYm(ym) && isObj(o.months[ym])) st.months[ym] = cleanMonth(o.months[ym]); }
  if (isObj(o.bank)) {
    const l = (x) => (Array.isArray(x) ? x.filter((y) => typeof y === 'string' && y.trim().length > 2).map((y) => norm(str(y, 60))).slice(0, 400) : []);
    st.bank = { own: l(o.bank.own), partner: l(o.bank.partner), rules: arr(o.bank.rules).filter((r) => SPEND_CATS.includes(r.c)).map((r) => ({ c: r.c, t: l(r.t) })) };
  }
  if (isObj(o.uni)) {
    const mk = (v) => (numOk(v) && v >= 0 && v <= 10 ? r2(v) : null);
    st.uni.subj = arr(o.uni.subj).map((x) => ({ id: cid(x.id), name: str(x.name), info: str(x.info, 120), own: !!x.own, ex: mk(x.ex), fin: mk(x.fin), parts: arr(x.parts).filter((q) => numOk(q.w) && q.w >= 0 && q.w <= 10).map((q) => ({ n: str(q.n, 60), w: r2(q.w), v: mk(q.v) })) }));
    st.uni.ev = arr(o.uni.ev).filter((x) => isDate(x.date)).map((x) => ({ id: cid(x.id), date: x.date, end: isDate(x.end) && x.end > x.date ? x.end : '', time: /^\d{2}:\d{2}$/.test(x.time) ? x.time : '', kind: Object.hasOwn(EV_KINDS, x.kind) ? x.kind : 'entrega', text: str(x.text, 160), done: !!x.done }));
  }
  if (isObj(o.work)) {
    const c = isObj(o.work.cfg) ? o.work.cfg : {};
    st.work.cfg = { pol: isDate(c.pol) ? c.pol : null, army: isDate(c.army) ? c.army : null, gap: clamp(Math.round(cnum(c.gap)), 0, 600), rule: c.rule === 'art11' ? 'art11' : 'art10' };
    st.work.acts = arr(o.work.acts).filter((x) => isDate(x.date)).map((x) => {
      const pts = {}; if (isObj(x.pts)) for (const k of Object.keys(x.pts)) if (Object.hasOwn(PTS, k) && numOk(x.pts[k]) && x.pts[k] >= 1) pts[k] = Math.min(99, Math.round(x.pts[k]));
      return { id: cid(x.id), num: str(x.num, 30), date: x.date, asu: str(x.asu, 80), ats: str(x.ats, 30), zone: str(x.zone, 60), hint: str(x.hint, 160), todo: str(x.todo, 120), done: !!x.done, pts };
    });
    if (isObj(o.work.mon)) for (const ym of Object.keys(o.work.mon)) { const x = o.work.mon[ym]; if (!isYm(ym) || !isObj(x)) continue; const y = {}; ['just', 'unj', 'pos', 'of'].forEach((k) => { if (numOk(x[k]) && x[k] > 0) y[k] = r2(Math.min(99, x[k])); }); if (x.late) y.late = true; st.work.mon[ym] = y; }
  }
  st.venc = arr(o.venc).filter((x) => isDate(x.date)).map((x) => ({ id: cid(x.id), name: str(x.name), date: x.date, rep: [0, 1, 3, 6, 12, 24, 60, 120].includes(x.rep) ? x.rep : 0 }));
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
  const s = { hx: 0, hn: 0, hxBy: { XM: 0, XT: 0, XN: 0, X: 0, P: 0 } };
  Object.keys(SHIFTS).forEach((k) => { s[k] = 0; });
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const c = codeOf(d), x = state.days[d]; if (c) s[c]++;
    if (x) { s.hx += x.hx || 0; s.hn += x.hn || 0; if (x.hx) s.hxBy[EXTRA.includes(c) ? c : 'P'] += x.hx; }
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
function stepLoan(l, amt) {
  let am = 0;
  if (l.pend != null) { am = l.left <= 1 ? l.pend : clamp(r2(amt - l.pend * impliedRate(l.pend, l.fee, l.left)), 0, l.pend); l.pend = r2(l.pend - am); }
  l.left--; l.next = ymAdd(l.next, 1);
  return am;
}
/* Los préstamos que se cobran en la conjunta no tocan tus saldos: avanzan solos al pasar la fecha */
function rollInfo() {
  let ch = false; const t = todayIso();
  state.loans.forEach((l) => { while (l.info && l.left > 0 && dueDate(l.next, l.day) < t) { stepLoan(l, l.fee); ch = true; } });
  return ch;
}
function payLoan(l, amt, date) {
  const am = stepLoan(l, amt);
  addMov({ type: 'r', date, name: l.name, cat: 'recibos', amt: -amt, acc: mainAcc().id, how: 'Recibo', loan: l.id, am });
}
function payFixed(f, amt, date) {
  f.next = ymAdd(f.next, 1);
  addMov({ type: f.income ? 'i' : 'r', date, name: f.name, cat: f.income ? 'ingreso' : 'recibos', amt: f.income ? amt : -amt, acc: mainAcc().id, how: f.income ? 'Ingreso' : 'Recibo', fix: f.id, ...(f.jt ? { jt: true } : {}) });
}
function dues() {
  return [...loanActive().filter((l) => !l.info).map((l) => ({ kind: 'loan', id: l.id, e: l.emoji, name: l.name, amt: l.fee, date: dueDate(l.next, l.day), est: l.est, extra: plural(l.left, 'cuota', 'cuotas') })),
    ...state.fixed.map((f) => ({ kind: 'fixed', id: f.id, e: f.income ? '💶' : f.jt ? '👨‍👩‍👦' : '🧾', name: f.name, amt: f.amt, date: dueDate(f.next, f.day), est: f.est, income: f.income }))]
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
    <div class="brand"><h1>GaBy<i>DaiLy</i></h1><p>Tu día a día</p></div>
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
  ${comingCard()}
  ${head('Próximos recibos', '<button class="btn-ghost calbtn" data-act="goSeg" data-v="loans">Ver todos</button>')}
  <div class="card" style="padding:4px 14px">${all.slice(0, 5).map(dueRow).join('') || '<div class="empty">Sin recibos programados</div>'}</div>
  <div class="note" style="margin:8px 4px">Pulsa ✓ cuando te lo cobren: se apunta el movimiento y baja el saldo.${all.slice(0, 5).some((d) => d.est) ? ' «≈» indica día aproximado; toca el nombre para corregirlo.' : ''}</div>`;
};

/* ---------- TURNOS ---------- */
function calMonthDefault() { const t = todayIso(), s = state.shifts.start; return (s && t < s ? s : t).slice(0, 7); }
views.turnos = () => {
  const ym = ui.calM || (ui.calM = calMonthDefault()), y = ym.slice(0, 4), n = monthLast(ym), t = todayIso(), noted = new Set([...state.notes.map((x) => x.date), ...evDays()]);
  let c = DAYS_S.map((x) => `<div class="h">${x}</div>`).join('') + '<div></div>'.repeat(dowIdx(parse(ym + '-01')));
  for (let i = 1; i <= n; i++) {
    const d = `${ym}-${pad(i)}`, k = codeOf(d), x = state.days[d] || {}, h = (x.hx || 0) + (x.hn || 0);
    c += `<button class="c ${k ? 'sbg s-' + k : ''} ${d === t ? 't' : ''}" data-act="day" data-d="${d}" aria-label="${i}, ${k ? SHIFTS[k].n : 'sin turno'}${noted.has(d) ? ', con nota' : ''}"><span class="n">${i}</span><span class="k">${k ? SHIFT_TAG[k] : ''}</span><span class="m">${noted.has(d) ? '<u></u>' : ''}${h ? '+' + String(r2(h)).replace('.', ',') : ''}</span></button>`;
  }
  const a = shiftStats(`${ym}-01`, `${ym}-${n}`), b = shiftStats(`${y}-01-01`, `${y}-12-31`), work = (s) => s.M + s.T + s.N + s.XM + s.XT + s.XN + s.X, usedX = b.X > 0;
  const mn = state.notes.filter((x) => x.date.startsWith(ym)).sort((p, q) => (p.date + p.time).localeCompare(q.date + q.time));
  return topbar('Turnos') + shiftCard() + `
  <div class="card mt"><div class="mhead"><button data-act="calShift" data-v="-1" aria-label="Mes anterior">‹</button><button data-act="calToday" style="width:auto;color:var(--txt)"><b>${ymName(ym)}</b></button><button data-act="calShift" data-v="1" aria-label="Mes siguiente">›</button></div>
    <div class="cal scal">${c}</div>
    <div class="lgd">${shiftKeys(usedX).map((k) => `<span class="s-${k}"><i></i>${SHIFTS[k].n}</span>`).join('')}</div>
    <div class="note">Toca un día para cambiar el turno o añadir nota y horas. ● nota o UNIPRO · +n horas extra o nocturnas.</div></div>
  ${head('Contador')}
  <div class="card"><table class="tbl"><tr><th></th><th>${cap(MONTHS[+ym.slice(5) - 1])}</th><th>${y}</th></tr>
    ${shiftKeys(usedX).map((k) => `<tr class="s-${k}"><td><i></i>${SHIFTS[k].n}</td><td>${a[k]}</td><td>${b[k]}</td></tr>`).join('')}
    <tr><td>Días trabajados</td><td>${work(a)}</td><td>${work(b)}</td></tr>
    <tr><td>Horas extra</td><td>${hrs(a.hx)}</td><td>${hrs(b.hx)}</td></tr>
    ${hxRows(a, b)}
    <tr><td>Horas nocturnas</td><td>${hrs(a.hn)}</td><td>${hrs(b.hn)}</td></tr></table></div>
  ${mn.length ? head('Notas del mes') + `<div class="card" style="padding:4px 14px">${mn.map((x) => noteRow(x, true)).join('')}</div>` : ''}`;
};
const HX_N = { XM: 'EX/M', XT: 'EX/T', XN: 'EX/N', X: 'Extra sin tipo', P: 'En turno normal' };
const hxRows = (a, b) => Object.keys(HX_N).filter((k) => a.hxBy[k] || b.hxBy[k]).map((k) => `<tr><td style="padding-left:14px">· ${HX_N[k]}</td><td>${hrs(a.hxBy[k])}</td><td>${hrs(b.hxBy[k])}</td></tr>`).join('');
function daySheet(d) {
  const x = state.days[d] || {}, base = baseCode(d), ns = notesOf(d);
  openSheet(sheetTitle(longDate(d), `Patrón: ${base ? SHIFTS[base].n : 'sin turno'}`) +
    `<div class="flabel">Turno</div>${chips('shift', [['', 'Según patrón'], ...shiftKeys(x.s === 'X').map((k) => [k, SHIFT_TAG[k].startsWith('EX') ? SHIFT_TAG[k] : SHIFTS[k].n, 'sbg s-' + k])], x.s || '')}
    <div class="note">EX/M, EX/T y EX/N son turnos extra de mañana, tarde y noche. Las horas extra de ese día cuentan en su tipo.</div>
    ${field('Aplicar el turno hasta (para varios días seguidos)', inp('dUntil', d, `type="date" min="${d}"`))}
    <div class="grid2">${field('Horas extra', inp('dHx', x.hx ? String(x.hx).replace('.', ',') : '', 'type="text" inputmode="decimal" placeholder="0"'))}${field('Horas nocturnas', inp('dHn', x.hn ? String(x.hn).replace('.', ',') : '', 'type="text" inputmode="decimal" placeholder="0"'))}</div>
    ${ns.length ? `<div class="flabel">Notas</div>${ns.map((n) => noteRow(n)).join('')}` : ''}
    ${evOn(d).length ? `<div class="flabel">UNIPRO</div>${evOn(d).map((x) => evRow(x)).join('')}` : ''}
    <div class="flabel">Añadir nota</div>${chips('nk', Object.entries(NOTE_KINDS).map(([k, v]) => [k, `${v.e} ${v.n}`]), 'nota')}
    <div class="grid2" style="grid-template-columns:1fr 112px;margin-top:10px">${inp('dNote', '', 'placeholder="Juicio, dentista…" maxlength="300" data-inp="noteKind" aria-label="Texto de la nota"')}${inp('dTime', '', 'type="time" aria-label="Hora"')}</div>
    <div class="mt2"><button class="btn-gold" data-act="daySave" data-d="${d}">Guardar</button></div>`);
}
function noteSheet(n, k) {
  const e = n || { id: '', date: addDays(todayIso(), 1), time: '', text: '', kind: k || 'nota' };
  openSheet(sheetTitle(n ? 'Editar nota' : 'Nueva nota') + chips('nk', Object.entries(NOTE_KINDS).map(([k, v]) => [k, `${v.e} ${v.n}`]), e.kind) +
    field('Texto', `<textarea class="in plain" id="nText" maxlength="300" ${n || k ? '' : 'data-inp="noteKind"'}>${esc(e.text)}</textarea>`) +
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
    const last = Array.from({ length: 6 }, (_, i) => ymAdd(todayIso().slice(0, 7), -i - 1)).filter(hasMonth).map(monthData), n = last.length;
    const avgM = (f) => (n ? r2(last.reduce((t, x) => t + f(x), 0) / n) : 0), inc = avgM((x) => x.inc), day = avgM((x) => x.g - (x.cats.recibos || 0));
    const fx = r2(state.fixed.filter((f) => !f.income).reduce((t, f) => t + f.amt, 0)), ln = r2(loanActive().filter((l) => !l.info).reduce((t, l) => t + l.fee, 0));
    const li = (n, v, cls = '', sub = '') => `<div class="li"><div class="lt"><b>${n}</b>${sub ? `<small>${sub}</small>` : ''}</div><div class="lv ${cls}">${v}</div></div>`;
    return `<div class="card" style="padding:4px 14px">${state.accounts.filter((a) => a.kind !== 'joint').map(row).join('')}</div>
    <div class="btn-row mt"><button class="btn-ghost" style="flex:1" data-act="movNew" data-t="t">🔁 Traspaso</button><button class="btn-ghost" style="flex:1" data-act="movNew" data-t="i">💶 Ingreso</button></div>
    ${head('Un mes normal')}<div class="card" style="padding:4px 14px">${n ? li('Ingresos', '+' + eur(inc), 'pos', `Media de ${plural(n, 'mes', 'meses')}: nómina, prestación y otros`) : ''}${li('Fijos', '−' + eur(fx), '', state.fixed.filter((f) => !f.income).map((f) => esc(f.name)).join(', '))}${li('Aplazados', '−' + eur(ln), '', 'Los que se cobran en tu cuenta')}${n ? li('Día a día', '−' + eur(day), '', 'Media de gasto sin recibos') + li('Te quedaría', eurS(r2(inc - fx - ln - day)), inc - fx - ln - day > 0 ? 'pos' : '') : ''}</div>
    ${n ? '<div class="note" style="margin:8px 4px">La prestación por nacimiento no es para siempre: cuando acabe, bajará la media de ingresos.</div>' : ''}`;
  },
  loans() {
    const act = loanActive(), old = state.loans.filter((l) => !l.left), fee = r2(act.reduce((t, l) => t + l.fee, 0)), rel = release(), max = rel.length ? rel[rel.length - 1].acc : 1;
    const known = r2(act.reduce((t, l) => t + (l.pend != null ? l.pend : l.fee * l.left), 0));
    const card = (l) => {
      const tot = l.total || l.base || l.left, paid = Math.max(0, tot - l.left), pct = tot ? paid / tot * 100 : 0;
      return `<div class="card loan" data-act="loanEdit" data-id="${l.id}"><div class="lh"><span class="semo">${esc(l.emoji)}</span><div class="lt"><b>${esc(l.name)}</b><div class="sub">${l.ref ? '•' + esc(l.ref) + ' · ' : ''}${l.info ? 'en la conjunta · ' : ''}vence ${fullDate(dueDate(loanEnd(l), l.day)).replace(/^\d+ /, l.est ? '' : '$&')}</div></div><div class="lv" style="font-weight:700;white-space:nowrap">${eur(l.fee)}<small class="sub" style="display:block;text-align:right">al mes</small></div></div>
        <div class="bar g"><i style="width:${pct.toFixed(1)}%"></i></div>
        <div class="lf"><span>${l.total ? `${paid} de ${l.total} pagadas · quedan ${l.left}` : `Quedan ${plural(l.left, 'cuota', 'cuotas')}${paid ? ` · ${paid} registradas` : ''}`}</span><b>${l.pend != null ? eur(l.pend) : '≈ ' + eur(r2(l.fee * l.left))}</b></div></div>`;
    };
    return `<div class="row2"><div class="stat"><b>${fmt(fee)}<small>€</small></b><span>${act.some((l) => l.info) ? `Al mes · ${fmt(r2(act.filter((l) => !l.info).reduce((t, l) => t + l.fee, 0)))} € en tu cuenta` : 'Cuotas al mes'}</span></div><div class="stat"><b>${fmt(known)}<small>€</small></b><span>Pendiente en total</span></div></div>
    ${rel.length ? `<div class="card mt"><h3 style="margin-bottom:4px">Ahorro mensual que liberas</h3><div class="sub">Acumulado al terminar la última cuota de cada mes</div>
      ${rel.map((x) => `<div class="free"><span>${cap(MON_S[+x.ym.slice(5) - 1])} ${x.ym.slice(0, 4)}</span><div><div class="bar g"><i style="width:${(x.acc / max * 100).toFixed(1)}%"></i></div></div><b>+${eur(x.acc)}</b></div><small class="sub" style="display:block;margin-top:3px">${esc(x.names.join(' + '))}</small>`).join('')}</div>` : ''}
    ${head('Préstamos y aplazados', '<button class="btn-ghost calbtn" data-act="loanEdit">＋ Añadir</button>')}<div class="gap">${act.map(card).join('') || '<div class="card empty">Sin préstamos activos 🎉</div>'}</div>
    ${old.length ? `<div class="note" style="margin:10px 4px">Terminados: ${old.map((l) => esc(l.name)).join(', ')}</div>` : ''}
    ${head('Calendario de cargos', '<button class="btn-ghost calbtn" data-act="fixedEdit">＋ Fijo</button>')}<div class="card" style="padding:4px 14px">${dues().map(dueRow).join('') || '<div class="empty">Nada programado</div>'}</div>
    <div class="note" style="margin:8px 4px">Al registrar una cuota, el capital pendiente baja descontando el interés que se deduce de tu cuota y plazo. Es una estimación: corrígelo con la cifra del banco cuando quieras. Los que se cobran en la conjunta avanzan solos y no restan de tu cuenta: ya van dentro del paso a la conjunta.</div>`;
  }
};
views.economia = () => {
  if (!ui.movM) ui.movM = todayIso().slice(0, 7);
  return topbar('Economía') + `<div class="card liq"><div class="sub">Liquidez total</div><div class="big">${eur(liquid())}</div><div class="split"><div><b>${eur(avail(mainAcc()))}</b><span>Disponible ${esc(mainAcc().bank)}${mainAcc().ref ? ' •' + esc(mainAcc().ref) : ''}</span></div><div><b>${eur(savings())}</b><span>Ahorro ${esc(saveAccs()[0] ? saveAccs()[0].bank : '')}</span></div></div></div>
  <div class="seg mt">${[['mov', 'Diario'], ['mes', 'Meses'], ['acc', 'Cuentas'], ['loans', 'Préstamos']].map(([k, n]) => `<button class="${ui.seg === k ? 'on' : ''}" data-act="seg" data-v="${k}">${n}</button>`).join('')}</div>${ecoViews[ui.seg]()}`;
};

/* ---------- ECONOMÍA · meses y extractos ---------- */
/* La nómina que entra del 1 al 3 es la del mes anterior */
const payMonth = (date) => (parse(date).getDate() <= 3 ? ymAdd(date.slice(0, 7), -1) : date.slice(0, 7));
const movMonth = (m) => (m.type === 'i' && m.sub === 'n' ? payMonth(m.date) : m.date.slice(0, 7));
const hasMonth = (ym) => !!state.months[ym] || state.mov.some((m) => m.type !== 't' && movMonth(m) === ym);
function monthData(ym) {
  const x = state.months[ym], d = x ? { ...x, cats: { ...x.cats } } : cleanMonth({});
  d.ym = ym; d.src = !!x; d.app = 0;
  state.mov.forEach((m) => {
    if (m.type === 't' || movMonth(m) !== ym || (x && m.date <= x.to)) return;
    d.app++;
    if (m.type === 'i') d[m.sub || 'o'] += m.amt;
    else if (m.jt) d.j -= m.amt;
    else { d.g -= m.amt; d.cats[m.cat] = (d.cats[m.cat] || 0) - m.amt; }
  });
  MF.forEach((k) => { d[k] = r2(d[k]); });
  d.inc = r2(d.n + d.p + d.o + d.b); d.out = r2(d.g + d.j + d.k + d.x); d.sav = r2(d.inc - d.out);
  return d;
}
function monthYears() { const y = new Set([todayIso().slice(0, 4), ...Object.keys(state.months).map((k) => k.slice(0, 4)), ...state.mov.map((m) => m.date.slice(0, 4))]); return [...y].sort(); }
ecoViews.mes = () => {
  const cur = todayIso().slice(0, 7), y = ui.year || (ui.year = hasMonth(cur) || !Object.keys(state.months).length ? cur.slice(0, 4) : Object.keys(state.months).sort().at(-1).slice(0, 4));
  const L = MONTHS.map((_, i) => `${y}-${pad(i + 1)}`).filter(hasMonth).map(monthData), imp = '<button class="btn-gold" data-act="stmt">⬆︎ Importar extracto</button>';
  const years = monthYears(), nav = `<div class="mhead"><button data-act="yearShift" data-v="-1" ${y <= years[0] ? 'disabled' : ''} aria-label="Año anterior">‹</button><b>${y}</b><button data-act="yearShift" data-v="1" ${y >= years.at(-1) ? 'disabled' : ''} aria-label="Año siguiente">›</button></div>`;
  if (!L.length) return `<div class="card">${nav}<div class="empty">Sin datos de este año</div></div><div class="mt">${imp}</div>`;
  if (!L.some((d) => d.ym === ui.mSel)) ui.mSel = L.at(-1).ym;
  const sum = (k) => r2(L.reduce((t, d) => t + d[k], 0)), max = Math.max(...L.map((d) => Math.max(d.inc, d.out)), 1), s = L.find((d) => d.ym === ui.mSel);
  const li = (n, v, cls = '', sub = '') => (v ? `<div class="li"><div class="lt"><b>${n}</b>${sub ? `<small>${sub}</small>` : ''}</div><div class="lv ${cls}">${eurS(v)}</div></div>` : '');
  const cats = Object.entries(s.cats).map(([k, v]) => ({ k, v: r2(v) })).filter((c) => c.v > 0).sort((a, b) => b.v - a.v), ct = cats.reduce((t, c) => t + c.v, 0);
  return `<div class="card">${nav}<div class="tri"><div><b>${fmt(sum('inc'), 0)} €</b><span>Ingresado</span></div><div><b>${fmt(sum('out'), 0)} €</b><span>Ha salido</span></div><div><b class="${sum('sav') < 0 ? 'neg' : 'pos'}">${sum('sav') > 0 ? '+' : ''}${fmt(sum('sav'), 0).replace('-', '−')} €</b><span>Ahorrado</span></div></div>
    <div class="mlist">${L.map((d) => `<button class="mrow ${d.ym === s.ym ? 'on' : ''}" data-act="mSel" data-v="${d.ym}"><span>${cap(MON_S[+d.ym.slice(5) - 1])}</span><span class="mbars"><i class="in" style="width:${(Math.max(0, d.inc) / max * 100).toFixed(1)}%"></i><i class="ou" style="width:${(d.out / max * 100).toFixed(1)}%"></i></span><b class="${d.sav < 0 ? 'neg' : 'pos'}">${d.sav > 0 ? '+' : ''}${fmt(d.sav, 0).replace('-', '−')} €</b></button>`).join('')}</div>
    <div class="lgd"><span><i style="background:#4ade80"></i>Ingresado</span><span><i style="background:#f97316"></i>Ha salido</span><span>A la derecha, lo ahorrado</span></div></div>
  ${head(ymName(s.ym), `<button class="btn-ghost calbtn" data-act="monthEdit" data-v="${s.ym}">Corregir</button>`)}
  <div class="card" style="padding:4px 14px">${li('Nómina', s.n, 'pos')}${li('Prestación por nacimiento', s.p, 'pos')}${li('Otros ingresos', s.o, 'pos')}${li('Bizum', s.b, s.b > 0 ? 'pos' : '', 'Recibidos menos enviados')}${li('Gastado', -s.g)}${li('A la conjunta', -s.j)}${li('Préstamos cancelados', -s.k)}${li('Transferido a tu pareja', -s.x)}
    <div class="li"><div class="lt"><b>${s.sav < 0 ? 'Has tirado de ahorros' : 'Ahorrado'}</b></div><div class="lv ${s.sav < 0 ? 'neg' : 'pos'}" style="font-weight:800">${eurS(s.sav)}</div></div></div>
  <div class="note" style="margin:8px 4px">${s.src ? `Según el extracto hasta el ${shortDate(s.to)}${s.app ? `, más ${plural(s.app, 'movimiento apuntado', 'movimientos apuntados')} después` : ''}.` : 'Con lo que has apuntado en la app.'}${s.pr ? ` No cuenta como ingreso un préstamo de ${eur(s.pr)}.` : ''}</div>
  ${cats.length ? `<div class="card mt"><h3>En qué se fue</h3><div class="donutRow">${donut(cats.map((c) => ({ v: c.v, color: CATS[c.k].c })), { center: `<b style="font-size:14px">${eur(s.g)}</b><small>gastado</small>` })}<div class="leg">${cats.map((c) => `<div><i style="background:${CATS[c.k].c}"></i><span>${CATS[c.k].n}<br><small class="sub">${Math.round(c.v / ct * 100)} %</small></span><b>${eur(c.v)}</b></div>`).join('')}</div></div></div>` : ''}
  <div class="mt2">${imp}</div><div class="note" style="margin:8px 4px">Excel de BBVA o de Openbank. Se lee en tu móvil, no se envía a ningún sitio, y solo se guardan los totales de cada mes.</div>`;
};
function monthSheet(ym) {
  const d = monthData(ym), F = [['n', 'Nómina'], ['p', 'Prestación'], ['o', 'Otros ingresos'], ['b', 'Bizum neto'], ['g', 'Gastado'], ['j', 'A la conjunta'], ['k', 'Préstamos cancelados'], ['x', 'A tu pareja']];
  openSheet(sheetTitle(`Corregir ${ymName(ym).toLowerCase()}`) + `<div class="grid2">${F.map(([k, n]) => field(n + ' (€)', money('me_' + k, d[k]))).join('')}</div>${d.app ? '<div class="note">Lo apuntado en la app este mes queda incluido en estas cifras.</div>' : ''}<div class="mt2"><button class="btn-gold" data-act="monthSave" data-v="${ym}">Guardar</button></div>`);
}

/* Lector mínimo de .xlsx (zip + XML) y de los .xls de Openbank, que por dentro son HTML */
async function unzip(buf, want) {
  const v = new DataView(buf), u = new Uint8Array(buf), out = {}; let e = buf.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('zip');
  let p = v.getUint32(e + 16, true);
  for (let i = v.getUint16(e + 10, true); i > 0; i--) {
    const m = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl));
    if (want.test(name)) {
      const st = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true), raw = u.slice(st, st + size);
      out[name] = m === 0 ? new TextDecoder().decode(raw) : await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    }
    p += 46 + nl + xl + cl;
  }
  return out;
}
async function xlsxRows(buf) {
  const f = await unzip(buf, /^xl\/(sharedStrings\.xml|worksheets\/[^/]+\.xml)$/), dom = (t) => new DOMParser().parseFromString(t, 'text/xml');
  const ss = f['xl/sharedStrings.xml'] ? [...dom(f['xl/sharedStrings.xml']).getElementsByTagName('si')].map((x) => [...x.getElementsByTagName('t')].map((t) => t.textContent).join('')) : [];
  const sh = Object.keys(f).filter((k) => k.includes('worksheets/')).sort()[0]; if (!sh) throw new Error('hoja');
  return [...dom(f[sh]).getElementsByTagName('row')].map((r) => {
    const o = [];
    [...r.getElementsByTagName('c')].forEach((c) => {
      let i = 0; for (const ch of (c.getAttribute('r') || 'A').replace(/\d/g, '')) i = i * 26 + ch.charCodeAt(0) - 64;
      const vv = c.getElementsByTagName('v')[0], t = c.getAttribute('t');
      o[i - 1] = t === 's' ? ss[+vv?.textContent] : t === 'inlineStr' ? c.textContent : vv ? (t === 'str' ? vv.textContent : Number(vv.textContent)) : undefined;
    });
    return Array.from(o, (x) => x ?? '');
  });
}
const xDate = (v) => { if (typeof v === 'number') return iso(new Date(1899, 11, 30 + Math.floor(v))); const m = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/.exec(String(v).trim()); return m ? `${m[3]}-${pad(m[2])}-${pad(m[1])}` : ''; };
const xNum = (v) => (typeof v === 'number' ? r2(v) : parseAmount(v));
async function readStatement(file) {
  const buf = await file.arrayBuffer(), zip = new Uint8Array(buf.slice(0, 2)).join() === '80,75';
  const rows = zip ? await xlsxRows(buf) : [...new DOMParser().parseFromString(new TextDecoder('iso-8859-1').decode(buf), 'text/html').querySelectorAll('tr')].map((r) => [...r.children].map((c) => c.textContent.trim()));
  const hi = rows.findIndex((r) => r.some((c) => norm(c) === 'importe') && r.some((c) => norm(c).startsWith('concepto'))); if (hi < 0) throw new Error('cabecera');
  const H = rows[hi].map(norm), col = (...n) => { for (const x of n) { const i = H.indexOf(x); if (i >= 0) return i; } return -1; };
  const cd = col('fecha', 'fecha operacion', 'f.valor'), cc = col('concepto'), cm = col('movimiento'), ca = col('importe'), cs = col('disponible', 'saldo');
  const L = rows.slice(hi + 1).map((r) => ({ date: xDate(r[cd]), amt: xNum(r[ca]), c: norm(r[cc]).replace(/\s+/g, ' '), m: cm < 0 ? '' : norm(r[cm]).replace(/\s+/g, ' '), bal: cs < 0 ? NaN : xNum(r[cs]) })).filter((x) => isDate(x.date) && numOk(x.amt));
  if (!L.length) throw new Error('vacío');
  const top = rows.slice(0, hi).flat().join(' ').match(/\d{4}[\d ]{12,}\d/), acc = top ? state.accounts.find((a) => a.ref && top[0].replace(/ /g, '').endsWith(a.ref)) : null;
  return { L, acc, from: L.reduce((a, x) => (x.date < a ? x.date : a), L[0].date), to: L.reduce((a, x) => (x.date > a ? x.date : a), L[0].date), bal: (L[0].date >= L.at(-1).date ? L[0] : L.at(-1)).bal };
}
/* Devuelve [campo del mes, categoría]. '' = traspaso entre tus propias cuentas */
function classify(x) {
  const t = `${x.c} ${x.m}`, own = state.bank.own.some((n) => x.m.includes(n) || x.c.includes(n)), par = state.bank.partner.some((n) => t.includes(n)), tr = /transferencia|traspaso/.test(x.c);
  if (x.amt > 0 && /nomina/.test(x.c)) return ['n'];
  if (x.amt > 0 && /^pension|prestacion/.test(x.c)) return ['p'];
  if (/traspaso/.test(x.c)) return Math.abs(x.amt) >= 1500 ? [''] : ['j'];
  if (tr && own) return [''];
  if (tr && par) return ['x'];
  if (/disposicion de prestamo/.test(t)) return ['pr'];
  if (/amortizacion anticipada/.test(t)) return ['k'];
  if (x.c === 'bizum' && /^(recibido|enviado)/.test(x.m)) return ['b'];
  if (x.amt > 0 && /transferencia|ingreso en efectivo|^liq/.test(t)) return ['o'];
  const r = state.bank.rules.find((q) => q.t.some((w) => t.includes(w)));
  if (r) return ['g', r.c];
  if (/amortizacion de prest|adeudo|recibo|comision|tributos/.test(t)) return ['g', 'recibos'];
  return ['g', detectCat(t) || 'otros'];
}
function statementMonths(S) {
  const M = {}, get = (ym) => M[ym] || (M[ym] = { ...cleanMonth({}), to: '' });
  S.L.forEach((x) => {
    const raw = x.date.slice(0, 7), [k, cat] = classify(x), ym = k === 'n' ? payMonth(x.date) : raw;
    get(raw).cnt++; if (x.date > get(raw).to) get(raw).to = x.date;
    if (!k) return;
    const d = get(ym);
    if ('gjkx'.includes(k)) d[k] -= x.amt; else d[k] += x.amt;
    if (k === 'g') d.cats[cat] = (d.cats[cat] || 0) - x.amt;
  });
  for (const ym of Object.keys(M)) { if (!M[ym].cnt) { delete M[ym]; continue; } if (ym < S.to.slice(0, 7)) M[ym].to = `${ym}-${pad(monthLast(ym))}`; M[ym] = cleanMonth(M[ym]); }
  return M;
}
let stmt = null;
async function importStatement(file) {
  try {
    const S = await readStatement(file);
    if (S.acc && S.acc.kind === 'save') {
      stmt = { acc: S.acc.id, bal: S.bal, to: S.to, M: {} };
      openSheet(sheetTitle(esc(S.acc.name), `Extracto hasta el ${shortDate(S.to)}`) + `<div class="card mt"><div class="li"><div class="lt"><b>Saldo en el banco</b></div><div class="lv">${eur(S.bal)}</div></div><div class="li"><div class="lt"><b>Saldo en la app</b></div><div class="lv">${eur(S.acc.bal)}</div></div></div><div class="mt2"><button class="btn-gold" data-act="stmtSave" data-v="1">Poner el saldo del banco</button></div>`); return;
    }
    const M = statementMonths(S), up = Object.keys(M).sort().filter((ym) => !state.months[ym] || M[ym].cnt > state.months[ym].cnt);
    stmt = { acc: mainAcc().id, bal: S.bal, to: S.to, M: Object.fromEntries(up.map((k) => [k, M[k]])) };
    openSheet(sheetTitle('Extracto leído', `${plural(S.L.length, 'movimiento', 'movimientos')} · ${fullDate(S.from)} a ${fullDate(S.to)}`) +
      (up.length ? `<table class="tbl mt"><tr><th>Mes</th><th>Ingresado</th><th>Gastado</th><th>Conjunta</th></tr>${up.map((k) => `<tr><td>${ymName(k)}</td><td>${fmt(M[k].n + M[k].p + M[k].o + M[k].b, 0)} €</td><td>${fmt(M[k].g, 0)} €</td><td>${fmt(M[k].j, 0)} €</td></tr>`).join('')}</table>` : '<div class="warnbox">Esos meses ya estaban igual de completos: no hay nada nuevo que sumar.</div>') +
      `${state.bank.own.length ? '' : '<div class="warnbox">Pon tu nombre en Ajustes → Extractos del banco. Sin él, los traspasos a tus otras cuentas pueden contar como gasto.</div>'}
      ${numOk(S.bal) ? `<div class="flabel">Saldo en el banco: ${eur(S.bal)}. En la app: ${eur(avail(mainAcc()))}</div>${chips('sb', [['1', 'Poner el del banco'], ['0', 'Dejar el mío']], '1')}` : ''}
      <div class="note">Comprueba que es tu cuenta personal${mainAcc().ref ? ' •' + esc(mainAcc().ref) : ''} y no la conjunta. Los traspasos internos de 1.500 € o más se toman como ahorro.</div><div class="mt2"><button class="btn-gold" data-act="stmtSave">Guardar</button></div>`);
  } catch (e) { console.warn(e); toast(typeof DecompressionStream === 'undefined' ? 'Actualiza iOS para poder leer el Excel' : 'No reconozco ese extracto'); }
}

/* Actualización: añade lo nuevo y corrige préstamos sin tocar saldos, gastos, notas ni turnos */
function mergeData(o) {
  if (!confirm('Se añadirán los datos nuevos. Tus gastos, saldos, notas y turnos se conservan. ¿Continuar?')) return;
  if (DB.ok) { DB.set('backup', JSON.parse(JSON.stringify(state))); ui.hasBak = true; }
  const n = cleanState(o), drop = isObj(o.drop) ? o.drop : {}, dl = Array.isArray(drop.loans) ? drop.loans : [], df = Array.isArray(drop.fixed) ? drop.fixed : [];
  state.accounts = state.accounts.filter((a) => a.kind !== 'joint' || state.mov.some((m) => m.acc === a.id || m.to === a.id));
  state.fixed = state.fixed.filter((f) => !df.includes(f.id)); state.loans = state.loans.filter((l) => !dl.includes(l.id));
  n.fixed.forEach((f) => { const e = state.fixed.find((x) => x.id === f.id), paid = state.mov.filter((m) => m.fix === f.id).length; f.next = ymAdd(f.next, paid); if (e) Object.assign(e, f); else state.fixed.push(f); });
  n.loans.forEach((l) => {
    const i = state.loans.findIndex((x) => x.id === l.id);
    for (let k = state.mov.filter((m) => m.loan === l.id).length; k > 0 && l.left > 0; k--) stepLoan(l, l.fee);
    if (i >= 0) state.loans[i] = l; else state.loans.push(l);
  });
  for (const ym of Object.keys(n.months)) if (!state.months[ym] || state.months[ym].cnt < n.months[ym].cnt) state.months[ym] = n.months[ym];
  const add = (a, b) => b.forEach((x) => { if (!a.some((y) => y.id === x.id)) a.push(x); });
  add(state.uni.subj, n.uni.subj); add(state.uni.ev, n.uni.ev); add(state.work.acts, n.work.acts); add(state.venc, n.venc);
  if (!state.work.cfg.pol) state.work.cfg = n.work.cfg;
  if (!state.bank.own.length) state.bank = n.bank;
  if (!state.shifts.start) { state.shifts = n.shifts; state.days = { ...n.days, ...state.days }; }
  state.learn = { ...n.learn, ...state.learn }; state.v = 2;
  rollInfo(); locked = false; ui.view = 'inicio'; save(); render(); toast('Actualizado ✓ Tus gastos siguen ahí');
}

/* ---------- INICIO · lo que viene ---------- */
const evDays = () => state.uni.ev.filter((e) => !e.done).flatMap((e) => { const o = [e.date]; for (let d = e.date; e.end && d < e.end && o.length < 40;) { d = addDays(d, 1); o.push(d); } return o; });
const evOn = (d) => state.uni.ev.filter((e) => d >= e.date && d <= (e.end || e.date));
const evLast = (e) => e.end || e.date;
const evText = (e) => (e.end ? `${parse(e.date).getDate()}${e.date.slice(0, 7) === e.end.slice(0, 7) ? '' : ' ' + MON_S[+e.date.slice(5, 7) - 1]}–${shortDate(e.end)}` : relDate(e.date)) + (e.time ? ' · ' + e.time : '');
const evShift = (e) => { const c = codeOf(e.date); return c ? `<span class="tag sbg s-${c}">${SHIFTS[c].n}</span>` : ''; };
const evRow = (e) => `<div class="li ${e.done ? 'done' : ''}"><button class="chk ${e.done ? 'on' : ''}" data-act="evChk" data-id="${e.id}" aria-label="Marcar como hecho">${CHECK}</button><div class="lt" data-act="evEdit" data-id="${e.id}"><b>${EV_KINDS[e.kind].e} ${esc(e.text)}</b><small class="${!e.done && evLast(e) < todayIso() ? 'late' : ''}">${evText(e)}</small></div>${evShift(e)}</div>`;
const evNext = () => state.uni.ev.filter((e) => !e.done && evLast(e) >= addDays(todayIso(), -7)).sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
const vencRow = (v) => { const n = diffDays(todayIso(), v.date); return `<div class="li"><span class="semo">🗓️</span><div class="lt" data-act="vencEdit" data-id="${v.id}"><b>${esc(v.name)}</b><small class="${n <= 30 ? 'late' : ''}">${fullDate(v.date)} · ${n < 0 ? 'caducado' : n === 0 ? 'hoy' : `en ${plural(n, 'día', 'días')}`}</small></div><button class="okb" data-act="vencDone" data-id="${v.id}" aria-label="Renovado: ${esc(v.name)}">✓</button></div>`; };
function comingCard() {
  const lim = addDays(todayIso(), 30), ev = evNext().filter((e) => e.date <= lim).slice(0, 5), vs = state.venc.slice().sort((a, b) => a.date.localeCompare(b.date)), d = parse(todayIso()).getDate(), pm = ymAdd(todayIso().slice(0, 7), -1);
  const bolsa = d <= 10 && state.work.acts.some((a) => a.date.startsWith(pm)) ? `<div class="warnbox" style="margin:12px 0 0">Bolsa de extras: la lista provisional sale antes del día 5 y hay 3 días hábiles para reclamar. Tu cuenta de ${MONTHS[+pm.slice(5) - 1]}: <b>${fmt(baremo(pm).total)} puntos</b>.</div>` : '';
  return bolsa + (state.uni.ev.length ? head('UNIPRO', '<button class="btn-ghost calbtn" data-act="nav" data-v="unipro">Ver todo</button>') + `<div class="card" style="padding:4px 14px">${ev.map(evRow).join('') || '<div class="empty" style="padding:12px">Nada en los próximos 30 días</div>'}</div>` : '') +
    head('Vencimientos', '<button class="btn-ghost calbtn" data-act="vencEdit">＋ Añadir</button>') + `<div class="card" style="padding:4px 14px">${vs.slice(0, 6).map(vencRow).join('') || '<div class="empty" style="padding:12px">ITV, seguro, DNI, carné, garantías…</div>'}</div>`;
}
function vencSheet(v) {
  const e = v || { id: '', name: '', date: addDays(todayIso(), 30), rep: 12 };
  openSheet(sheetTitle(v ? 'Editar vencimiento' : 'Nuevo vencimiento') + field('Qué caduca', inp('vName', e.name, 'maxlength="80" list="vL" placeholder="ITV, seguro del coche…"')) + '<datalist id="vL"><option>ITV<option>Seguro del coche<option>Seguro de hogar<option>DNI<option>Carné de conducir<option>Pasaporte<option>Garantía</datalist>' + field('Fecha', inp('vDate', e.date, 'type="date"')) +
    `<div class="flabel">Se repite</div>${chips('rep', [['0', 'No'], ['12', 'Cada año'], ['24', 'Cada 2 años'], ['60', 'Cada 5'], ['120', 'Cada 10']], String(e.rep))}<div class="mt2"><button class="btn-gold" data-act="vencSave" data-id="${e.id}">Guardar</button></div>${v ? `<div class="mt"><button class="btn-ghost danger wide" data-act="vencDel" data-id="${v.id}">Eliminar</button></div>` : ''}`);
}

/* ---------- UNIPRO ---------- */
const cont = (s) => ({ now: r2(s.parts.reduce((t, p) => t + (p.v == null ? 0 : p.w * p.v / 10), 0)), max: r2(s.parts.reduce((t, p) => t + p.w * (p.v == null ? 10 : p.v) / 10, 0)), left: s.parts.filter((p) => p.v == null) });
const finalOf = (s) => (s.fin != null ? s.fin : s.ex == null || s.own || cont(s).now < 5 || s.ex < 5 ? null : r2(0.7 * cont(s).now + 0.3 * s.ex));
const nt = (n) => String(r2(n)).replace('.', ',');
function subjCard(s) {
  const c = cont(s), f = finalOf(s), need = (x) => Math.ceil((x - 0.7 * c.now) / 0.3 * 10) / 10;
  let b = '';
  if (f != null) b = `<div class="lf"><span>${s.parts.length ? `Continua ${nt(c.now)} · ` : ''}${s.ex != null ? `examen ${nt(s.ex)}` : ''}</span></div>`;
  else if (s.parts.length) {
    const goals = [7, 8, 9].map((x) => [x, need(x)]).filter(([, n]) => n > 5 && n <= 10);
    b = `<div class="bar g"><i style="width:${c.now * 10}%"></i></div><div class="lf"><span>Continua ${nt(c.now)}${c.left.length ? ` · puede llegar a ${nt(c.max)}` : ''}</span></div>
      ${c.left.length ? `<div class="warnbox">Falta: ${esc(c.left.map((p) => p.n).join(', '))}. Vale ${nt(c.max - c.now)} puntos.</div>` : ''}
      ${s.ex != null && s.ex < 5 ? '<div class="warnbox">Examen por debajo de 5: tocaría la extraordinaria.</div>' : c.now >= 5 ? `<div class="note">Con un 5 en el examen acabas con un ${nt(0.7 * c.now + 1.5)}.${goals.map(([x, n]) => ` Para un ${x} necesitas un ${nt(n)}.`).join('')}</div>` : '<div class="note">Necesitas un 5 en la continua para poder examinarte.</div>'}`;
  }
  return `<div class="card loan" data-act="subjEdit" data-id="${s.id}"><div class="lh"><div class="lt"><b>${esc(s.name)}</b><div class="sub">${esc(s.info)}</div></div>${f != null ? `<div class="grade ${f < 5 ? 'bad' : ''}">${nt(f)}<small>${f >= 9 ? 'Sobresaliente' : f >= 7 ? 'Notable' : f >= 5 ? 'Aprobado' : 'Suspenso'}</small></div>` : '<span class="tag">En curso</span>'}</div>${b}</div>`;
}
views.unipro = () => {
  const ev = evNext(), open = state.uni.subj.filter((s) => finalOf(s) == null), old = state.uni.subj.filter((s) => finalOf(s) != null), gr = old.filter((s) => !s.own).map(finalOf), ex = ev.find((e) => e.kind === 'examen' && evLast(e) >= todayIso()), n = ex ? diffDays(todayIso(), ex.date) : 0;
  return topbar('UNIPRO') + (ex ? `<div class="card hero" style="min-height:0"><div class="sub">Próximos exámenes</div><h3>${n > 0 ? `Faltan ${plural(n, 'día', 'días')}` : 'Es ahora'}</h3><p>${evText(ex)} · te toca ${codeOf(ex.date) ? SHIFTS[codeOf(ex.date)].n.toLowerCase() : 'sin turno asignado'}</p></div>` : '') +
    head('Calendario', '<button class="btn-ghost calbtn" data-act="evEdit">＋ Añadir</button>') + `<div class="card" style="padding:4px 14px">${(ui.evAll ? ev : ev.slice(0, 6)).map(evRow).join('') || '<div class="empty">Nada pendiente</div>'}</div>${ev.length > 6 ? `<div class="mt"><button class="btn-ghost wide" data-act="evMore">${ui.evAll ? 'Ver menos' : `Ver todo (${ev.length})`}</button></div>` : ''}
    ${head('En curso', '<button class="btn-ghost calbtn" data-act="subjEdit">＋ Asignatura</button>')}<div class="gap">${open.map(subjCard).join('') || '<div class="card empty">Sin asignaturas en curso</div>'}</div>
    ${old.length ? head('Terminadas', gr.length ? `<span class="sub">Media del grado ${nt(gr.reduce((a, b) => a + b, 0) / gr.length)}</span>` : '') + `<div class="gap">${old.map(subjCard).join('')}</div>` : ''}
    <div class="note" style="margin:10px 4px">La continua cuenta un 70 % y el examen un 30 %. Hace falta un 5 en cada parte. Las notas no se leen solas del campus: apúntalas al salir.</div>`;
};
function evSheet(e) {
  const x = e || { id: '', kind: 'entrega', text: '', date: todayIso(), end: '', time: '' };
  openSheet(sheetTitle(e ? 'Editar fecha' : 'Nueva fecha') + chips('ek', Object.entries(EV_KINDS).map(([k, v]) => [k, `${v.e} ${v.n}`]), x.kind) + field('Qué es', inp('eText', x.text, 'maxlength="160" placeholder="Actividad 1 de…"')) +
    `<div class="grid2">${field('Fecha', inp('eDate', x.date, 'type="date"'))}${field('Hora (opcional)', inp('eTime', x.time, 'type="time"'))}</div>${field('Hasta (si dura varios días)', inp('eEnd', x.end, 'type="date"'))}<div class="mt2"><button class="btn-gold" data-act="evSave" data-id="${x.id}">Guardar</button></div>${e ? `<div class="mt"><button class="btn-ghost danger wide" data-act="evDel" data-id="${e.id}">Eliminar</button></div>` : ''}`);
}
const DEF_PARTS = [['Foro 1', 0.75], ['Foro 2', 0.75], ['Actividad 1', 3.5], ['Actividad 2', 3.5], ['Test', 1.5]];
function subjSheet(s) {
  const e = s || { id: '', name: '', info: '', ex: null, parts: DEF_PARTS.map(([n, w]) => ({ n, w, v: null })) };
  openSheet(sheetTitle(s ? esc(s.name) : 'Nueva asignatura', 'Notas sobre 10. Deja en blanco lo que falte.') + field('Nombre', inp('sName', e.name, 'maxlength="80"')) + field('Detalle (opcional)', inp('sInfo', e.info, 'maxlength="120" placeholder="Examen en junio"')) +
    `<div class="flabel">Evaluación continua</div>${e.parts.map((p, i) => `<div class="prow"><span>${esc(p.n)}<small>vale ${nt(p.w)}</small></span><input class="in" id="sp${i}" type="text" inputmode="decimal" value="${p.v == null ? '' : nt(p.v)}" placeholder="–" aria-label="Nota de ${esc(p.n)}"></div>`).join('')}
    <div class="prow"><span><b>Examen</b><small>30 % de la nota final</small></span><input class="in" id="sEx" type="text" inputmode="decimal" value="${e.ex == null ? '' : nt(e.ex)}" placeholder="–" aria-label="Nota del examen"></div>
    ${field('Nota final oficial (si ya ha salido)', inp('sFin', s && s.fin != null ? nt(s.fin) : '', 'type="text" inputmode="decimal"'))}
    <div class="mt2"><button class="btn-gold" data-act="subjSave" data-id="${e.id}">Guardar</button></div>${s ? `<div class="mt"><button class="btn-ghost danger wide" data-act="subjDel" data-id="${s.id}">Eliminar</button></div>` : ''}`);
}

/* ---------- TRABAJO ---------- */
const actPts = (a) => r2(Object.entries(a.pts).reduce((t, [k, n]) => t + PTS[k].v * n, 0));
function fullYears(from, to) { const a = parse(from), b = parse(to); return Math.max(0, b.getFullYear() - a.getFullYear() - (b.getMonth() < a.getMonth() || (b.getMonth() === a.getMonth() && b.getDate() < a.getDate()) ? 1 : 0)); }
/* Baremo mensual (arts. 10 y 11 del reglamento). Topes por bloque: 3,5 + 2,5 + 2 + 1 + 1 = 10 */
function baremo(ym) {
  const cnt = {}, w = state.work, m = w.mon[ym] || {}, strict = w.cfg.rule !== 'art11', end = `${ym}-${pad(monthLast(ym))}`;
  w.acts.filter((a) => a.date.startsWith(ym)).forEach((a) => Object.entries(a.pts).forEach(([k, n]) => { cnt[k] = (cnt[k] || 0) + n; }));
  const B = BLOCKS.map(([b, name, max]) => { const raw = r2(Object.keys(PTS).filter((k) => PTS[k].b === b).reduce((s, k) => s + (k === 'den' && (cnt.den || 0) < MIN_DEN ? 0 : (cnt[k] || 0) * PTS[k].v), 0)); return { b, name, max, raw, v: Math.min(max, raw) }; });
  const just = m.just || 0, unj = m.unj || 0;
  let as = just || unj || m.late ? 0 : 1; if (!strict && !unj && !m.late && just > 0 && just <= 3) as = 0.5;
  const yrs = w.cfg.pol ? fullYears(w.cfg.pol, end) : 0;
  B.push({ b: 4, name: 'Asistencia', max: 1, raw: as, v: as }, { b: 5, name: 'Antigüedad', max: 1, raw: r2(yrs * 0.05), v: Math.min(1, r2(yrs * 0.05)) });
  let total = r2(B.reduce((s, x) => s + x.v, 0)), zero = '';
  if (strict && just > 2) zero = 'Más de 2 jornadas de ausencia justificada: 0 puntos (art. 10).';
  else if (strict && unj) zero = 'Falta injustificada: se pierden todos los puntos (art. 10).';
  if (zero) total = 0; else if (unj) total = Math.max(0, r2(total - unj));
  const ap = Array.from({ length: monthLast(ym) }, (_, i) => codeOf(`${ym}-${pad(i + 1)}`)).filter((c) => c === 'AP').length;
  return { cnt, B, total, zero, yrs, ap };
}
/* La app es un índice: nada que identifique a personas o vehículos */
const PRIV = [/(^|[^\w])[XYZ]?\d{7,8}[\s-]?[A-Za-z]($|[^\w])/i, /(^|[^\w/])\d{4}[\s-]?[BCDFGHJKLMNPRSTVWXYZ]{3}($|[^\w])/i, /(^|\D)[6789]\d{2}[\s.-]?\d{3}[\s.-]?\d{3}($|\D)/];
const hasPriv = (t) => PRIV.some((r) => r.test(t));
const actRow = (a) => { const p = actPts(a), k = Object.keys(a.pts)[0]; return `<button class="li mv" data-act="actEdit" data-id="${a.id}"><span class="semo">${k ? PTS[k].e : '•'}</span><span class="lt"><b>${a.num ? esc(a.num) + ' · ' : ''}${esc(a.asu || (k ? PTS[k].n : 'Actuación'))}</b><small>${esc([a.ats ? 'Atestado ' + a.ats : '', a.zone, a.hint].filter(Boolean).join(' · ') || Object.keys(a.pts).map((x) => PTS[x].n).join(', '))}</small>${a.todo && !a.done ? `<small class="late">Pendiente: ${esc(a.todo)}</small>` : ''}</span><span class="lv">${p ? '+' + nt(p) : ''}</span></button>`; };
function actList() {
  const q = norm(ui.wq), ym = ui.wM;
  const L = state.work.acts.filter((a) => (q ? norm([a.num, a.ats, a.asu, a.zone, a.hint, a.todo, ...Object.keys(a.pts).map((k) => PTS[k].n)].join(' ')).includes(q) : ui.wf === 'pend' || a.date.startsWith(ym)) && (!ui.wf || (ui.wf === 'pend' ? a.todo && !a.done : ui.wf === 'ate' ? a.pts.ate || a.ats : Object.keys(a.pts).some((k) => PTS[k].b === +ui.wf)))).sort((a, b) => b.date.localeCompare(a.date) || b.num.localeCompare(a.num, 'es', { numeric: true }));
  if (!L.length) return `<div class="card empty">${state.work.acts.length ? 'Ninguna actuación coincide.' : 'Apunta tu primera actuación al acabar el turno.'}</div>`;
  const g = {}; L.slice(0, 400).forEach((a) => (g[a.date] = g[a.date] || []).push(a));
  return (q ? `<div class="dayh"><span>${plural(L.length, 'resultado', 'resultados')} en todos los meses</span></div>` : '') + Object.keys(g).map((d) => { const c = codeOf(d), p = r2(g[d].reduce((t, a) => t + actPts(a), 0)); return `<div class="dayh"><span>${relDate(d)}${c ? ` · ${SHIFTS[c].n}` : ''}</span><span>${plural(g[d].length, 'actuación', 'actuaciones')} · ${nt(p)} pts</span></div><div class="card" style="padding:2px 14px">${g[d].map(actRow).join('')}</div>`; }).join('');
}
function wMonths() { const t = todayIso().slice(0, 7), o = new Set(state.work.acts.map((a) => a.date.slice(0, 7))); for (let i = -12; i <= 2; i++) o.add(ymAdd(t, i)); o.add(ui.wM); return [...o].sort().reverse(); }
const wMonth = (v) => `<div class="mhead"><button data-act="wShift" data-v="-1" aria-label="Mes anterior">‹</button><select class="msel" data-inp="wMonth" aria-label="Elegir mes">${wMonths().map((m) => `<option value="${m}" ${m === v ? 'selected' : ''}>${ymName(m)}</option>`).join('')}</select><button data-act="wShift" data-v="1" aria-label="Mes siguiente">›</button></div>`;
const workViews = {
  acts() {
    const F = [['', 'Todas'], ['ate', '📄 Atestados'], ['pend', '⏳ Pendientes'], ['1', 'Operativa'], ['2', 'Tráfico'], ['3', 'Administrativo']];
    return `<button class="btn-gold" data-act="actEdit">＋ Actuación</button>
    <input class="in full mt" type="search" placeholder="Buscar carta, atestado, asunto, zona…" value="${esc(ui.wq)}" data-inp="workQ" autocomplete="off" aria-label="Buscar actuaciones">
    <div class="chips">${F.map(([k, n]) => `<button class="chip ${ui.wf === k ? 'on' : ''}" data-act="wFilter" data-v="${k}">${n}</button>`).join('')}</div>
    <div class="card" style="padding:8px 14px">${wMonth(ui.wM)}</div><div id="actList">${actList()}</div>
    <div class="note" style="margin:10px 4px">Es un índice para encontrar la carta en el programa oficial. No apuntes nombres, DNI, matrículas ni direcciones exactas.</div>`;
  },
  pts() {
    const ym = ui.wM, x = baremo(ym), m = state.work.mon[ym] || {}, den = x.cnt.den || 0;
    const tip = (b) => {
      const k = Object.keys(PTS).filter((i) => PTS[i].b === b.b && x.cnt[i]).map((i) => `${PTS[i].n} ×${x.cnt[i]}`).join(', ');
      const o = [k || (b.b < 4 ? 'Nada apuntado' : ''), b.b === 4 ? (b.v === 1 ? 'Todas las jornadas y puntual' : 'Hay ausencias o retrasos') : '', b.b === 5 ? (state.work.cfg.pol ? plural(x.yrs, 'año completo', 'años completos') : 'Pon tu fecha de ingreso en «Mi servicio»') : '', b.raw > b.max ? `Al tope: te sobran ${nt(b.raw - b.max)}` : ''].filter(Boolean).join(' · ');
      return o + (b.b === 2 && den > 0 && den < MIN_DEN ? `<br><span class="late">Llevas ${plural(den, 'denuncia', 'denuncias')}: ${MIN_DEN - den === 1 ? 'falta 1' : `faltan ${MIN_DEN - den}`} para que puntúen</span>` : '');
    };
    const hist = Object.keys(state.work.mon).concat(state.work.acts.map((a) => a.date.slice(0, 7))).filter((v, i, a) => a.indexOf(v) === i).sort().reverse().slice(0, 12);
    const n = monthLast(ym), t = todayIso(), byDay = {}; state.work.acts.filter((a) => a.date.startsWith(ym)).forEach((a) => { byDay[a.date] = r2((byDay[a.date] || 0) + actPts(a)); });
    let cal = DAYS_S.map((d) => `<div class="h">${d}</div>`).join('') + '<div></div>'.repeat(dowIdx(parse(ym + '-01')));
    for (let i = 1; i <= n; i++) { const d = `${ym}-${pad(i)}`, k = codeOf(d), v = byDay[d]; cal += `<button class="c ${k ? 'sbg s-' + k : ''} ${d === t ? 't' : ''} ${v ? '' : 'dim'}" data-act="dayPts" data-d="${d}" aria-label="${i}${v ? ', ' + nt(v) + ' puntos' : ''}"><span class="n">${i}</span><span class="k">${k ? SHIFT_TAG[k] : ''}</span><span class="m">${v ? '+' + nt(v) : ''}</span></button>`; }
    return `<div class="card">${wMonth(ym)}<div class="cal scal pcal">${cal}</div><div class="note">Toca un día para apuntar los puntos de ese día.</div></div>
    <div class="card mt"><div class="ptot"><b>${fmt(x.total)}</b><span>de 10 puntos</span></div>${x.zero ? `<div class="warnbox">${x.zero}</div>` : ''}
      ${x.B.map((b) => `<div class="pblk"><div class="lf"><span><b>${b.b}. ${b.name}</b></span><b>${fmt(b.v)} / ${fmt(b.max)}</b></div><div class="bar"><i style="width:${(b.v / b.max * 100).toFixed(1)}%"></i></div><small>${tip(b)}</small></div>`).join('')}</div>
    ${x.ap ? `<div class="warnbox">Este mes tienes ${plural(x.ap, 'día', 'días')} de asuntos propios. El reglamento habla de «permisos», ${x.ap > 2 ? 'así que si Jefatura los cuenta como ausencia te quedarías a 0. Pregúntalo' : 'así que pregunta si los cuentan como ausencia'}. Aquí no se han restado.</div>` : ''}
    ${head('Asistencia y resultado')}<div class="card"><div class="grid2">${field('Jornadas justificadas (baja, permiso)', inp('wJust', m.just || '', 'inputmode="numeric" placeholder="0"'))}${field('Faltas injustificadas', inp('wUnj', m.unj || '', 'inputmode="numeric" placeholder="0"'))}${field('Puntos oficiales', inp('wOf', m.of ? nt(m.of) : '', 'inputmode="decimal" placeholder="Según la lista"'))}${field('Tu puesto en la bolsa', inp('wPos', m.pos || '', 'inputmode="numeric" placeholder="1"'))}</div>
      <div class="flabel">¿Algún retraso?</div>${chips('late', [['0', 'No'], ['1', 'Sí']], m.late ? '1' : '0')}
      <div class="flabel">Ausencias: el reglamento se contradice. Contar según…</div>${chips('rule', [['art10', 'Artículo 10, más estricto'], ['art11', 'Cuadro del artículo 11']], state.work.cfg.rule)}
      <div class="mt"><button class="btn-gold" data-act="wMonSave">Guardar</button></div></div>
    ${hist.length ? head('Historial') + `<div class="card"><table class="tbl"><tr><th>Mes</th><th>Mi cuenta</th><th>Oficial</th><th>Puesto</th></tr>${hist.map((h) => { const o = state.work.mon[h] || {}; return `<tr><td>${ymName(h)}</td><td>${fmt(baremo(h).total)}</td><td>${o.of ? fmt(o.of) : '–'}</td><td>${o.pos ? o.pos + '.º' : '–'}</td></tr>`; }).join('')}</table></div>` : ''}
    <div class="note" style="margin:10px 4px">Es tu cuenta, no la oficial. La lista provisional sale antes del día 5; tienes 3 días hábiles para reclamar y la definitiva sale antes del 10.</div>`;
  },
  serv() {
    const c = state.work.cfg, t = todayIso(), y = t.slice(0, 4), st = shiftStats(`${y}-01-01`, `${y}-12-31`), base = c.army || c.pol, js = state.notes.filter((n) => n.kind === 'juicio' && !n.done && n.date >= t).sort((a, b) => a.date.localeCompare(b.date));
    const shift = base ? iso(new Date(parse(base).getFullYear(), parse(base).getMonth() + c.gap, parse(base).getDate())) : null, yrs = shift ? fullYears(shift, t) : 0, tr = Math.floor(yrs / 3);
    const nx = shift ? iso(new Date(parse(shift).getFullYear() + (tr + 1) * 3, parse(shift).getMonth(), parse(shift).getDate())) : null, py = c.pol ? fullYears(c.pol, t) : 0, pn = c.pol ? `${+c.pol.slice(0, 4) + py + 1}${c.pol.slice(4)}` : '';
    const li = (n, v, sub = '') => `<div class="li"><div class="lt"><b>${n}</b>${sub ? `<small>${sub}</small>` : ''}</div><div class="lv">${v}</div></div>`;
    return `${base ? `<div class="card" style="padding:4px 14px">${c.pol ? li('Policía Local', plural(py, 'año', 'años'), `Desde el ${fullDate(c.pol)} · cumples ${py + 1} el ${fullDate(pn)}`) : ''}${c.army ? li('Servicio total', plural(yrs, 'año', 'años'), `Desde el ${fullDate(c.army)}, contando el Ejército`) : ''}${li('Trienios', tr, `El ${tr + 1}.º, el ${fullDate(nx)}`)}${c.pol ? li('Puntos por antigüedad', nt(Math.min(1, py * 0.05)), 'Solo cuenta el tiempo en este cuerpo') : ''}</div>
    <div class="note" style="margin:8px 4px">Los trienios salen de sumar todo el tiempo desde tu primera fecha${c.gap ? `, menos ${plural(c.gap, 'mes', 'meses')} sin servicio` : ', como si no hubiera habido parones'}. El dato que vale es el que te haya reconocido el ayuntamiento.</div>` : ''}
    <div class="card mt"><div class="grid2">${field('Ingreso en Policía Local', inp('cPol', c.pol || '', 'type="date"'))}${field('Ingreso en el Ejército', inp('cArmy', c.army || '', 'type="date"'))}</div>${field('Meses sin servicio entre medias', inp('cGap', c.gap || '', 'inputmode="numeric" placeholder="0"'))}<div class="mt"><button class="btn-ghost" data-act="cfgSave">Guardar fechas</button></div></div>
    ${head('Juicios', '<button class="btn-ghost calbtn" data-act="noteNew" data-k="juicio">＋ Juicio</button>')}<div class="card" style="padding:4px 14px">${js.map((n) => noteRow(n, true)).join('') || '<div class="empty" style="padding:12px">Ninguno pendiente</div>'}</div>
    ${head(`Horas en ${y}`)}<div class="card" style="padding:4px 14px">${li('Horas extra', hrs(st.hx))}${Object.keys(HX_N).filter((k) => st.hxBy[k]).map((k) => li('· ' + HX_N[k], hrs(st.hxBy[k]) + ` <small class="sub">${k === 'P' ? '' : plural(st[k], 'turno', 'turnos')}</small>`)).join('')}${li('Horas nocturnas', hrs(st.hn))}</div><div class="note" style="margin:8px 4px">Se apuntan en Turnos, tocando el día.</div>`;
  }
};
views.trabajo = () => {
  if (!ui.wM) ui.wM = todayIso().slice(0, 7);
  return topbar('Trabajo') + `<div class="seg">${[['acts', 'Actuaciones'], ['pts', 'Puntos'], ['serv', 'Mi servicio']].map(([k, n]) => `<button class="${ui.wseg === k ? 'on' : ''}" data-act="wseg" data-v="${k}">${n}</button>`).join('')}</div>${workViews[ui.wseg]()}`;
};
function ptsBox() {
  const p = sel.pts, on = Object.keys(p);
  return `<div class="wrapchips">${Object.keys(PTS).map((k) => `<button type="button" class="chip ${p[k] ? 'on' : ''}" data-act="ptTog" data-v="${k}" aria-pressed="${!!p[k]}">${PTS[k].e} ${PTS[k].n}</button>`).join('')}</div>
    ${on.filter((k) => PTS[k].v).map((k) => `<div class="prow"><span>${PTS[k].n}<small>${nt(PTS[k].v)} cada una</small></span><span class="step"><button type="button" data-act="ptAdd" data-v="${k}" data-n="-1" aria-label="Quitar una">−</button><b>${p[k]}</b><button type="button" data-act="ptAdd" data-v="${k}" data-n="1" aria-label="Añadir una">＋</button></span></div>`).join('')}
    ${on.length ? `<div class="note">Suma <b>${nt(actPts({ pts: p }))} puntos</b>${p.den ? `. Las denuncias de tráfico puntúan a partir de ${MIN_DEN} al mes` : ''}</div>` : ''}`;
}
/* Puntos rápidos de un día, sin número de carta. Las actuaciones con carta de ese día se ven aparte. */
function dayPtsSheet(d) {
  const q = state.work.acts.find((a) => a.id === 'p' + d), others = state.work.acts.filter((a) => a.date === d && a !== q), c = codeOf(d);
  sel = { pts: { ...(q ? q.pts : {}) } };
  openSheet(sheetTitle(longDate(d), c ? SHIFTS[c].t : 'Sin turno') + (others.length ? `<div class="flabel">Con número de carta</div>${others.map(actRow).join('')}` : '') +
    `<div class="flabel">Puntos del día</div><div id="ptsBox">${ptsBox()}</div><div class="mt2"><button class="btn-gold" data-act="dayPtsSave" data-d="${d}">Guardar</button></div>
    <div class="mt"><button class="btn-ghost wide" data-act="actNewOn" data-d="${d}">＋ Actuación con número de carta</button></div>`);
}
function actSheet(a, day) {
  const e = a || { id: '', num: '', date: day || todayIso(), asu: '', ats: '', zone: '', hint: '', todo: '', done: false, pts: {} };
  sel = { pts: { ...e.pts } };
  openSheet(sheetTitle(a ? 'Editar actuación' : 'Nueva actuación') + `<div class="grid2">${field('Número de carta', inp('aNum', e.num, 'maxlength="30" placeholder="10421/2026"'))}${field('Fecha', inp('aDate', e.date, 'type="date"'))}</div>
    <div class="flabel">Qué fue (puedes marcar varias)</div><div id="ptsBox">${ptsBox()}</div>
    ${field('Asunto', inp('aAsu', e.asu, 'maxlength="80" list="asL" placeholder="LO 4/2015, art. 36.16"'))}<datalist id="asL"><option>LO 4/2015, art. 36.16<option>Accidente de tráfico<option>Alcoholemia<option>Ordenanza de convivencia<option>Ruidos<option>Auxilio a persona<option>Control de seguridad vial<option>Animales<option>Violencia de género<option>Hurto</datalist>
    <div class="grid2">${field('N.º de atestado', inp('aAts', e.ats, 'maxlength="30" placeholder="Si lo hay"'))}${field('Zona', inp('aZone', e.zone, 'maxlength="60" placeholder="Centro, parque…"'))}</div>
    ${field('Pista para acordarte', inp('aHint', e.hint, 'maxlength="160" placeholder="Cigarrillo en el parque"'))}${field('Pendiente', inp('aTodo', e.todo, 'maxlength="120" placeholder="Remitir el acta"'))}
    ${a && a.todo ? chips('ad', [['0', '⏳ Pendiente'], ['1', '✓ Hecho']], a.done ? '1' : '0') : ''}
    <div class="note">Sin nombres, DNI, matrículas ni direcciones exactas: eso, en el programa oficial.</div>
    <div class="mt2"><button class="btn-gold" data-act="actSave" data-id="${e.id}">Guardar</button></div>${a ? `<div class="mt"><button class="btn-ghost danger wide" data-act="actDel" data-id="${a.id}">Eliminar</button></div>` : ''}`);
}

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
    <div data-only="i"><div class="flabel">Tipo de ingreso</div>${chips('isub', [['n', 'Nómina'], ['p', 'Prestación'], ['o', 'Otro']], e.sub || 'o')}</div>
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
    <div class="flabel">¿Dónde se cobra?</div>${chips('linfo', [['0', 'En mi cuenta'], ['1', 'En la conjunta']], e.info ? '1' : '0')}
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
  <div class="card"><h3>Extractos del banco</h3><div class="sub" style="line-height:1.45">La app usa estos nombres para no contar como gasto los traspasos entre tus cuentas.</div>
    ${field('Tu nombre en el banco', inp('bOwn', state.bank.own.join(', '), 'maxlength="300" placeholder="nombre y apellidos"'))}${field('Nombre de tu pareja', inp('bPar', state.bank.partner.join(', '), 'maxlength="300"'))}
    <div class="mt"><button class="btn-ghost" data-act="bankSave">Guardar nombres</button></div></div>
  <div class="card"><h3>Copia de seguridad</h3><div class="sub">Tus datos solo están en este dispositivo. Exporta una copia de vez en cuando y guárdala en iCloud.</div>
    <div class="btn-row mt"><button class="btn-ghost" data-act="exportAll">⬇︎ Exportar todo</button><button class="btn-ghost" data-act="importAll">⬆︎ Importar</button></div><div class="note" id="storeInfo"></div>${ui.hasBak ? '<div class="mt"><button class="btn-ghost wide" data-act="bakRestore">Volver a como estaba antes de actualizar</button></div>' : ''}</div>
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
    if (o.merge === true && state.ready) { mergeData(o); return; }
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
  noteNew: (el) => noteSheet(null, el.dataset.k),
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
    const o = { type, date, name: name || (type === 't' ? 'Traspaso' : type === 'i' ? { n: 'Nómina', p: 'Prestación', o: 'Ingreso' }[sel.isub] : CATS[sel.cat].n), cat: type === 'g' ? sel.cat : 'ingreso', amt: type === 'g' ? -amt : amt, acc, how: type === 'g' ? sel.how : '' };
    if (type === 't') o.to = to;
    if (type === 'i') o.sub = sel.isub;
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
    const l = state.loans.find((x) => x.id === el.dataset.id), o = { name, fee, left, total, pend, next: nx.slice(0, 7), info: sel.linfo === '1' };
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

/* meses y extractos */
  stmt: () => $('#fileStmt').click(),
  yearShift: (el) => { ui.year = String(+ui.year + +el.dataset.v); render(true); },
  mSel: (el) => { ui.mSel = el.dataset.v; render(true); },
  monthEdit: (el) => monthSheet(el.dataset.v),
  monthSave: (el) => {
    const ym = el.dataset.v, d = monthData(ym), o = {};
    for (const k of MF) { if (k === 'pr') continue; const v = parseAmount(val('me_' + k) || '0'); if (!numOk(v)) { toast('Revisa los importes'); return; } o[k] = v; }
    const t = todayIso(), end = `${ym}-${pad(monthLast(ym))}`;
    state.months[ym] = cleanMonth({ ...d, ...o, to: d.app || !d.to ? (end < t ? end : t) : d.to }); done('Mes corregido ✓');
  },
  stmtSave: (el) => {
    if (!stmt) return;
    Object.assign(state.months, stmt.M);
    const a = accBy(stmt.acc);
    if (a && numOk(stmt.bal) && (el.dataset.v === '1' || sel.sb === '1')) {
      a.bal = r2(stmt.bal + state.mov.filter((m) => m.date > stmt.to).reduce((t, m) => t + (m.type === 't' ? (m.to === a.id ? m.amt : m.acc === a.id ? -m.amt : 0) : m.acc === a.id ? m.amt : 0), 0)); a.ret = 0;
    }
    const k = Object.keys(stmt.M).sort().at(-1); if (k) { ui.mSel = k; ui.year = k.slice(0, 4); ui.seg = 'mes'; }
    stmt = null; done('Extracto guardado ✓');
  },
  bankSave: () => { const l = (id) => val(id).split(',').map(norm).filter((x) => x.length > 2); state.bank.own = l('bOwn'); state.bank.partner = l('bPar'); save(); toast('Nombres guardados ✓'); },
  bakRestore: async () => { if (!confirm('Se perderá lo apuntado desde la actualización. ¿Volver atrás?')) return; const b = await DB.get('backup'); if (!b.ok || !b.v) { toast('No hay copia anterior'); return; } const rev = state.rev; state = cleanState(b.v); state.rev = rev; ui.view = 'inicio'; save(); render(); toast('Restaurado'); },

  /* vencimientos */
  vencEdit: (el) => vencSheet(state.venc.find((x) => x.id === el.dataset.id)),
  vencSave: (el) => { const name = val('vName'), date = val('vDate'); if (!name || !isDate(date)) { toast('Pon qué caduca y la fecha'); return; } const v = state.venc.find((x) => x.id === el.dataset.id), o = { name: str(name), date, rep: +sel.rep }; if (v) Object.assign(v, o); else state.venc.push({ id: uid(), ...o }); done('Guardado ✓'); },
  vencDel: (el) => { if (!confirm('¿Eliminar este vencimiento?')) return; state.venc = state.venc.filter((x) => x.id !== el.dataset.id); done('Eliminado'); },
  vencDone: (el) => {
    const v = state.venc.find((x) => x.id === el.dataset.id); if (!v) return;
    if (!confirm(v.rep ? `¿Ya está renovado? Pasará a la siguiente fecha.` : '¿Ya está hecho? Se quitará de la lista.')) return;
    if (v.rep) v.date = dueDate(ymAdd(v.date.slice(0, 7), v.rep), parse(v.date).getDate()); else state.venc = state.venc.filter((x) => x !== v);
    save(); render(true); toast(v.rep ? `Siguiente: ${fullDate(v.date)}` : 'Hecho ✓');
  },

  /* UNIPRO */
  evMore: () => { ui.evAll = !ui.evAll; render(true); },
  evChk: (el) => { const e = state.uni.ev.find((x) => x.id === el.dataset.id); if (!e) return; e.done = !e.done; save(); if (sheetOpen()) { el.classList.toggle('on', e.done); el.closest('.li').classList.toggle('done', e.done); } render(true); },
  evEdit: (el) => evSheet(state.uni.ev.find((x) => x.id === el.dataset.id)),
  evSave: (el) => { const text = val('eText'), date = val('eDate'), end = val('eEnd'); if (!text || !isDate(date)) { toast('Escribe qué es y la fecha'); return; } const e = state.uni.ev.find((x) => x.id === el.dataset.id), o = { kind: sel.ek, text: str(text, 160), date, time: val('eTime'), end: isDate(end) && end > date ? end : '' }; if (e) Object.assign(e, o); else state.uni.ev.push({ id: uid(), done: false, ...o }); done('Guardado ✓'); },
  evDel: (el) => { if (!confirm('¿Eliminar esta fecha?')) return; state.uni.ev = state.uni.ev.filter((x) => x.id !== el.dataset.id); done('Eliminado'); },
  subjEdit: (el) => subjSheet(state.uni.subj.find((x) => x.id === el.dataset.id)),
  subjSave: (el) => {
    const s = state.uni.subj.find((x) => x.id === el.dataset.id), name = val('sName'); if (!name) { toast('Pon el nombre'); return; }
    const g = (id) => { if (!val(id)) return null; const n = parseAmount(val(id)); return n >= 0 && n <= 10 ? n : NaN; }, parts = (s ? s.parts : DEF_PARTS.map(([n, w]) => ({ n, w }))).map((p, i) => ({ ...p, v: g('sp' + i) })), ex = g('sEx'), fin = g('sFin');
    if ([ex, fin, ...parts.map((p) => p.v)].some((x) => Number.isNaN(x))) { toast('Las notas van de 0 a 10'); return; }
    const o = { name: str(name), info: str(val('sInfo'), 120), parts, ex, fin }; if (s) Object.assign(s, o); else state.uni.subj.push({ id: uid(), own: false, ...o }); done('Guardado ✓');
  },
  subjDel: (el) => { if (!confirm('¿Eliminar esta asignatura y sus notas?')) return; state.uni.subj = state.uni.subj.filter((x) => x.id !== el.dataset.id); done('Eliminada'); },

  /* trabajo */
  wseg: (el) => { ui.wseg = el.dataset.v; render(true); },
  wShift: (el) => { ui.wM = ymAdd(ui.wM, +el.dataset.v); render(true); },
  wFilter: (el) => { ui.wf = el.dataset.v; const x = $('.chips').scrollLeft; render(true); $('.chips').scrollLeft = x; },
  ptTog: (el) => { const k = el.dataset.v; if (sel.pts[k]) delete sel.pts[k]; else sel.pts[k] = 1; $('#ptsBox').innerHTML = ptsBox(); },
  ptAdd: (el) => { const k = el.dataset.v, n = clamp((sel.pts[k] || 0) + +el.dataset.n, 0, 99); if (n) sel.pts[k] = n; else delete sel.pts[k]; $('#ptsBox').innerHTML = ptsBox(); },
  dayPts: (el) => dayPtsSheet(el.dataset.d),
  dayPtsSave: (el) => {
    const d = el.dataset.d, id = 'p' + d, q = state.work.acts.find((a) => a.id === id), pts = { ...sel.pts };
    if (!Object.keys(pts).length) state.work.acts = state.work.acts.filter((a) => a !== q);
    else if (q) q.pts = pts; else state.work.acts.push({ id, num: '', date: d, asu: 'Puntos del día', ats: '', zone: '', hint: '', todo: '', done: false, pts });
    done(`Guardado · ${ymName(d.slice(0, 7)).toLowerCase()}: ${fmt(baremo(d.slice(0, 7)).total)} puntos`);
  },
  actNewOn: (el) => actSheet(null, el.dataset.d),
  actEdit: (el) => { const a = state.work.acts.find((x) => x.id === el.dataset.id); if (a && a.id === 'p' + a.date) dayPtsSheet(a.date); else actSheet(a); },
  actSave: (el) => {
    const num = val('aNum'), date = val('aDate'), o = { num: str(num, 30), date, asu: str(val('aAsu'), 80), ats: str(val('aAts'), 30), zone: str(val('aZone'), 60), hint: str(val('aHint'), 160), todo: str(val('aTodo'), 120), pts: { ...sel.pts } };
    if (!isDate(date)) { toast('Fecha no válida'); return; }
    if (!num && !o.asu && !Object.keys(o.pts).length) { toast('Pon al menos el número o qué fue'); return; }
    if ([o.asu, o.zone, o.hint, o.todo].some(hasPriv)) { toast('Parece un DNI, matrícula o teléfono: quítalo'); return; }
    const a = state.work.acts.find((x) => x.id === el.dataset.id);
    if (num && state.work.acts.some((x) => x !== a && norm(x.num) === norm(num)) && !confirm(`Ya tienes la carta ${num}. ¿Guardar otra igual?`)) return;
    o.done = !!o.todo && sel.ad === '1'; if (a) Object.assign(a, o); else state.work.acts.push({ id: uid(), ...o });
    ui.wM = date.slice(0, 7); done(`Guardado · ${ymName(ui.wM).toLowerCase()}: ${fmt(baremo(ui.wM).total)} puntos`);
  },
  actDel: (el) => { if (!confirm('¿Eliminar esta actuación?')) return; state.work.acts = state.work.acts.filter((x) => x.id !== el.dataset.id); done('Eliminada'); },
  wMonSave: () => {
    const g = (id) => { const n = val(id) ? parseAmount(val(id)) : 0; return n >= 0 && n < 100 ? n : NaN; }, o = { just: Math.round(g('wJust')), unj: Math.round(g('wUnj')), of: g('wOf'), pos: Math.round(g('wPos')) };
    if (Object.values(o).some(Number.isNaN)) { toast('Revisa los números'); return; }
    const m = {}; Object.keys(o).forEach((k) => { if (o[k]) m[k] = o[k]; }); if (sel.late === '1') m.late = true;
    if (Object.keys(m).length) state.work.mon[ui.wM] = m; else delete state.work.mon[ui.wM];
    state.work.cfg.rule = sel.rule; save(); render(true); toast('Guardado ✓');
  },
  cfgSave: () => { const p = val('cPol'), a = val('cArmy'), g = parseInt(val('cGap') || '0', 10); if ((p && !isDate(p)) || (a && !isDate(a)) || !(g >= 0 && g <= 600)) { toast('Revisa las fechas'); return; } Object.assign(state.work.cfg, { pol: p || null, army: a || null, gap: g }); save(); render(true); toast('Guardado ✓'); },

  /* ajustes */
  avatar: () => $('#fileAvatar').click(),
  avatarReset: () => { state.avatar = null; save(); render(true); },
  exportAll: () => exportJson({ app: 'GaByDaiLy', version: 2, exported: new Date().toISOString(), ...state }, `gabydaily-copia-${todayIso()}.json`),
  importAll: () => $('#fileImport').click(),
  wipe: () => { if (!confirm('¿Borrar todos los datos de este dispositivo? No se puede deshacer. Exporta antes una copia.')) return; const rev = state.rev; state = blankState(); state.rev = rev; save(); ui.view = 'inicio'; render(); }
};
const inputs = {
  movQ: (el) => { ui.q = el.value; $('#movList').innerHTML = movList(); },
  movName: (el) => { if (sel.manual || (sel.type && sel.type !== 'g')) return; const c = detectCat(el.value); setPick('cat', c || ''); const h = $('#catHint'); if (h) h.textContent = c ? 'Categoría detectada' : 'Elige la categoría'; },
  wMonth: (el) => { ui.wM = el.value; render(true); },
  workQ: (el) => { ui.wq = el.value; $('#actList').innerHTML = actList(); },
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
  if (todayIso() !== lastDay) { lastDay = todayIso(); if (rollInfo()) save(); if (!sheetOpen()) render(true); }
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
  else if (isObj(r.v)) { state = cleanState(r.v); if (rollInfo()) save(); }
  if (DB.ok) DB.get('backup').then((b) => { ui.hasBak = !!(b.ok && b.v); });
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* opcional */ }
  $('#fileImport').addEventListener('change', (e) => { const f = e.target.files[0]; if (f) f.text().then(importData); e.target.value = ''; });
  $('#fileStmt').addEventListener('change', (e) => { const f = e.target.files[0]; if (f) importStatement(f); e.target.value = ''; });
  $('#fileAvatar').addEventListener('change', (e) => { const f = e.target.files[0]; if (f) resizeImage(f, 320, (d) => { state.avatar = d; save(); render(true); }); e.target.value = ''; });
  render();
  if (pay) startPays([pay]);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot();
