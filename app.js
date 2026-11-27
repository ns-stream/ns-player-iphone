const $ = id => document.getElementById(id);
const video = $('video');
const MAX = 3000, FAV = '__fav', CONT = '__cont', RECENT = '__recent';
const WA_NUM = '5575981440490';
const WA_TXT = {
  new: 'Olá! Baixei o NS Player e quero conhecer os planos da NS Stream e fazer o teste grátis.',
  help: 'Olá! Preciso de ajuda com o NS Player.',
  renew: 'Olá! Quero renovar minha assinatura NS Stream.'
};
const waLink = k => `https://wa.me/${WA_NUM}?text=${encodeURIComponent(WA_TXT[k])}`;
let booting = false, items = [], view = 'home', tab = 'live', chip = '', openSeries = null, hls = null, ts = null, current = null, unlocked = false, cred = null, account = null, epgTimer = null;

// ---------- ícones ----------
const ICONS = {
  home:'<path d="M3 11l9-8 9 8M5 10v10h14V10"/>', tv:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 3l4 4 4-4"/>',
  film:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4"/>',
  series:'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M17 2l-5 5-5-5"/><path d="M10 11l5 3-5 3z"/>',
  star:'<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
};
const WA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.2z"/></svg>';
const SUN = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const MOON = '<svg viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
document.querySelectorAll('[data-icon]').forEach(s => s.innerHTML = ICONS[s.dataset.icon] || '');
document.querySelectorAll('[data-icon-wa]').forEach(s => s.outerHTML = WA_SVG);
document.querySelectorAll('[data-slot="switch"]').forEach(s => s.outerHTML =
  `<button class="switch" role="switch" aria-checked="true" aria-label="Tema"><span class="knob"></span><span class="s sun">${SUN}</span><span class="s moon">${MOON}</span></button>`);
document.querySelectorAll('[data-slot="wa"]').forEach(s => s.outerHTML = `<a class="wa" data-wa="help" target="_blank">${WA_SVG}<span>WhatsApp</span></a>`);
document.querySelectorAll('[data-wa]').forEach(a => a.href = waLink(a.dataset.wa));

// ---------- armazenamento ----------
const pref = (k, d) => { try { const v = localStorage.getItem('ns_' + k); return v === null ? d : v; } catch (e) { return d; } };
const setPref = (k, v) => { try { localStorage.setItem('ns_' + k, v); } catch (e) {} };
const jget = (k, d) => { try { return JSON.parse(pref(k, '')) || d; } catch (e) { return d; } };
const jset = (k, v) => setPref(k, JSON.stringify(v));
let favs = new Set(jget('favs', []));
// canais assistidos recentemente: guarda endereço + nome; some sozinho se o canal sair da lista (ex.: guia de jogos)
let recent = jget('recent', []);
const recentKey = c => c.url + '\u0000' + c.name;
function addRecent(c) {
  recent = [{ url: c.url, name: c.name, at: Date.now() }].concat(recent.filter(r => r.url !== c.url)).slice(0, 20);
  jset('recent', recent);
}
function pruneRecent() {
  const live = new Set(items.filter(c => c.type === 'live').map(recentKey));
  const before = recent.length;
  recent = recent.filter(r => live.has(r.url + '\u0000' + r.name));
  if (recent.length !== before) jset('recent', recent);
}
function recentItems() {
  const byKey = new Map(items.filter(c => c.type === 'live').map(c => [recentKey(c), c]));
  return recent.map(r => byKey.get(r.url + '\u0000' + r.name)).filter(c => c && visible(c));
}
let prog = jget('prog', {});

function msg(id, text, cls) { $(id).textContent = text; $(id).className = 'msg' + (cls ? ' ' + cls : ''); }
function status(text, cls) { $('status').textContent = text || ''; $('status').className = cls || ''; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }
const plain = s => String(s || '').trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const rank = s => { const ch = plain(s)[0] || ''; return /[a-z]/i.test(ch) ? 0 : /[0-9]/.test(ch) ? 1 : 2; };
const byName = (a, b) => rank(a) - rank(b) || plain(a).localeCompare(plain(b), 'pt-BR', { numeric:true, sensitivity:'base' });
const sortedCache = new Map();   // listas já ordenadas por aba (calculadas uma vez)
const fmtTime = s => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
const hhmm = t => new Date(t).toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' });
const num = n => n.toLocaleString('pt-BR');
// dias até o vencimento contando pelo calendário (vence hoje = 0, amanhã = 1)
const daysUntil = d => { const a = new Date(d), b = new Date(); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); return Math.round((a - b) / 86400000); };
const plural = (n, um, varios) => `${num(n)} ${n === 1 ? um : varios}`;
const GRADS = ['#7b2ff7,#f107a3','#ff512f,#dd2476','#1fa2ff,#12d8fa','#f7971e,#ffd200','#11998e,#38ef7d','#c33764,#1d2671','#e53935,#e35d5b','#0f2027,#2c5364','#8e2de2,#4a00e0','#fc4a1a,#f7b733','#3a1c71,#d76d77','#134e5e,#71b280'];
const COLORS = ['#c0392b','#d35400','#27ae60','#2980b9','#8e44ad','#f39c12','#16a085','#e84393','#2c3e50','#7f8c8d'];
const hash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };

// ---------- tema ----------
const sysDark = window.matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const t = pref('theme', 'dark'), light = t === 'light' || (t === 'auto' && !sysDark.matches);
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  document.querySelectorAll('.switch').forEach(b => { b.setAttribute('aria-checked', light ? 'false' : 'true'); b.title = light ? 'Tema claro (clique para o escuro)' : 'Tema escuro (clique para o claro)'; });
  $('optTheme').value = t;
}
sysDark.addEventListener('change', applyTheme);
document.querySelectorAll('.switch').forEach(b => b.onclick = () => { setPref('theme', document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'); applyTheme(); });

// ---------- conteúdo adulto ----------
const ADULT = /adult|adulto|xxx|\+ ?18|18 ?\+|porn|er[oó]tic|sexy/i;
const isAdult = c => ADULT.test(c.group || '');
const visible = c => unlocked || !isAdult(c);
async function sha(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ns-player:' + s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
function renderPin() {
  const has = !!pref('pin', ''), row = $('pinRow');
  if (!has) {
    $('pinText').textContent = 'As categorias adultas ficam escondidas. Crie um PIN para poder liberá-las quando quiser.';
    row.innerHTML = '<input id="pinNew" type="password" inputmode="numeric" maxlength="8" placeholder="Novo PIN (4 a 8 números)"><button class="pri" id="pinSave">Criar PIN</button>';
  } else if (!unlocked) {
    $('pinText').textContent = 'Conteúdo adulto bloqueado.';
    row.innerHTML = '<input id="pinIn" type="password" inputmode="numeric" maxlength="8" placeholder="Digite o PIN"><button class="pri" id="pinOpen">Desbloquear</button>';
  } else {
    $('pinText').textContent = 'Conteúdo adulto liberado até você fechar o app.';
    row.innerHTML = '<button class="sec" id="pinLock">Bloquear agora</button><input id="pinNew" type="password" inputmode="numeric" maxlength="8" placeholder="Novo PIN"><button class="sec" id="pinSave">Trocar PIN</button>';
  }
  const save = $('pinSave'), open = $('pinOpen'), lock = $('pinLock');
  if (save) save.onclick = async () => {
    const v = $('pinNew').value.trim();
    if (!/^\d{4,8}$/.test(v)) return msg('pinMsg', 'O PIN precisa ter de 4 a 8 números.', 'err');
    setPref('pin', await sha(v)); msg('pinMsg', 'PIN salvo.', 'ok'); renderPin();
  };
  if (open) {
    const go = async () => {
      if (await sha($('pinIn').value.trim()) === pref('pin', '')) { unlocked = true; msg('pinMsg', ''); renderPin(); refreshAll(); }
      else msg('pinMsg', 'PIN incorreto.', 'err');
    };
    open.onclick = go; $('pinIn').onkeydown = e => { if (e.key === 'Enter') go(); };
  }
  if (lock) lock.onclick = () => { unlocked = false; if (current && isAdult(current)) stopAll(); renderPin(); refreshAll(); msg('pinMsg', 'Bloqueado.', 'ok'); };
}

// ---------- favoritos / progresso ----------
const favKey = c => c.type === 'series' ? 'S:' + c.series : c.url;
function toggleFav(c) { const k = favKey(c); favs.has(k) ? favs.delete(k) : favs.add(k); jset('favs', [...favs]); }
function saveProgress() {
  if (!current || current.type === 'live' || !isFinite(video.duration) || !video.duration) return;
  const t = video.currentTime, d = video.duration, c = current;
  if (t / d > 0.95) delete prog[c.url];
  else if (t > 15) prog[c.url] = { t, d, at: Date.now(), type: c.type, series: c.series || '', name: c.name, season: c.season || 0, episode: c.episode || 0, logo: c.logo || '', group: c.group || '' };
  const keys = Object.keys(prog);
  if (keys.length > 300) keys.sort((a, b) => prog[a].at - prog[b].at).slice(0, keys.length - 300).forEach(k => delete prog[k]);
  jset('prog', prog);
}

// ---------- login guardado com criptografia do Windows ----------
async function saveCred(server, user, pass) {
  let enc = null;
  if (window.nsDevice && window.nsDevice.encrypt) { try { enc = await window.nsDevice.encrypt(pass); } catch (e) {} }
  jset('xt', enc ? { server, user, passEnc: enc } : { server, user, pass });
}
async function loadCred() {
  const xt = jget('xt', null); if (!xt) return null;
  if (xt.passEnc) {
    const pass = window.nsDevice && window.nsDevice.decrypt ? await window.nsDevice.decrypt(xt.passEnc).catch(() => null) : null;
    return pass ? { server: xt.server, user: xt.user, pass } : { server: xt.server, user: xt.user, pass: '' };
  }
  if (xt.pass && window.nsDevice && window.nsDevice.encrypt) await saveCred(xt.server, xt.user, xt.pass);   // migra senha antiga (sem criptografia)
  return xt;
}
// a lista guardada não leva usuário/senha dentro dos endereços
const credPath = c => `/${encodeURIComponent(c.user)}/${encodeURIComponent(c.pass)}/`;
const hideCred = (list, c) => list.map(x => ({ ...x, url: x.url.split(credPath(c)).join('/{U}/{P}/') }));
const showCred = (list, c) => list.map(x => ({ ...x, url: x.url.split('/{U}/{P}/').join(credPath(c)) }));

// ---------- lista guardada no computador (abre na hora) ----------
const idb = (() => {
  let dbp;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('ns-player', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const tx = (mode, fn) => open().then(db => new Promise((res, rej) => {
    const t = db.transaction('kv', mode), st = t.objectStore('kv'), q = fn(st);
    t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error);
  }));
  return { get: k => tx('readonly', st => st.get(k)).catch(() => null), set: (k, v) => tx('readwrite', st => st.put(v, k)).catch(() => {}), del: k => tx('readwrite', st => st.delete(k)).catch(() => {}) };
})();
const strip = list => list.map(c => { const o = { ...c }; delete o._r; delete o._k; delete o._s; delete o.num; delete o.loaded; delete o._triedHls; delete o._alt; return o; });
const sig = list => list.length + ':' + list.reduce((h, c) => (h * 31 + hash(c.url + c.name + c.group)) | 0, 7);

// ---------- carregar lista ----------
function stats() {
  const v = items.filter(visible), n = t => v.filter(c => c.type === t).length;
  return { live: n('live'), movie: n('movie'), series: new Set(v.filter(c => c.type === 'series').map(c => c.series)).size };
}
// busca: ignora acentos, maiúsculas, hífens e pontuação; acha as palavras em qualquer ordem
const normS = s => plain(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const skey = c => c._s || (c._s = ' ' + normS(c.type === 'series' ? c.series : c.name) + ' ');
let qWords = [], qJoin = '';
const hit = c => qWords.every(w => skey(c).includes(w)) || (qJoin.length > 2 && skey(c).replace(/ /g, '').includes(qJoin));   // "sportv2" acha "SporTV 2"
function prep(c) { const t = c.type === 'series' ? c.series : c.name; c._r = rank(t); c._k = plain(t).toLowerCase(); c._s = ''; return c; }
const coll = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });
const byItem = (a, b) => a._r - b._r || coll.compare(a._k, b._k);
function setItems(list, label) {
  items = list; items.forEach(prep);
  let k = 0; items.forEach(c => { if (c.type === 'live') c.num = ++k; });
  pruneRecent();
  const s = stats();
  msg('cfgStatus', `Lista atual (${label}): ${num(s.live)} canais, ${num(s.movie)} filmes e ${num(s.series)} séries.`, 'ok');
  refreshAll();
}
function loadText(text, label) {
  const list = parseAll(text);
  if (!list.length) { msg('cfgStatus', 'Nenhum item encontrado nessa lista.', 'err'); return false; }
  cred = null; setPref('last_list', text); setItems(list, label); return true;
}
async function loadUrl(url) {
  msg('cfgStatus', 'Baixando lista...');
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const txt = await r.text();
    if (txt === pref('last_list', '') && items.length) return true;   // nada mudou: não redesenha
    if (!loadText(txt, 'link')) return false;
    const c = XT.fromM3UUrl(url);
    if (c) XT.accountInfo(c).then(showAccount).catch(() => {});
    return true;
  } catch (e) { msg('cfgStatus', 'Não foi possível baixar a lista (' + e.message + '). Confira o link.', 'err'); return false; }
}
const isAlias = s => /^[a-z0-9_-]+$/i.test(s.trim()) && !/^\d+$/.test(s.trim());
async function resolveServer(s) {
  s = s.trim();
  if (!isAlias(s)) return XT.normServer(s);
  let table = { ...(window.NS_SERVIDORES || {}) };
  if (window.NS_SERVIDORES_URL) {
    try {
      const r = await fetch(window.NS_SERVIDORES_URL + (window.NS_SERVIDORES_URL.includes('?') ? '&' : '?') + 't=' + Date.now());
      if (r.ok) { const online = await r.json(); table = { ...table, ...online }; jset('alias_cache', online); }
    } catch (e) { table = { ...table, ...jget('alias_cache', {}) }; }
  }
  const found = Object.keys(table).find(k => k.toLowerCase() === s.toLowerCase());
  if (!found || /COLOQUE-O-DNS/.test(table[found])) throw new Error('Servidor "' + s + '" não encontrado');
  return XT.normServer(table[found]);
}
async function loginXtream(c, quiet, background) {
  if (!quiet) msg('xtMsg', 'Entrando...');
  try {
    const typed = c.server;
    const r = await XT.loadAll({ ...c, server: await resolveServer(typed) });
    cred = r.cred;
    await saveCred(typed, c.user, c.pass); setPref('source', 'xtream');
    const fresh = r.items.filter(x => !(x.type === 'series' && !x.ph));
    const changed = !background || sig(fresh) !== sig(items.filter(x => !(x.type === 'series' && !x.ph)));
    if (changed) {
      if (background) { const keep = items.filter(x => x.type === 'series' && !x.ph); r.items.forEach(x => { if (x.ph && keep.some(e => e.series === x.series)) x.loaded = true; }); r.items.push(...keep); }
      setItems(r.items, 'login ' + c.user);
    }
    idb.set('catalog', { key: typed + '|' + c.user, items: hideCred(strip(r.items.filter(x => !(x.type === 'series' && !x.ph))), r.cred), info: r.info, cred: { server: r.cred.server, user: r.cred.user }, at: Date.now() });
    showAccount(r.info);
    msg('xtMsg', 'Conectado como ' + c.user + '.', 'ok');
    return true;
  } catch (e) {
    console.error('login', e);
    msg('xtMsg', /incorretos|não encontrado/.test(e.message) ? e.message + '.' : 'Não foi possível conectar ao servidor (' + e.message + ').', 'err');
    return false;
  }
}
function showAccount(info) {
  account = info; renderDevbar();
  $('accCard').style.display = '';
  const exp = info.exp_date && +info.exp_date ? new Date(+info.exp_date * 1000) : null;
  const days = exp ? daysUntil(exp) : null;
  const st = info.status === 'Active' && String(info.is_trial) === '1' ? 'Teste grátis' : { Active: 'Ativa', Expired: 'Vencida', Banned: 'Bloqueada', Disabled: 'Desativada' }[info.status] || info.status || '—';
  const late = info.status && info.status !== 'Active', soon = days !== null && days <= 5;
  $('acc').innerHTML =
    `<div><small>Situação</small><b class="${late ? 'late' : 'okc'}">${esc(st)}</b></div>` +
    `<div><small>Vence em</small><b class="${soon ? 'late' : ''}">${exp ? exp.toLocaleDateString('pt-BR') : 'Sem vencimento'}</b></div>` +
    `<div><small>Dias restantes</small><b class="${soon ? 'late' : ''}">${days === null ? '—' : Math.max(days, 0)}</b></div>` +
    `<div><small>Telas</small><b>${esc(info.active_cons == null ? 0 : info.active_cons)} de ${esc(info.max_connections == null ? '—' : info.max_connections)}</b></div>`;
  const w = $('warn'), link = `<a href="${waLink('renew')}" target="_blank">Renovar pelo WhatsApp</a>` + '<button class="wx" title="Fechar aviso" aria-label="Fechar aviso">✕</button>';
  if (pref('warn_off', '') === new Date().toDateString()) { w.style.display = 'none'; return; }
  if (late) { w.innerHTML = `${st === 'Teste grátis' ? 'Seu teste grátis' : 'Sua assinatura'} está ${esc(st.toLowerCase())}. ${link}`; w.style.display = 'block'; }
  else if (soon) { w.innerHTML = `${String(info.is_trial) === '1' ? 'Seu teste grátis' : 'Sua assinatura'} vence ${days <= 0 ? 'hoje' : days === 1 ? 'amanhã' : 'em ' + days + ' dias'} (${exp.toLocaleDateString('pt-BR')}). ${link}`; w.style.display = 'block'; }
  else w.style.display = 'none';
  const x = w.querySelector('.wx'); if (x) x.onclick = () => { setPref('warn_off', new Date().toDateString()); w.style.display = 'none'; };
}

// ---------- navegação ----------
function go(v) {
  if (v !== 'cat' && view === 'cat') stopAll();
  view = v;
  document.querySelector('.app').dataset.view = v;
  if (v === 'home') renderHome();
}
function openTab(t, keepChip) {
  theater = false; syncTheater();
  tab = t; openSeries = null;
  if (!keepChip) chip = '';
  chipBeforeSearch = null;
  $('search').value = '';
  go('cat');
  document.querySelectorAll('.nav[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  $('lTitle').textContent = { live:'Canais ao vivo', movie:'Filmes', series:'Séries', fav:'Favoritos', all:'Buscar' }[t];
  $('search').placeholder = { live:'Buscar canal ou número...', movie:'Buscar filme...', series:'Buscar série...', fav:'Buscar nos favoritos...', all:'Digite o nome de um canal, filme ou série...' }[t];
  $('idleText').textContent = t === 'live' ? 'Escolha um canal na lista' : t === 'movie' ? 'Escolha um filme na lista' : t === 'series' ? 'Escolha uma série na lista' : 'Escolha um item na lista';
  $('list').classList.toggle('poster', t === 'movie' || t === 'series');
  fillChips(); renderList();
  if (t === 'all') setTimeout(() => $('search').focus(), 50);
}
function refreshAll() { if (view === 'home') renderHome(); else if (view === 'cat') { fillChips(); renderList(); } }

// ---------- barra de informações do aparelho ----------
// MAC e chave ficam salvos: não mudam se o cliente trocar de Wi-Fi para cabo, usar VPN etc.
let device = { mac: pref('dev_mac', ''), key: pref('dev_key', ''), version: '2.2.1', computer: '' };
const MAC_RE = /^[0-9A-F]{2}(:[0-9A-F]{2}){5}$/;
const randomMac = () => '00:1A:79:' + [...crypto.getRandomValues(new Uint8Array(3))].map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(':');
const randomKey = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
const keyFmt = k => k ? k.slice(0, 3) + ' ' + k.slice(3) : '—';
function saveDevice() { setPref('dev_mac', device.mac); setPref('dev_key', device.key); renderDevbar(); renderPainel(); }
(async () => {
  await null;   // espera o resto do arquivo carregar
  let d = {};
  if (window.nsDevice) d = await window.nsDevice.info().catch(() => ({}));
  device.computer = d.computer || ''; device.version = d.version || device.version;
  if (!MAC_RE.test(device.mac)) device.mac = MAC_RE.test(d.mac || '') ? d.mac : randomMac();
  if (!/^\d{6}$/.test(device.key)) device.key = randomKey();
  saveDevice();
  setTimeout(checkPainel, 8000);
  setInterval(checkPainel, 60000);
})();

// ---------- painel NS (configuração remota) ----------
const painelOn = () => !!(window.NS_SUPABASE_URL && window.NS_SUPABASE_KEY);
let painelOk = false, painelBusy = false, registered = false, painelNote = '';
async function rpc(fn, args) {
  const k = window.NS_SUPABASE_KEY;
  const r = await fetch(window.NS_SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, {
    method: 'POST', headers: { apikey: k, 'Content-Type': 'application/json' }, body: JSON.stringify(args)
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
async function registrar() {
  for (let i = 0; i < 3; i++) {
    const r = await rpc('ns_registrar', { p_mac: device.mac, p_chave: device.key, p_computador: device.computer, p_versao: device.version });
    if (r === 'ok') return (registered = true);
    if (r !== 'conflito') return false;
    // esse MAC já foi registrado com outra chave (ex.: app reinstalado): usa um MAC novo
    device.mac = randomMac(); device.key = randomKey(); setPref('remote_v', '0'); setPref('atual_inf', ''); saveDevice();
  }
  return false;
}
function clearAccount() {
  account = null; renderDevbar();
  $('accCard').style.display = 'none'; $('warn').style.display = 'none';
}
async function aplicarPainel(c) {
  const d = c.dados || {};
  if (c.tipo === 'servidor') {
    $('xtServer').value = d.server; $('xtUser').value = d.user; $('xtPass').value = d.pass;
    return loginXtream({ server: d.server, user: d.user, pass: d.pass }, true);
  }
  if (c.tipo === 'link') {
    $('url').value = d.url; setPref('last_url', d.url); setPref('source', 'url'); clearAccount();
    return loadUrl(d.url);
  }
  if (c.tipo === 'arquivo') {
    const t = await rpc('ns_buscar_lista', { p_mac: device.mac, p_chave: device.key });
    if (!t) return false;
    clearAccount(); setPref('last_url', ''); $('url').value = '';
    const ok = loadText(t, 'painel NS'); if (ok) setPref('source', 'file');
    return ok;
  }
  return false;
}
async function checkPainel() {
  if (!painelOn() || painelBusy || !device.key) return;
  painelBusy = true;
  try {
    if (!registered && !(await registrar())) return;
    const c = await rpc('ns_buscar_config', { p_mac: device.mac, p_chave: device.key });
    if (!c) return;
    if (c.erro) { if (c.erro === 'nao_existe' || c.erro === 'chave_errada') registered = false; return; }
    if (!painelOk) { painelOk = true; renderPainel(); }
    informarAtual().catch(() => {});
    if (!c.versao || c.versao <= +pref('remote_v', '0')) return;
    if (await aplicarPainel(c)) {
      setPref('remote_v', String(c.versao));
      rpc('ns_confirmar', { p_mac: device.mac, p_chave: device.key, p_versao: c.versao }).catch(() => {});
      informarAtual().catch(() => {});
      painelNote = 'Lista atualizada pelo painel da NS Stream em ' + new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) + '.';
      renderPainel();
      if (view === 'home') renderHome();
    }
  } catch (e) {
    if (painelOk) { painelOk = false; renderPainel(); }
  } finally { painelBusy = false; }
}
// conta ao painel qual lista está ativa (só quando muda)
async function listaAtual() {
  const src = pref('source', '');
  if (src === 'xtream') { const x = await loadCred(); return x && x.user ? { tipo: 'servidor', server: x.server, user: x.user, pass: x.pass } : null; }
  if (src === 'url' && pref('last_url', '')) return { tipo: 'link', url: pref('last_url', '') };
  if (src === 'file' && items.length) return { tipo: 'arquivo' };
  return null;
}
async function informarAtual() {
  const a = await listaAtual(), j = JSON.stringify(a);
  if (j === pref('atual_inf', '') || booting) return;
  await rpc('ns_informar_atual', { p_mac: device.mac, p_chave: device.key, p_atual: a });
  setPref('atual_inf', j);
}
// botão Atualizar: busca mudanças do painel na hora e baixa a lista de novo
let refreshing = false;
async function atualizarTudo() {
  if (refreshing) return; refreshing = true;
  const b = $('btnRefresh'), t = b.querySelector('span');
  b.classList.remove('done'); b.classList.add('busy'); t.textContent = 'Atualizando...';
  try {
    for (let i = 0; i < 40 && painelBusy; i++) await new Promise(r => setTimeout(r, 250));
    const antes = pref('remote_v', '0');
    await checkPainel();
    if (pref('remote_v', '0') === antes) {   // o painel não mandou nada novo: recarrega a lista atual
      const src = pref('source', '');
      if (src === 'xtream') { const x = await loadCred(); if (x && x.pass) await loginXtream(x, true, true); }
      else if (src === 'url' && pref('last_url', '')) await loadUrl(pref('last_url', ''));
    }
    epgCache.clear();
    b.classList.add('done'); t.textContent = 'Atualizado';
  } catch (e) { t.textContent = 'Sem conexão'; }
  b.classList.remove('busy'); refreshing = false;
  setTimeout(() => { if (!refreshing) { b.classList.remove('done'); t.textContent = 'Atualizar'; } }, 2500);
}
$('btnRefresh').onclick = atualizarTudo;
function renderPainel() {
  $('pMac').textContent = device.mac || '—';
  $('pKey').textContent = keyFmt(device.key);
  $('pWa').href = `https://wa.me/${WA_NUM}?text=` + encodeURIComponent(`Olá! Quero configurar meu NS Player pelo painel.\nMAC: ${device.mac}\nChave: ${keyFmt(device.key)}`);
  $('pNova').style.display = painelOn() ? '' : 'none';
  if (!painelOn()) msg('pMsg', 'O painel ainda não está ativo nesta versão.');
  else if (painelNote) msg('pMsg', painelNote, 'ok');
  else if (painelOk) msg('pMsg', 'Conectado ao painel da NS Stream.', 'ok');
  else msg('pMsg', 'Conectando ao painel...');
}
$('pCopy').onclick = () => {
  navigator.clipboard.writeText(`MAC: ${device.mac}\nChave: ${keyFmt(device.key)}`).then(() => { $('pCopy').textContent = 'Copiado!'; setTimeout(() => $('pCopy').textContent = 'Copiar', 1500); }).catch(() => {});
};
$('pNova').onclick = async () => {
  if (!confirm('Gerar uma chave nova? A chave antiga deixa de funcionar no painel.')) return;
  $('pNova').disabled = true;
  try {
    if (!registered && !(await registrar())) throw new Error('sem registro');
    const nova = randomKey();
    const r = await rpc('ns_trocar_chave', { p_mac: device.mac, p_chave_antiga: device.key, p_chave_nova: nova });
    if (r !== 'ok') throw new Error(r);
    device.key = nova; painelNote = ''; setPref('atual_inf', ''); saveDevice();
    msg('pMsg', 'Chave nova gerada. Mande a chave nova para a NS Stream se precisar mudar a lista.', 'ok');
  } catch (e) { msg('pMsg', 'Não foi possível gerar a chave agora. Confira a internet e tente de novo.', 'err'); }
  $('pNova').disabled = false;
};
function playlistUser() {
  if (cred) return cred.user;
  const xt = jget('xt', null); if (pref('source', '') === 'xtream' && xt) return xt.user;
  const c = XT.fromM3UUrl(pref('last_url', '')); if (c) return c.user;
  return items.length ? 'Lista M3U' : '';
}
function renderDevbar() {
  const set = (id, t, cls) => { const el = $(id); el.textContent = t; el.className = cls || ''; };
  set('dPlaylist', playlistUser() || 'Nenhuma');
  set('dVer', device.version || '—');
  set('dMac', device.mac || 'Indisponível');
  set('dKey', keyFmt(device.key));
  $('dCopy').style.display = device.mac ? '' : 'none';
  if (account) {
    const a = account, exp = a.exp_date && +a.exp_date ? new Date(+a.exp_date * 1000) : null;
    const days = exp ? daysUntil(exp) : null;
    if (a.status === 'Active') String(a.is_trial) === '1' ? set('dStatus', 'Teste grátis', 'trial') : set('dStatus', 'Ativo', 'ok');
    else set('dStatus', { Expired: 'Vencido', Banned: 'Bloqueado', Disabled: 'Desativado' }[a.status] || a.status || '—', 'bad');
    set('dExp', exp ? exp.toLocaleDateString('pt-BR') + (days !== null && days >= 0 ? (days === 0 ? ' (hoje)' : ` (${days} ${days === 1 ? 'dia' : 'dias'})`) : '') : 'Sem vencimento', days !== null && days <= 5 ? 'bad' : '');
    set('dScreens', `${a.active_cons == null ? 0 : a.active_cons} em uso de ${a.max_connections == null ? '—' : a.max_connections}`);
  } else {
    set('dStatus', booting ? 'Conectando...' : items.length ? 'Lista carregada' : 'Sem login', booting ? '' : items.length ? 'ok' : 'bad');
    set('dExp', '—'); set('dScreens', '—');
  }
}
$('dCopy').onclick = () => {
  navigator.clipboard.writeText(device.mac).then(() => { $('dCopy').title = 'Copiado!'; $('dMac').textContent = 'Copiado!'; setTimeout(renderDevbar, 1200); }).catch(() => {});
};

// ---------- avisos da NS (arquivo online) e atualização ----------
let avisos = [], update = null;
const AV_ICON = { promo: '🏷️', aviso: '⚠️', jogo: '⚽' };
async function loadAvisos() {
  const url = window.NS_AVISOS_URL; if (!url) return;
  try {
    const r = await fetch(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now());
    if (!r.ok) return;
    const data = await r.json();
    avisos = Array.isArray(data) ? data : (data.avisos || []);
    jset('avisos_cache', avisos);
  } catch (e) { avisos = jget('avisos_cache', []); }
  renderAvisos();
}
function avisoAtivo(a) {
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const d = s => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/) || String(s || '').match(/^(\d{2})\/(\d{2})\/(\d{4})/); if (!m) return null; return m[1].length === 4 ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(+m[3], +m[2] - 1, +m[1]); };
  const de = d(a.desde || a.de), ate = d(a.ate || a.até);
  return a && a.texto && (!de || de <= hoje) && (!ate || ate >= hoje);
}
function renderAvisos() {
  const box = $('avisos'); if (!box) return; box.innerHTML = '';
  const fechados = new Set(jget('avisos_fechados', []));
  if (update) {
    const d = document.createElement('div'); d.className = 'aviso av-update';
    d.innerHTML = update.type === 'ready'
      ? `<span class="ai">⬆️</span><div class="at"><b>Nova versão ${esc(update.version)} pronta</b><span>Reinicie o NS Player para atualizar. Leva poucos segundos.</span></div><button class="ab" id="btnUpd">Atualizar agora</button>`
      : `<span class="ai">⬇️</span><div class="at"><b>Baixando a versão ${esc(update.version || 'nova')}...</b><span>Você pode continuar assistindo enquanto isso.</span><div class="bar"><i style="width:${update.percent || 0}%"></i></div></div>`;
    box.appendChild(d);
    const b = $('btnUpd'); if (b) b.onclick = () => window.nsDevice.installUpdate();
  }
  avisos.filter(avisoAtivo).forEach((a, i) => {
    const id = a.id || (a.texto + '|' + (a.ate || ''));
    if (fechados.has(id)) return;
    const tipo = ['promo', 'jogo'].includes(a.tipo) ? 'av-' + a.tipo : 'av-aviso';
    const d = document.createElement('div'); d.className = 'aviso ' + tipo;
    const link = a.link === 'whatsapp' || a.link === 'wa' ? waLink('new') : /^https:\/\//i.test(a.link || '') ? a.link : '';
    d.innerHTML = `<span class="ai">${AV_ICON[a.tipo] || AV_ICON.aviso}</span><div class="at"><b>${esc(a.texto)}</b>${a.detalhe ? `<span>${esc(a.detalhe)}</span>` : ''}</div>` +
      (link ? `<a class="ab" href="${esc(link)}" target="_blank">${esc(a.botao || (a.link === 'whatsapp' ? 'Falar no WhatsApp' : 'Saiba mais'))}</a>` : '') +
      `<button class="ax" title="Fechar aviso">✕</button>`;
    d.querySelector('.ax').onclick = () => { fechados.add(id); jset('avisos_fechados', [...fechados].slice(-100)); renderAvisos(); };
    box.appendChild(d);
  });
}
if (window.nsDevice && window.nsDevice.onUpdate) window.nsDevice.onUpdate(u => { update = { ...(update || {}), ...u }; renderAvisos(); });
loadAvisos(); setInterval(loadAvisos, 30 * 60 * 1000);

// ---------- INÍCIO ----------
function renderHome() {
  const h = new Date().getHours();
  $('greet').textContent = h < 12 ? 'Bom dia!' : h < 18 ? 'Boa tarde!' : 'Boa noite!';
  const s = stats();
  $('tLive').textContent = items.length ? plural(s.live, 'canal', 'canais') : 'Canais de TV';
  $('tMovie').textContent = items.length ? plural(s.movie, 'título', 'títulos') : 'Lançamentos e clássicos';
  $('tSeries').textContent = items.length ? plural(s.series, 'série', 'séries') : 'Temporadas completas';
  $('tFav').textContent = plural(favs.size, 'item', 'itens');
  $('promoHome').style.display = items.length || booting ? 'none' : 'flex';
  $('promo').style.display = items.length || booting ? 'none' : '';
  if (booting) { $('tLive').textContent = $('tMovie').textContent = $('tSeries').textContent = 'Conectando...'; }
  renderDevbar();
  $('promo').style.display = items.length ? 'none' : '';
  const cont = Object.entries(prog).sort((a, b) => b[1].at - a[1].at).slice(0, 10);
  $('contWrap').style.display = cont.length && items.length ? '' : 'none';
  const row = $('contRow'); row.innerHTML = '';
  cont.forEach(([url, p]) => {
    const d = document.createElement('div');
    d.className = 'cover';
    d.style.cssText = `width:200px;height:112px;background-image:${p.logo ? `url("${encodeURI(p.logo)}"),` : ''}linear-gradient(160deg,${GRADS[hash(p.series || p.name) % GRADS.length]})`;
    const tag = p.type === 'series' ? (p.season ? `T${p.season} E${p.episode}` : 'Série') : 'Filme';
    d.innerHTML = `<small>${tag}</small><span>${esc(p.type === 'series' ? p.series : p.name)}</span><div class="pg"><i style="width:${Math.min(100, Math.round(p.t / p.d * 100))}%"></i></div>`;
    d.title = 'Parou em ' + fmtTime(p.t);
    d.onclick = () => resume(url, p);
    row.appendChild(d);
  });
}
function resume(url, p) {
  const it = items.find(c => c.url === url) || { type: p.type, url, name: p.name, series: p.series, season: p.season, episode: p.episode, logo: p.logo, group: p.group };
  openTab(p.type);
  if (p.type === 'series' && p.series) openSeriesView(p.series);
  play(it);
}

// ---------- CATEGORIAS ----------
// Nome curto da categoria: tira o prefixo repetido ("Filmes | Ação" -> "Ação") quando a maioria das categorias começa igual
const SEP = /\s*[|•›»]\s*|\s+[-–:]\s+/;
function shortNames(groups) {
  const count = new Map();
  groups.forEach(g => { const p = String(g).split(SEP); if (p.length > 1) count.set(p[0].toLowerCase(), (count.get(p[0].toLowerCase()) || 0) + 1); });
  // só tira prefixos que repetem o nome da aba (Filmes, Séries, Canais...), nunca nomes como "Coletâneas"
  const TAB_WORDS = /^(filmes?|movies?|vod|s[ée]ries?|canais|canal|channels?|tv|ao vivo|live|novelas?|desenhos?|animes?)$/i;
  const common = [...count.entries()].filter(([k, n]) => TAB_WORDS.test(k.trim()) && n >= 2).map(([k]) => k);
  const map = new Map();
  groups.forEach(g => {
    const p = String(g).split(SEP);
    map.set(g, p.length > 1 && common.includes(p[0].toLowerCase()) ? p.slice(1).join(' · ') : g);
  });
  return map;
}
function fillChips() {
  const box = $('chips'); box.innerHTML = '';
  let opts;
  if (tab === 'fav' || tab === 'all') opts = [['', 'Tudo'], ['live', 'Canais'], ['movie', 'Filmes'], ['series', 'Séries']];
  else {
    const counts = new Map(), seen = new Set();
    items.filter(c => c.type === tab && visible(c)).forEach(c => {
      if (tab === 'series') { const k = c.group + '\u0000' + c.series; if (seen.has(k)) return; seen.add(k); }
      counts.set(c.group, (counts.get(c.group) || 0) + 1);
    });
    const total = [...counts.values()].reduce((a, b) => a + b, 0);
    const groups = [...counts.keys()].sort(byName);
    groups.reverse();   // pedido: ordem invertida (o que estava no fim vem primeiro)
    const short = shortNames(groups);
    opts = [['', 'Todos', total], [FAV, '★ Favoritos']]
      .concat(tab === 'live' ? [[RECENT, '🕘 Recentes', recentItems().length]] : [[CONT, '▶ Continuar']], groups.map(g => [g, short.get(g), counts.get(g), g]));
  }
  if (!opts.some(o => o[0] === chip)) chip = '';
  const lastFixed = opts.findIndex(o => o[0] !== '' && o[0] !== FAV && o[0] !== CONT && o[0] !== RECENT) - 1;
  opts.forEach(([v, l, n, full], i) => {
    const b = document.createElement('button');
    b.className = 'cat' + (v === chip ? ' on' : '') + (i === lastFixed ? ' sep' : '');
    b.innerHTML = `<span>${esc(l)}</span>` + (n !== undefined ? `<small${v === RECENT ? ' data-recent' : ''}>${num(n)}</small>` : '');
    b.title = v === RECENT ? 'Canais assistidos recentemente' : (full || l);
    b.onclick = () => { chip = v; chipBeforeSearch = null; openSeries = null; if ($('search').value && tab !== 'fav' && tab !== 'all') $('search').value = ''; box.querySelectorAll('.cat').forEach(x => x.classList.toggle('on', x === b)); renderList(); $('list').scrollTop = 0; };
    box.appendChild(b);
  });
  box.style.display = openSeries ? 'none' : '';
}

function thumb(c, label) {
  const ch = esc((label || '?').trim()[0] || '?'), col = COLORS[hash(label) % COLORS.length];
  return c.logo ? `<img class="th" loading="lazy" src="${esc(c.logo)}" data-ch="${ch}" data-col="${col}">`
                : `<div class="th" style="background:${col}">${ch}</div>`;
}
function fixImgs(root) {
  root.querySelectorAll('img.th:not([data-ok])').forEach(img => { img.dataset.ok = 1; img.addEventListener('error', () => {
    const d = document.createElement('div'); d.className = 'th'; d.style.background = img.dataset.col; d.textContent = img.dataset.ch; img.replaceWith(d);
  }, { once: true }); });
}
function row(c, title, sub, onclick, opts = {}) {
  const li = document.createElement('li');
  li._c = c;
  if (opts.on) li.className = 'on';
  const p = opts.prog;
  li.innerHTML = (opts.num ? `<span class="num">${opts.num}</span>` : '') + thumb(c, title) +
    `<div class="tx"><div class="nm">${esc(title)}</div><div class="gr">${esc(sub)}</div>` +
    (p ? `<div class="bar"><i style="width:${Math.min(100, Math.round(p * 100))}%"></i></div>` : '') + '</div>';
  if (!opts.noStar) {
    const s = document.createElement('button');
    const upd = () => { const on = favs.has(favKey(c)); s.className = 'star' + (on ? ' on' : ''); s.textContent = on ? '★' : '☆'; s.title = on ? 'Tirar dos favoritos' : 'Adicionar aos favoritos'; };
    upd();
    s.onclick = e => { e.stopPropagation(); toggleFav(c); upd(); if (chip === FAV || tab === 'fav') renderList(); };
    li.appendChild(s);
  }
  li.onclick = onclick;
  return li;
}
function markOn() { $('list').querySelectorAll('li').forEach(li => li.classList.toggle('on', !!(current && li._c && li._c.url === current.url))); }
function episodesOf(name) {
  return items.filter(c => c.type === 'series' && c.series === name && !c.ph).sort((a, b) => a.season - b.season || a.episode - b.episode);
}
// ---------- episódios das séries: guardados no computador + busca antecipada ----------
const epsPending = new Map();
let epsLoading = null, epsError = '';
const seasonSel = new Map();   // temporada escolhida em cada série
const epsKey = ph => 'eps:' + cred.server + '|' + cred.user + '|' + ph.xtId;
const epsOfSeries = name => items.filter(c => c.type === 'series' && c.series === name && !c.ph);
function fetchEps(ph) {
  if (!epsPending.has(ph.xtId)) {
    // se o servidor responder vazio (comum quando está sobrecarregado), tenta mais uma vez
    const p = XT.seriesEpisodes(cred, ph)
      .then(eps => eps.length ? eps : new Promise(r => setTimeout(r, 1500)).then(() => XT.seriesEpisodes(cred, ph)))
      .then(eps => { if (eps.length) idb.set(epsKey(ph), { at: Date.now(), eps: hideCred(strip(eps), cred) }); return eps; });
    p.then(eps => { if (!eps.length) epsPending.delete(ph.xtId); }, () => epsPending.delete(ph.xtId));
    setTimeout(() => epsPending.delete(ph.xtId), 120000);
    epsPending.set(ph.xtId, p);
  }
  return epsPending.get(ph.xtId);
}
function addEps(ph, eps) {
  if (ph.loaded) items = items.filter(c => !(c.type === 'series' && c.series === ph.series && !c.ph));
  eps.forEach(prep); items.push(...eps); ph.loaded = true;
}
const seriesPh = name => items.find(c => c.type === 'series' && c.series === name && c.ph);
let hoverT = null;
function prefetchSeries(name) {   // mouse em cima da série: já começa a buscar
  clearTimeout(hoverT);
  hoverT = setTimeout(() => { const ph = seriesPh(name); if (ph && cred && !ph.fresh) fetchEps(ph); }, 150);
}
async function openSeriesView(name) {
  openSeries = name; fillChips();
  const ph = seriesPh(name);
  if (!ph || !cred || ph.fresh) { renderList(); $('list').scrollTop = 0; return; }
  if (!ph.loaded) {
    const cached = await idb.get(epsKey(ph));
    if (openSeries !== name) return;
    if (cached && cached.eps && cached.eps.length && !ph.loaded) addEps(ph, showCred(cached.eps, cred));
  }
  epsLoading = ph.loaded ? null : name;
  renderList(); $('list').scrollTop = 0;
  try {
    const eps = await fetchEps(ph);
    if (!eps.length && !ph.loaded) throw new Error('vazio');
    const changed = eps.length && (!ph.loaded || sig(eps) !== sig(epsOfSeries(name)));
    ph.fresh = true;
    if (changed) { addEps(ph, eps); if (openSeries === name) { const st = $('list').scrollTop; renderList(); $('list').scrollTop = st; } }
  } catch (e) {
    if (!ph.loaded && openSeries === name) { epsLoading = null; epsError = e.message === 'vazio' ? 'O servidor não mandou os episódios desta série agora.' : 'Não foi possível carregar os episódios.'; renderList(); epsError = ''; return; }
  }
  if (epsLoading === name) { epsLoading = null; if (openSeries === name && !epsOfSeries(name).length) renderList(); }
}
const typeName = { live: 'Canal', movie: 'Filme', series: 'Série' };

function renderList() {
  const q = $('search').value.trim().toLowerCase();
  qWords = normS(q).split(' ').filter(Boolean); qJoin = qWords.join('');
  const ch = q && tab !== 'fav' && tab !== 'all' ? '' : chip;   // buscando: procura em todas as categorias da aba
  const ul = $('list'); ul.innerHTML = '';
  const frag = document.createDocumentFragment();
  $('back').style.display = openSeries ? '' : 'none';
  $('lTitle').textContent = openSeries || { live:'Canais ao vivo', movie:'Filmes', series:'Séries', fav:'Favoritos', all:'Buscar' }[tab];
  $('search').parentElement.style.display = openSeries ? 'none' : '';
  $('chips').style.display = openSeries ? 'none' : '';
  const isOn = c => current && c.url === current.url;
  const vprog = c => prog[c.url] ? prog[c.url].t / prog[c.url].d : 0;
  let total = 0;
  const pending = [];
  const add = make => { pending.push(make); total++; };

  if (openSeries) {
    const eps = episodesOf(openSeries);
    $('count').textContent = eps.length ? plural(eps.length, 'episódio', 'episódios') : (cred ? 'Carregando episódios...' : 'Nenhum episódio.');
    if (!eps.length && (epsLoading === openSeries || epsError)) {
      const d = document.createElement('div'); d.className = 'empty'; $('count').textContent = '';
      if (epsLoading === openSeries) d.textContent = 'Carregando episódios...';
      else { const nm = openSeries; d.innerHTML = esc(epsError) + '<br><br><button class="sec">Tentar de novo</button>'; d.querySelector('button').onclick = () => openSeriesView(nm); }
      frag.appendChild(d);
    }
    // temporadas: botões em cima; mostra só a temporada escolhida
    const seasons = [...new Set(eps.map(c => c.season))].sort((a, b) => a - b);
    let cur = seasonSel.get(openSeries);
    if (!seasons.includes(cur)) {
      const last = eps.filter(c => prog[c.url]).sort((a, b) => prog[b.url].at - prog[a.url].at)[0];
      cur = last ? last.season : seasons[0];
    }
    if (seasons.length > 1) {
      const bar = document.createElement('div'); bar.className = 'seasonbar';
      const nm = openSeries;
      seasons.forEach(n => {
        const b = document.createElement('button'); b.textContent = 'Temporada ' + n; if (n === cur) b.className = 'on';
        b.onclick = () => { seasonSel.set(nm, n); renderList(); $('list').scrollTop = 0; };
        bar.appendChild(b);
      });
      frag.appendChild(bar);
      $('count').textContent = `${plural(eps.length, 'episódio', 'episódios')} · ${seasons.length} temporadas`;
    }
    eps.filter(c => seasons.length < 2 || c.season === cur).forEach(c => {
      const p = prog[c.url];
      frag.appendChild(row(c, c.episode ? 'Episódio ' + c.episode : c.name, p ? 'Parou em ' + fmtTime(p.t) : c.name, () => play(c), { on: isOn(c), prog: vprog(c), noStar: true }));
    });
  } else if (tab === 'fav' || tab === 'all') {
    if (tab === 'all' && q.length < 2) { $('count').textContent = ''; const d = document.createElement('div'); d.className = 'empty'; d.textContent = 'Digite pelo menos 2 letras para buscar em canais, filmes e séries.'; frag.appendChild(d); }
    else {
      const seen = new Set();
      items.filter(c => visible(c) && (!ch || c.type === ch) && (tab === 'all' || favs.has(favKey(c))) && (!q || hit(c)))
        .sort((a, b) => (a.type === 'live') - (b.type === 'live') || byItem(a, b))
        .forEach(c => {
          if (c.type === 'series') { if (seen.has(c.series)) return; seen.add(c.series); add(() => row(c, c.series, 'Série · ' + c.group, () => { tab === 'all' ? openTab('series') : 0; openSeriesView(c.series); })); }
          else add(() => row(c, c.name, typeName[c.type] + ' · ' + c.group, () => play(c), { on: isOn(c), num: c.num }));
        });
      $('count').textContent = `${num(total)} ${total === 1 ? 'resultado' : 'resultados'}`;
    }
  } else if (tab === 'series') {
    const contSet = new Set(Object.values(prog).filter(p => p.type === 'series').sort((a, b) => b.at - a.at).map(p => p.series));
    const map = new Map();
    items.filter(c => c.type === 'series' && visible(c) && (!q || hit(c)) &&
      (!ch || ch === CONT ? true : ch === FAV ? favs.has(favKey(c)) : c.group === ch) && (ch !== CONT || contSet.has(c.series)))
      .forEach(c => { if (!map.has(c.series)) map.set(c.series, { c, n: 0 }); if (!c.ph) map.get(c.series).n++; });
    const names = ch === CONT ? [...contSet].filter(n => map.has(n)) : [...map.keys()].sort((a, b) => byItem(map.get(a).c, map.get(b).c));
    names.forEach(nm => { const { c, n } = map.get(nm); add(() => { const li = row(c, nm, c.group + (n ? ` · ${n} episódios` : ''), () => openSeriesView(nm)); li.addEventListener('mouseenter', () => prefetchSeries(nm)); return li; }); });
    $('count').textContent = plural(total, 'série', 'séries');
  } else {
    let list = ch === RECENT ? recentItems().filter(c => !q || hit(c) || String(c.num) === q)
      : items.filter(c => c.type === tab && visible(c) && (!ch || ch === CONT ? true : ch === FAV ? favs.has(favKey(c)) : c.group === ch) &&
      (ch !== CONT || prog[c.url]) && (!q || hit(c) || String(c.num) === q));
    if (ch === CONT) list.sort((a, b) => prog[b.url].at - prog[a.url].at);
    else if (tab === 'movie') list.sort(byItem);   // letras, depois números, depois símbolos
    list.forEach(c => {
      if (tab === 'live') { const e = epgNow(c); add(() => row(c, c.name, e ? e.title : c.group, () => play(c), { on: isOn(c), num: c.num, prog: e ? e.pct : 0 })); }
      else { const p = prog[c.url]; add(() => row(c, c.name, p ? 'Parou em ' + fmtTime(p.t) : c.group, () => play(c), { on: isOn(c), prog: vprog(c) })); }
    });
    $('count').textContent = tab === 'live' ? plural(total, 'canal', 'canais') : plural(total, 'filme', 'filmes');
  }
  if (!frag.childNodes.length && !pending.length) {
    const d = document.createElement('div'); d.className = 'empty';
    if (!items.length) d.innerHTML = `Você ainda não tem uma lista carregada.<br><br><a class="wa" href="${waLink('new')}" target="_blank">${WA_SVG}<span>Assinar a NS Stream</span></a><br><br>Já é cliente? <a href="#" id="goCfg">Entre com seu acesso</a>.`;
    else d.textContent = ch === FAV || tab === 'fav' ? 'Nenhum favorito ainda. Toque na ☆ para adicionar.' : ch === CONT ? 'Nada em andamento.' : ch === RECENT ? 'Nenhum canal assistido recentemente.' : 'Nada encontrado.';
    frag.appendChild(d);
  }
  ul.appendChild(frag); fixImgs(ul);
  queue = pending; painted = 0; paintMore();
  const gc = $('goCfg'); if (gc) gc.onclick = e => { e.preventDefault(); go('config'); };
}
// desenha a lista aos poucos (100 itens por vez) conforme a rolagem
let queue = [], painted = 0;
function paintMore() {
  if (painted >= queue.length) return;
  const f = document.createDocumentFragment(), end = Math.min(queue.length, painted + 100);
  for (; painted < end; painted++) f.appendChild(queue[painted]());
  const ul = $('list'); ul.appendChild(f); fixImgs(ul);
}
$('list').addEventListener('scroll', () => { const ul = $('list'); if (ul.scrollTop + ul.clientHeight > ul.scrollHeight - 600) paintMore(); });

// ---------- EPG (programação) ----------
const epgCache = new Map();
function epgNow(c) {
  const l = epgCache.get(c.url); if (!l) return null;
  const now = Date.now(), e = l.find(x => x.start <= now && x.end > now);
  return e ? { ...e, pct: (now - e.start) / (e.end - e.start) } : null;
}
async function loadEpg(c) {
  if (!cred || !c.sid) return;
  const cached = epgCache.get(c.url);
  if (cached && cached.some(e => e.end > Date.now() + 60000)) return;
  try { epgCache.set(c.url, await XT.shortEpg(cred, c.sid, 5)); } catch (e) { epgCache.set(c.url, []); }
}

// ---------- player ----------
function stopPlayback() {
  clearTimeout(startTimer); rebuffering = false; video.playbackRate = 1;
  saveProgress();
  if (hls) { hls.destroy(); hls = null; }
  if (ts) { try { ts.pause(); ts.unload(); ts.detachMediaElement(); ts.destroy(); } catch (e) {} ts = null; }
  video.removeAttribute('src'); video.load();
}
function stopAll() {
  stopPlayback(); current = null; clearInterval(epgTimer); syncTheater(); liveReset();
  $('idle').style.display = ''; $('badgeLive').style.display = 'none';
  $('pinfo').style.display = 'none'; $('next').style.display = 'none';
  stage.classList.remove('has-media', 'loading'); syncPlay();
}
function kind(url) {
  const p = url.split('?')[0].toLowerCase();
  if (p.endsWith('.m3u8')) return 'hls';
  if (/\.(mp4|mkv|webm|mov|avi|mp3|aac)$/.test(p)) return 'file';
  if (p.endsWith('.ts') || p.endsWith('.flv') || !/\.[a-z0-9]{2,4}$/.test(p.split('/').pop())) return 'ts';
  return 'file';
}
function startHls(c, fail, src) {
  const fast = pref('mode', 'stable') === 'fast';
  hls = new Hls({ enableWorker: true, lowLatencyMode: fast && c.type === 'live',
    maxBufferLength: fast ? 10 : 30, maxMaxBufferLength: 60, backBufferLength: 30,
    liveSyncDurationCount: fast ? 2 : 4, liveMaxLatencyDurationCount: fast ? 5 : 12,
    fragLoadingMaxRetry: 6, manifestLoadingMaxRetry: 4, levelLoadingMaxRetry: 4 });
  hls.loadSource(src || playUrl(c)); hls.attachMedia(video);
  hls.on(Hls.Events.MANIFEST_PARSED, () => video.play().catch(() => {}));
  hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) { console.warn('hls', d); fail(d.details); } });
}
let resumedAt = 0;
function playUrl(c) {
  if (c.type === 'live' && pref('fmt', 'ts') === 'hls' && /\/live\/.+\.ts(\?|$)/.test(c.url)) return c.url.replace(/\.ts(\?|$)/, '.m3u8$1');
  return c.url;
}
function play(c) {
  stopPlayback(); liveReset();
  if (c.type === 'series' && c.series) seasonSel.set(c.series, c.season);
  current = c;
  if (c.type === 'live') { addRecent(c); const rc = document.querySelector('#chips .cat small[data-recent]'); if (rc) rc.textContent = recentItems().length; }
  const src = playUrl(c);
  $('idle').style.display = 'none';
  $('badgeLive').style.display = c.type === 'live' ? '' : 'none';
  status('Conectando...');
  renderInfo(); markOn(); syncMode(); stage.classList.add('loading'); showUI();
  const k = kind(src), live = c.type === 'live';
  const fail = why => status('Não foi possível reproduzir' + (why ? ' (' + why + ')' : '') + '. Tente o outro formato em Configurações.', 'err');
  const p = prog[c.url];
  if (p && p.t > 15) video.addEventListener('loadedmetadata', function seek() {
    video.removeEventListener('loadedmetadata', seek);
    if (current === c) { video.currentTime = p.t; resumedAt = p.t; }
  });
  if (k === 'hls' && window.Hls && Hls.isSupported()) startHls(c, fail, src);
  else if (k === 'ts' && window.mpegts && mpegts.isSupported()) {
    const fast = pref('mode', 'stable') === 'fast';
    // Mesma base da versão que tocava; o modo estável só deixa uma folga maior antes de "correr atrás" do ao vivo
    const cfg = !live ? { enableStashBuffer: true }
      : fast ? { enableStashBuffer: false, liveBufferLatencyChasing: true }
             : { enableStashBuffer: false, liveBufferLatencyChasing: false };   // estável: sem saltos (o controle suave fica abaixo)
    ts = mpegts.createPlayer({ type: src.toLowerCase().includes('.flv') ? 'flv' : 'mpegts', isLive: live, url: src }, cfg);
    ts.attachMediaElement(video); ts.load();
    ts.on(mpegts.Events.ERROR, (type, detail, info) => {
      console.warn('mpegts', type, detail, info);
      if (window.Hls && Hls.isSupported() && current === c && !c._triedHls) { c._triedHls = true; stopPlayback(); current = c; startHls(c, fail, src); }
      else fail(detail || type);
    });
    video.play().catch(() => {});
  } else { video.src = src; video.play().catch(() => {}); }
  watchStart(c, src);
  clearInterval(epgTimer);
  if (live) {
    loadEpg(c).then(() => { if (current === c) renderInfo(); });
    epgTimer = setInterval(() => { if (current === c) loadEpg(c).then(renderInfo); }, 60000);
  }
}
// Proteção: se o canal não começar em 12 s, tenta o outro formato (HLS/TS) uma vez
let startTimer = null;
function watchStart(c, src) {
  clearTimeout(startTimer);
  if (c.type !== 'live') return;
  startTimer = setTimeout(() => {
    if (current !== c || video.currentTime > 0.5) return;
    const alt = /\.ts(\?|$)/.test(src) ? src.replace(/\.ts(\?|$)/, '.m3u8$1') : /\.m3u8(\?|$)/.test(src) ? src.replace(/\.m3u8(\?|$)/, '.ts$1') : null;
    if (!alt || c._alt) return status('O canal não respondeu. Tente outro canal ou o outro formato em Configurações.', 'err');
    c._alt = true; status('Tentando outro formato...');
    stopPlayback(); current = c;
    if (/\.m3u8/.test(alt) && window.Hls && Hls.isSupported()) startHls(c, w => status('Não foi possível reproduzir (' + w + ').', 'err'), alt);
    else if (window.mpegts && mpegts.isSupported()) {
      ts = mpegts.createPlayer({ type: 'mpegts', isLive: true, url: alt }, { enableStashBuffer: false, liveBufferLatencyChasing: true });
      ts.attachMediaElement(video); ts.load(); video.play().catch(() => {});
    }
  }, 12000);
}
// ---- Ao vivo sem pulos (modo estável) ----
// 1) se o vídeo ficar parado antes do trecho já baixado, avança até ele (só no início)
// 2) nunca acelera nem salta: o vídeo segue na velocidade normal
// 3) quando a internet oscila, espera juntar 3 s de vídeo antes de continuar (evita engasgos seguidos)
const liveStable = () => current && current.type === 'live' && pref('mode', 'stable') !== 'fast';
let rebuffering = false;
function ahead() { const b = video.buffered; return b.length ? b.end(b.length - 1) - video.currentTime : 0; }
function liveTick() {
  if (!current || current.type !== 'live' || !video.buffered.length) return;
  const st = video.buffered.start(0);
  if (video.currentTime < st - 0.2) video.currentTime = st + 0.1;
  if (!liveStable()) { video.playbackRate = 1; return; }
  const a = ahead();
  if (rebuffering && a >= 3) { rebuffering = false; video.play().catch(() => {}); status('● Ao vivo', 'live'); }
  video.playbackRate = 1;   // sempre velocidade normal: se atrasar, continua fluindo atrasado, sem acelerar nem saltar
}
video.addEventListener('progress', liveTick);
setInterval(liveTick, 500);   // também confere a cada meio segundo (o vídeo pausado não gera eventos)
video.addEventListener('timeupdate', () => { if (current && current.type === 'live') liveTick(); });
video.addEventListener('waiting', () => {
  if (!liveStable()) return;
  rebuffering = true; video.playbackRate = 1; video.pause(); status('Carregando...');
});
video.addEventListener('canplay', () => { if (current && current.type === 'live' && video.paused && !rebuffering) video.play().catch(() => {}); });

function nextEpisode() {
  if (!current || current.type !== 'series' || current.ph) return null;
  const eps = episodesOf(current.series), i = eps.findIndex(e => e.url === current.url);
  return i >= 0 ? eps[i + 1] || null : null;
}
function renderTop() {
  const c = current; if (!c) return;
  $('tTitle').textContent = $('pTitle').textContent;
  let sub = $('pSub').textContent;
  if (c.type === 'series' && c.name && c.episode && !/^Ep(isódio)? ?\d+$/i.test(c.name)) sub = `T${c.season} E${c.episode} · ${c.name}`;
  $('tSub').textContent = sub;
}
function renderInfo() {
  const c = current; if (!c) return;
  $('pinfo').style.display = 'flex';
  const label = c.type === 'series' ? c.series : c.name;
  const lg = $('pLogo'), col = COLORS[hash(label) % COLORS.length];
  lg.style.background = col; lg.innerHTML = c.logo ? `<img src="${esc(c.logo)}" style="width:100%;height:100%;object-fit:contain;border-radius:10px">` : esc((label || '?')[0]);
  const im = lg.querySelector('img'); if (im) im.onerror = () => { lg.textContent = (label || '?')[0]; };
  const bar = $('pBar'), nx = $('next'), nl = $('nextList');
  bar.style.display = 'none'; nx.style.display = 'none'; nl.innerHTML = '';
  if (c.type === 'live') {
    $('pTitle').textContent = (c.num ? c.num + ' · ' : '') + c.name;
    const e = epgNow(c);
    $('pSub').textContent = e ? `${e.title} · ${hhmm(e.start)} – ${hhmm(e.end)}` : c.group;
    if (e) { bar.style.display = ''; bar.firstChild.style.width = Math.round(e.pct * 100) + '%'; }
    const upcoming = (epgCache.get(c.url) || []).filter(x => x.start >= (e ? e.end : Date.now())).slice(0, 3);
    if (upcoming.length) {
      $('nextTitle').textContent = 'A SEGUIR'; nx.style.display = '';
      upcoming.forEach(x => nl.insertAdjacentHTML('beforeend', `<div class="er"><b>${hhmm(x.start)}</b>${esc(x.title)}</div>`));
    }
  } else if (c.type === 'series') {
    $('pTitle').textContent = c.series;
    $('pSub').textContent = (c.season ? `Temporada ${c.season} · Episódio ${c.episode}` : c.name) + (c.group ? ' · ' + c.group : '');
    const n = nextEpisode();
    if (n) {
      $('nextTitle').textContent = 'PRÓXIMO EPISÓDIO'; nx.style.display = '';
      const d = document.createElement('div'); d.className = 'er click';
      d.innerHTML = `<b>T${n.season} E${n.episode}</b>${esc(n.name)}`; d.onclick = () => play(n); nl.appendChild(d);
    }
  } else {
    $('pTitle').textContent = c.name;
    $('pSub').textContent = 'Filme · ' + (c.group || '');
  }
  renderTop();
}
let lastSave = 0;
video.addEventListener('timeupdate', () => {
  if (Date.now() - lastSave > 5000) { lastSave = Date.now(); saveProgress(); }
  if (current && current.type !== 'live' && video.duration) { const b = $('pBar'); b.style.display = ''; b.firstChild.style.width = Math.round(video.currentTime / video.duration * 100) + '%'; }
});
video.addEventListener('pause', () => { saveProgress(); if (current && !rebuffering && !video.ended && video.currentTime > 0) status('Pausado'); });
video.addEventListener('playing', () => {
  if (current && current.type === 'live') return status('● Ao vivo', 'live');
  status(resumedAt ? 'Continuando de ' + fmtTime(resumedAt) : 'Reproduzindo'); resumedAt = 0;
});
video.addEventListener('waiting', () => status('Carregando...'));
video.addEventListener('error', () => { if (current && !hls && !ts) status('Formato não suportado por este player.', 'err'); });
video.addEventListener('ended', () => {
  if (current) { delete prog[current.url]; jset('prog', prog); }
  const n = nextEpisode();
  if (n && pref('next', '1') === '1') { status('Próximo episódio em 3 s...'); setTimeout(() => { if (video.ended) play(n); }, 3000); }
});
window.addEventListener('beforeunload', saveProgress);

// ---------- controles do player ----------
const stage = document.querySelector('.stage');
const IC = {
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="5" height="16" rx="1.5"/><rect x="14" y="4" width="5" height="16" rx="1.5"/></svg>',
  volHi: '<svg viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
  volLo: '<svg viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>',
  mute: '<svg viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4z" fill="currentColor"/><path d="M22 9l-6 6M16 9l6 6"/></svg>',
  full: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  exitFull: '<svg viewBox="0 0 24 24"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>'
};
const isLiveNow = () => current && current.type === 'live';
function syncPlay() { $('cPlay').innerHTML = video.paused ? IC.play : IC.pause; $('cPlay').title = video.paused ? 'Reproduzir (espaço)' : 'Pausar (espaço)'; }
function syncVol() { $('cMute').innerHTML = video.muted || video.volume === 0 ? IC.mute : video.volume < 0.5 ? IC.volLo : IC.volHi; $('cVol').value = video.muted ? 0 : video.volume; }
function syncFull() { $('btnFull').innerHTML = document.fullscreenElement ? IC.exitFull : IC.full; }
function syncMode() {
  const live = isLiveNow();
  stage.classList.toggle('has-media', !!current);
  $('seek').style.visibility = live ? 'hidden' : '';
  $('cBack').style.display = $('cFwd').style.display = $('cTime').style.display = live ? 'none' : '';
  $('cLive').style.display = live ? 'inline-block' : 'none';
  $('cGuide').style.display = live ? '' : 'none';
  if (!live) closeGuide();
  $('badgeLive').style.display = 'none';
  $('cTitle').textContent = '';
  const n = nextEpisode(); $('cNext').style.display = n ? '' : 'none';
}
function syncTime() {
  if (isLiveNow()) return;
  const d = video.duration, t = video.currentTime;
  if (!isFinite(d) || !d) { $('cTime').textContent = fmtTime(t); return; }
  $('cTime').textContent = `${fmtTime(t)} / ${fmtTime(d)}`;
  const pct = t / d * 100; $('sPlayed').style.width = pct + '%'; $('sKnob').style.left = pct + '%';
  const b = video.buffered; let end = 0;
  for (let i = 0; i < b.length; i++) if (b.start(i) <= t + 1) end = Math.max(end, b.end(i));
  $('sBuf').style.width = Math.min(100, end / d * 100) + '%';
}
function pulse(icon) { const p = $('pulse'); p.innerHTML = icon; p.classList.remove('go'); void p.offsetWidth; p.classList.add('go'); }
function togglePlay() {
  if (!current) return;
  if (video.paused) {
    rebuffering = false;
    if (isLiveNow() && pausedAt) {
      const d = Date.now() - pausedAt; pausedAt = 0;
      if (d > LIVE_MAX_PAUSE) { goLive(); pulse(IC.play); return; }   // pausa longa: volta direto para o ao vivo
      liveDelay += d; syncLivePill();
    }
    video.play().catch(() => {}); pulse(IC.play);
  } else {
    video.pause(); pulse(IC.pause);
    if (isLiveNow()) { pausedAt = Date.now(); syncLivePill(); }
  }
}
// ---------- AO VIVO com atraso: ao pausar o canal, mostra quanto está atrás e permite voltar ao ao vivo ----------
const LIVE_MAX_PAUSE = 120000;   // até 2 minutos de pausa o canal continua de onde parou
let liveDelay = 0, pausedAt = 0;
const curDelay = () => liveDelay + (pausedAt ? Date.now() - pausedAt : 0);
function liveReset() { liveDelay = 0; pausedAt = 0; syncLivePill(); }
function syncLivePill() {
  const el = $('cLive'); if (!el) return;
  const late = curDelay() >= 1000;
  el.classList.toggle('late', late);
  el.textContent = late ? 'AO VIVO −' + fmtTime(curDelay() / 1000) : '● AO VIVO';
  el.title = late ? 'Voltar para o ao vivo' : 'Você está assistindo ao vivo';
}
function goLive() { if (!isLiveNow()) return; const c = current; play(c); }
setInterval(() => { if (pausedAt && isLiveNow()) syncLivePill(); }, 1000);
function skip(sec) { if (!current || isLiveNow() || !isFinite(video.duration)) return; video.currentTime = Math.max(0, Math.min(video.duration - 1, video.currentTime + sec)); toast((sec > 0 ? '+' : '') + sec + ' s'); showUI(); }
function setVol(v) { video.volume = Math.max(0, Math.min(1, v)); video.muted = video.volume === 0; setPref('vol', video.volume); toast('Volume ' + Math.round(video.volume * 100) + '%'); }
$('cPlay').onclick = togglePlay;
$('cLive').onclick = e => { e.stopPropagation(); if (curDelay() >= 1000) { goLive(); showUI(); } };
$('cFsBack').onclick = e => { e.stopPropagation(); if (document.fullscreenElement) document.exitFullscreen(); };
$('cBack').onclick = () => skip(-10);
$('cFwd').onclick = () => skip(10);
$('cMute').onclick = () => { video.muted = !video.muted; if (!video.muted && video.volume === 0) video.volume = 0.5; };
$('cVol').oninput = e => { video.volume = +e.target.value; video.muted = video.volume === 0; setPref('vol', video.volume); };
$('cNext').onclick = () => { const n = nextEpisode(); if (n) play(n); };
video.addEventListener('click', togglePlay);
video.addEventListener('play', syncPlay); video.addEventListener('pause', syncPlay);
video.addEventListener('volumechange', syncVol);
video.addEventListener('timeupdate', syncTime); video.addEventListener('progress', syncTime); video.addEventListener('durationchange', syncTime);
video.addEventListener('waiting', () => stage.classList.add('loading'));
video.addEventListener('playing', () => stage.classList.remove('loading'));
video.addEventListener('canplay', () => stage.classList.remove('loading'));
document.addEventListener('fullscreenchange', syncFull);
// barra de progresso: clicar/arrastar e mostrar o tempo do ponto
(() => {
  const sk = $('seek'); let drag = false;
  const at = e => { const r = sk.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); };
  const seekTo = e => { if (isFinite(video.duration)) { video.currentTime = at(e) * video.duration; syncTime(); } };
  sk.addEventListener('mousedown', e => { if (isLiveNow()) return; drag = true; seekTo(e); });
  document.addEventListener('mousemove', e => { if (drag) seekTo(e); });
  document.addEventListener('mouseup', () => { drag = false; });
  sk.addEventListener('mousemove', e => { if (!isFinite(video.duration)) return; const f = at(e), tip = $('sTip'); tip.textContent = fmtTime(f * video.duration); tip.style.left = f * 100 + '%'; });
})();
// esconder os controles depois de 3 s sem mexer o mouse
let uiT;
function showUI() { stage.classList.remove('hide-ui'); clearTimeout(uiT); uiT = setTimeout(() => { if (!video.paused && !$('fitMenu').classList.contains('open')) stage.classList.add('hide-ui'); }, 3000); }
stage.addEventListener('mousemove', showUI); stage.addEventListener('mouseleave', () => { if (!video.paused) stage.classList.add('hide-ui'); });
video.addEventListener('pause', () => stage.classList.remove('hide-ui'));
video.volume = +pref('vol', '1'); syncPlay(); syncVol(); syncFull();

// ---------- guia de canais ----------
let gCat = '', gSel = 0, gList = [], gMode = 'list', gPainted = 0;
const guideOpen = () => $('guide').classList.contains('open');
function liveGroups() {
  const counts = new Map();
  items.filter(c => c.type === 'live' && visible(c)).forEach(c => counts.set(c.group, (counts.get(c.group) || 0) + 1));
  const groups = [...counts.keys()].sort(byName).reverse();
  const short = shortNames(groups);
  return [['', 'Todos', [...counts.values()].reduce((a, b) => a + b, 0)], [FAV, '★ Favoritos'], [RECENT, '🕘 Recentes', recentItems().length]].concat(groups.map(g => [g, short.get(g), counts.get(g)]));
}
function guideItems() {
  if (gCat === RECENT) return recentItems();
  return items.filter(c => c.type === 'live' && visible(c) && (!gCat || (gCat === FAV ? favs.has(favKey(c)) : c.group === gCat)));
}
function openGuide() {
  if (!current || current.type !== 'live') return;
  gCat = gCat && liveGroups().some(o => o[0] === gCat) ? gCat : current.group;
  gMode = 'list';
  fillGuide(true);
  $('guide').classList.add('open'); $('guide').classList.remove('cats'); stage.classList.add('guide-on');
  stage.classList.remove('hide-ui');
}
function closeGuide() { $('guide').classList.remove('open'); stage.classList.remove('guide-on'); }
function fillGuide(selectCurrent) {
  const cats = liveGroups(), box = $('gCats'); box.innerHTML = '';
  cats.forEach(([v, l, n]) => {
    const b = document.createElement('button');
    b.className = 'gcat' + (v === gCat ? ' on' : ''); b.dataset.v = v; b.title = v || l;
    b.innerHTML = `<span>${esc(l)}</span>` + (n !== undefined ? `<small>${num(n)}</small>` : '');
    b.onclick = () => { gCat = v; gMode = 'list'; $('guide').classList.remove('cats'); fillGuide(true); };
    box.appendChild(b);
  });
  gList = guideItems();
  gSel = selectCurrent ? Math.max(0, gList.findIndex(c => current && c.url === current.url)) : Math.min(gSel, Math.max(0, gList.length - 1));
  $('gInfo').textContent = `${(cats.find(o => o[0] === gCat) || ['', 'Todos'])[1]} · ${plural(gList.length, 'canal', 'canais')}`;
  $('gList').innerHTML = ''; gPainted = 0;
  paintGuide(Math.max(60, gSel + 20));
  scrollSel(true);
  const on = box.querySelector('.gcat.on'); if (on) on.scrollIntoView({ block: 'nearest' });
}
function paintGuide(upto) {
  const box = $('gList'), f = document.createDocumentFragment(), end = Math.min(gList.length, upto);
  for (; gPainted < end; gPainted++) {
    const c = gList[gPainted], i = gPainted, d = document.createElement('div');
    d.className = 'grow' + (i === gSel ? ' sel' : ''); d.dataset.i = i;
    const ch = esc((c.name || '?')[0]), col = COLORS[hash(c.name) % COLORS.length];
    d.innerHTML = `<span class="gn">${c.num || ''}</span>` +
      (c.logo ? `<img class="gl" loading="lazy" src="${esc(c.logo)}">` : `<span class="gl" style="background:${col}">${ch}</span>`) +
      `<span class="gname">${current && c.url === current.url ? '<span class="air"></span>' : ''}${esc(c.name)}</span><span class="gt"></span><span class="gp"></span>`;
    d.onclick = () => { gSel = i; play(c); fillGuide(true); closeGuide(); };
    const gi = d.querySelector('img.gl'); if (gi) gi.addEventListener('error', () => { gi.style.visibility = 'hidden'; }, { once: true });
    f.appendChild(d); fillEpgRow(d, c);
  }
  box.appendChild(f);
  queueEpg();
}
function fillEpgRow(d, c) {
  const e = epgNow(c);
  d.querySelector('.gt').textContent = e ? hhmm(e.start) : '';
  d.querySelector('.gp').textContent = e ? e.title : c.group;
}
// programação dos canais visíveis no guia (aos poucos, 3 de cada vez)
let epgBusy = 0;
function queueEpg() {
  if (!cred || !guideOpen() && gPainted === 0) return;
  const rows = [...$('gList').querySelectorAll('.grow')];
  const box = $('gList'), top = box.scrollTop, bottom = top + box.clientHeight + 200;
  const need = rows.filter(r => r.offsetTop >= top - 100 && r.offsetTop <= bottom).map(r => gList[+r.dataset.i]).filter(c => c && c.sid && !epgCache.has(c.url));
  need.slice(0, 3 - epgBusy).forEach(c => {
    epgBusy++; epgCache.set(c.url, []);
    loadEpgForce(c).finally(() => { epgBusy--; const r = rows.find(x => gList[+x.dataset.i] === c); if (r) fillEpgRow(r, c); if (guideOpen()) queueEpg(); });
  });
}
async function loadEpgForce(c) { try { epgCache.set(c.url, await XT.shortEpg(cred, c.sid, 3)); } catch (e) { epgCache.set(c.url, []); } }
$('gList').addEventListener('scroll', () => { const b = $('gList'); if (b.scrollTop + b.clientHeight > b.scrollHeight - 400) paintGuide(gPainted + 60); queueEpg(); });
function scrollSel(center) {
  if (gSel >= gPainted) paintGuide(gSel + 30);
  $('gList').querySelectorAll('.grow.sel').forEach(r => r.classList.remove('sel'));
  const r = $('gList').querySelector(`.grow[data-i="${gSel}"]`);
  if (r) { r.classList.add('sel'); r.scrollIntoView({ block: center ? 'center' : 'nearest' }); }
}
function guideKey(e) {
  const k = e.key;
  if (k === 'g' || k === 'G' || k === 'Escape' || k === 'Backspace') { closeGuide(); return true; }
  if (gMode === 'cats') {
    const cats = liveGroups(), i = cats.findIndex(o => o[0] === gCat);
    if (k === 'ArrowDown' || k === 'ArrowUp') { const n = cats[Math.max(0, Math.min(cats.length - 1, i + (k === 'ArrowDown' ? 1 : -1)))]; gCat = n[0]; fillGuide(false); gSel = 0; scrollSel(false); }
    else if (k === 'ArrowRight' || k === 'Enter') { gMode = 'list'; $('guide').classList.remove('cats'); }
    return true;
  }
  if (k === 'ArrowDown') { gSel = Math.min(gList.length - 1, gSel + 1); scrollSel(false); }
  else if (k === 'ArrowUp') { gSel = Math.max(0, gSel - 1); scrollSel(false); }
  else if (k === 'PageDown') { gSel = Math.min(gList.length - 1, gSel + 10); scrollSel(false); }
  else if (k === 'PageUp') { gSel = Math.max(0, gSel - 10); scrollSel(false); }
  else if (k === 'ArrowLeft') { gMode = 'cats'; $('guide').classList.add('cats'); }
  else if (k === 'Enter' && gList[gSel]) { play(gList[gSel]); closeGuide(); }
  return true;
}
// canal anterior / próximo (como CH+ e CH− do controle)
function zap(dir) {
  if (!current || current.type !== 'live') return;
  const base = chip === RECENT ? recentItems()
    : items.filter(c => c.type === 'live' && visible(c) && (!chip ? true : chip === FAV ? favs.has(favKey(c)) : c.group === chip));
  const i = base.findIndex(c => c.url === current.url); if (i < 0 || !base.length) return;
  const n = base[(i + dir + base.length) % base.length];
  play(n); toast(`${n.num ? n.num + ' · ' : ''}${n.name}`);
}
$('cGuide').onclick = e => { e.stopPropagation(); guideOpen() ? closeGuide() : openGuide(); };
$('gClose').onclick = closeGuide;

// ---------- formato da tela ----------
const FITS = [
  ['contain', 'Ajustar', 'imagem inteira'],
  ['cover', 'Preencher', 'tela toda, corta bordas'],
  ['fill', 'Esticar', 'tela toda, deforma'],
  ['169', '16:9', 'formato widescreen'],
  ['43', '4:3', 'formato TV antiga']
];
let toastT;
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 1300); }
function applyFit(show) {
  const f = pref('fit', 'contain'), def = FITS.find(x => x[0] === f) || FITS[0];
  if (def[0] !== f) setPref('fit', def[0]);
  video.className = def[0] === 'contain' ? '' : 'fit-' + def[0];
  $('fitLabel').textContent = def[1];
  $('fitMenu').innerHTML = FITS.map(x => `<button data-fit="${x[0]}" class="${x[0] === def[0] ? 'on' : ''}">${x[1]}<small>${x[2]}</small></button>`).join('');
  if (show) toast('Formato: ' + def[1]);
}
function setFit(f) { setPref('fit', f); applyFit(true); }
function nextFit() { const i = FITS.findIndex(x => x[0] === pref('fit', 'contain')); setFit(FITS[(i + 1) % FITS.length][0]); }
$('btnFit').onclick = e => { e.stopPropagation(); $('fitMenu').classList.toggle('open'); };
$('fitMenu').onclick = e => { const b = e.target.closest('[data-fit]'); if (b) { setFit(b.dataset.fit); $('fitMenu').classList.remove('open'); } };
document.addEventListener('click', e => { if (!e.target.closest('#fitMenu, #btnFit')) $('fitMenu').classList.remove('open'); });
// modo cinema: só liga quando a pessoa clica; não fica salvo
let theater = false;
function syncTheater() {
  if (!current) theater = false;
  $('cat').classList.toggle('theater', theater);
  $('btnTheater').title = theater ? 'Sair do modo cinema (T)' : 'Modo cinema (T)';
}
function setTheater(on) { theater = !!on && !!current; syncTheater(); showUI(); }
function toggleTheater() { if (current) setTheater(!theater); }
$('btnTheater').onclick = toggleTheater;
$('tVoltar').onclick = () => setTheater(false);
function toggleFull() { const st = document.querySelector('.stage'); document.fullscreenElement ? document.exitFullscreen() : st.requestFullscreen().catch(() => {}); }
$('btnFull').onclick = toggleFull;
document.addEventListener('keydown', e => {
  if (view !== 'cat' || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
  if (guideOpen()) { if (guideKey(e)) { e.preventDefault(); e.stopImmediatePropagation(); } return; }
  if ((e.key === 'g' || e.key === 'G') && current && current.type === 'live') { e.preventDefault(); openGuide(); return; }
  if (e.key === 'PageDown') { e.preventDefault(); zap(1); return; }
  if (e.key === 'PageUp') { e.preventDefault(); zap(-1); return; }
  if (e.key === 'a' || e.key === 'A') nextFit();
  if (e.key === 'f' || e.key === 'F') toggleFull();
  if (e.key === 't' || e.key === 'T') toggleTheater();
  if (e.key === 'm' || e.key === 'M') { video.muted = !video.muted; toast(video.muted ? 'Sem som' : 'Som ligado'); }
  if (e.key === ' ' || e.key === 'k') { e.preventDefault(); togglePlay(); showUI(); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); skip(-10); }
  if (e.key === 'ArrowRight') { e.preventDefault(); skip(10); }
  if (e.key === 'ArrowUp') { e.preventDefault(); setVol(video.volume + 0.1); }
  if (e.key === 'ArrowDown') { e.preventDefault(); setVol(video.volume - 0.1); }
});
applyFit(false);

// relógio
function tick() {
  const d = new Date();
  $('clock').innerHTML = `${d.toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' })}<small>${esc(d.toLocaleDateString('pt-BR', { weekday:'long', day:'numeric', month:'long' }))}</small>`;
}
tick(); setInterval(tick, 20000);

// ---------- eventos ----------
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); go(g.dataset.go); return; }
  const o = e.target.closest('[data-open],[data-tab]'); if (o) openTab(o.dataset.open || o.dataset.tab);
});
$('back').onclick = () => { openSeries = null; fillChips(); renderList(); };
// ao digitar na busca, procura em todas as categorias; ao apagar, volta para a categoria que estava
let searchT, chipBeforeSearch = null;
$('search').oninput = () => { clearTimeout(searchT); searchT = setTimeout(() => {
  const q = $('search').value.trim();
  if (q && chip && chipBeforeSearch === null) { chipBeforeSearch = chip; chip = ''; fillChips(); }
  else if (!q && chipBeforeSearch !== null) { chip = chipBeforeSearch; chipBeforeSearch = null; fillChips(); }
  renderList();
}, 180); };
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || document.fullscreenElement) return;
  if (guideOpen()) { closeGuide(); return; }
  if (theater) { setTheater(false); return; }
  if ($('fitMenu').classList.contains('open')) { $('fitMenu').classList.remove('open'); return; }
  if (view === 'cat') { if (openSeries) $('back').click(); else go('home'); }
  else if (view === 'config') go('home');
});
video.addEventListener('dblclick', e => { e.preventDefault(); toggleFull(); });

$('btnXt').onclick = async () => {
  const c = { server: $('xtServer').value.trim(), user: $('xtUser').value.trim(), pass: $('xtPass').value };
  if (!c.server || !c.user || !c.pass) return msg('xtMsg', 'Preencha servidor, usuário e senha.', 'err');
  if (await loginXtream(c)) startView();
};
$('xtPass').onkeydown = e => { if (e.key === 'Enter') $('btnXt').click(); };
$('btnUrl').onclick = async () => {
  const url = $('url').value.trim();
  if (!url) return msg('cfgStatus', 'Cole o link da lista.', 'err');
  setPref('last_url', url); setPref('source', 'url');
  if (await loadUrl(url)) startView();
};
$('url').onkeydown = e => { if (e.key === 'Enter') $('btnUrl').click(); };
$('btnFile').onclick = () => $('file').click();
$('file').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  const rd = new FileReader();
  rd.onload = () => { if (loadText(rd.result, 'arquivo ' + f.name)) { setPref('source', 'file'); startView(); } };
  rd.readAsText(f); e.target.value = '';
};
$('optTheme').onchange = e => { setPref('theme', e.target.value); applyTheme(); };
$('optStart').onchange = e => setPref('start', e.target.value);
$('optMode').onchange = e => setPref('mode', e.target.value);
$('optFmt').onchange = e => setPref('fmt', e.target.value);
$('optRefresh').onchange = e => setPref('refresh', e.target.checked ? '1' : '0');
$('optNext').onchange = e => setPref('next', e.target.checked ? '1' : '0');
$('btnClear').onclick = async () => {
  if (!confirm('Apagar login, lista, favoritos e configurações salvas?')) return;
  await idb.del('catalog');
  try { Object.keys(localStorage).filter(k => k.startsWith('ns_') && !['ns_dev_mac', 'ns_dev_key', 'ns_remote_v', 'ns_atual_inf'].includes(k)).forEach(k => localStorage.removeItem(k)); } catch (e) {}
  location.reload();
};
function startView() { const s = pref('start', 'home'); s === 'home' ? go('home') : openTab(s); }

// ---------- abertura ----------
// fica no mínimo 2,4 s (tempo da animação) e some quando a lista estiver pronta; nunca passa de 8 s
const splashStart = Date.now();
let splashGone = false;
function splashDone() {
  if (splashGone) return; splashGone = true;
  setTimeout(() => { const sp = $('splash'); if (!sp) return; sp.classList.add('out'); setTimeout(() => sp.remove(), 500); }, Math.max(0, 2400 - (Date.now() - splashStart)));
}
setTimeout(splashDone, 8000);

// ---------- início ----------
(async () => {
  applyTheme(); renderPin();
  $('optStart').value = pref('start', 'home');
  $('optMode').value = pref('mode', 'stable');
  $('optFmt').value = pref('fmt', 'ts');
  $('optRefresh').checked = pref('refresh', '1') === '1';
  $('optNext').checked = pref('next', '1') === '1';
  const src = pref('source', ''), xt = await loadCred(), u = pref('last_url', ''), t = pref('last_list', '');
  booting = !!(src && (xt || u || t));
  go('home');
  if (xt) { $('xtServer').value = xt.server; $('xtUser').value = xt.user; $('xtPass').value = xt.pass; }
  if (u) $('url').value = u;
  let ok = false;
  if (src === 'xtream' && xt && xt.pass) {
    const cache = await idb.get('catalog');
    if (cache && xt.pass && cache.key === xt.server + '|' + xt.user && cache.items && cache.items.length) {
      // abre na hora com a lista guardada; atualiza em segundo plano
      cred = { ...cache.cred, pass: xt.pass }; setItems(showCred(cache.items, cred), 'login ' + xt.user); showAccount(cache.info);
      booting = false; startView(); splashDone();
      loginXtream(xt, true, true);
      return;
    }
    ok = await loginXtream(xt, true);
    if (!ok) { await new Promise(r => setTimeout(r, 3000)); ok = await loginXtream(xt, true); }   // segunda tentativa
  } else if (src === 'url' && u && t && pref('refresh', '1') === '1') {
    // lista M3U: abre na hora com a cópia guardada e baixa a nova por trás
    ok = loadText(t, 'salva');
    if (ok) { booting = false; startView(); splashDone(); const c = XT.fromM3UUrl(u); if (c) XT.accountInfo(c).then(showAccount).catch(() => {}); loadUrl(u); return; }
  } else {
    if (src === 'url' && u && pref('refresh', '1') === '1') ok = await loadUrl(u);
    if (!ok && t) { ok = loadText(t, 'salva'); const c = u && XT.fromM3UUrl(u); if (ok && c) XT.accountInfo(c).then(showAccount).catch(() => {}); }
  }
  booting = false;
  splashDone();
  if (ok) startView();
  else {
    if (src === 'xtream' && xt) msg('xtMsg', 'Não foi possível reconectar automaticamente (' + ($('xtMsg').textContent || 'sem resposta') + '). Seus dados continuam salvos: clique em Entrar.', 'err');
    renderHome();
  }
})();
