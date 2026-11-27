// ===== NS Player no CELULAR =====
// Início com fileiras (estilo Netflix), Ao vivo com o player em cima e a lista embaixo,
// Filmes e Séries em grade de pôsteres, abas fixas embaixo e o botão "Categorias".
// Usa as mesmas funções do app (lista, player, guia, ajustar tela, favoritos, painel...).
(function () {
  const A = window.NSAndroid;
  if (!A || !A.isTv || A.isTv()) return;
  const $ = id => document.getElementById(id);
  const app = document.querySelector('.app');
  const cat = $('cat');

  // ---------- abas fixas embaixo ----------
  const TABS = [['home', 'Início', 'home'], ['live', 'Ao vivo', 'tv'], ['movie', 'Filmes', 'film'], ['series', 'Séries', 'series'], ['config', 'Mais', 'gear']];
  const bar = document.createElement('nav');
  bar.id = 'mtabs';
  bar.innerHTML = TABS.map(t => `<button data-k="${t[0]}"><svg class="ic" viewBox="0 0 24 24">${ICONS[t[2]] || ''}</svg><span>${t[1]}</span></button>`).join('');
  app.appendChild(bar);
  bar.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const k = b.dataset.k;
    if (k === 'home' || k === 'config') go(k); else openTab(k);
  });
  function sync() {
    const k = view === 'cat' ? tab : view;
    bar.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === k));
    cat.setAttribute('data-mtab', tab);
    cat.classList.toggle('m-eps', !!openSeries);
    const lbl = $('mcatLbl');
    if (lbl) { const on = $('chips').querySelector('.cat.on'); lbl.textContent = chip && on ? (on.title || on.querySelector('span').textContent).trim() : 'Categorias'; }
  }

  // as funções do app continuam as mesmas; só avisam o celular para atualizar a tela
  const _go = window.go; window.go = function (v) { closeSheet(); _go(v); sync(); if (window.nsReport) nsReport(); };
  const _openTab = window.openTab; window.openTab = function (t, keep) { closeSheet(); if (current && t !== tab && !document.fullscreenElement) stopAll(); _openTab(t, keep); sync(); };
  const _renderList = window.renderList; window.renderList = function () { cat.setAttribute('data-mtab', tab); cat.classList.toggle('m-eps', !!openSeries); _renderList(); sync(); };
  const _fillChips = window.fillChips; window.fillChips = function () { _fillChips(); sync(); };
  const _renderHome = window.renderHome; window.renderHome = function () { _renderHome(); buildHome(); sync(); };

  // player aparece em cima só quando tem algo tocando
  const stage = document.querySelector('.stage');
  new MutationObserver(() => cat.classList.toggle('playing', stage.classList.contains('has-media'))).observe(stage, { attributes: true, attributeFilter: ['class'] });

  // filmes e episódios abrem direto em tela cheia (deitado); canais tocam no player de cima
  let autoUrl = '';
  $('video').addEventListener('playing', () => {
    if (current && current.type !== 'live' && current.url !== autoUrl && !document.fullscreenElement) { autoUrl = current.url; toggleFull(); }
  });

  // ---------- player do celular ----------
  // Botões no meio (voltar 10 s, pausar, avançar 10 s), brilho na esquerda e volume na direita,
  // cadeado em tela cheia e um toque para mostrar/esconder tudo (somem sozinhos em 3 s).
  const video = $('video');
  const root = document.documentElement;
  video.removeEventListener('click', togglePlay);
  stage.removeEventListener('mousemove', showUI);   // no celular um toque também gera 'movimento de mouse'
  stage.addEventListener('dblclick', e => { if (!e.target.closest('button, input, .seek, #guide')) { e.stopPropagation(); e.preventDefault(); } }, true);
  const ARROW_L = '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>';
  const ARROW_R = '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>';
  const SV = {
    pause: '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13a1 1 0 0 0 1.5.9l10-6.5a1 1 0 0 0 0-1.7l-10-6.5A1 1 0 0 0 8 5.5z"/></svg>',
    lockOpen: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.8-1.2"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>'
  };
  function sunIcon(v) {
    const n = v < 0.35 ? 4 : 8, len = v < 0.75 ? 2 : 3.2;
    let r = '';
    for (let i = 0; i < n; i++) {
      const a = i * Math.PI * 2 / n, c = Math.cos(a), s = Math.sin(a);
      r += `<path d="M${(12 + c * 6.5).toFixed(1)} ${(12 + s * 6.5).toFixed(1)}L${(12 + c * (6.5 + len)).toFixed(1)} ${(12 + s * (6.5 + len)).toFixed(1)}"/>`;
    }
    return `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/>${r}</svg>`;
  }
  function volIcon(v) {
    const base = '<path d="M4 9h4l5-4v14l-5-4H4z"/>';
    if (v < 0.01) return `<svg viewBox="0 0 24 24">${base}<path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/></svg>`;
    return `<svg viewBox="0 0 24 24">${base}<path d="M16.5 8.5a5 5 0 0 1 0 7"/>${v >= 0.5 ? '<path d="M19 6a8.5 8.5 0 0 1 0 12"/>' : ''}</svg>`;
  }
  const anim = (el, kf, ms) => { try { if (el.getAnimations) el.getAnimations().forEach(x => x.cancel()); if (el.animate) el.animate(kf, { duration: ms, easing: 'ease-out' }); } catch (e) {} };
  const pop = el => anim(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], 320);

  // botões no meio
  const mid = document.createElement('div');
  mid.className = 'mmid';
  mid.innerHTML = `<button class="msk" id="mBack" aria-label="Voltar 10 segundos">${ARROW_L}<em>10</em><span class="mfl"></span></button>` +
    `<button class="mpp" id="mPP" aria-label="Pausar">${SV.pause}</button>` +
    `<button class="msk" id="mFwd" aria-label="Avançar 10 segundos">${ARROW_R}<em>10</em><span class="mfl"></span></button>`;
  stage.appendChild(mid);
  const mPP = $('mPP');
  function syncPP() { const p = video.paused; mPP.innerHTML = p ? SV.play : SV.pause; mPP.setAttribute('aria-label', p ? 'Continuar' : 'Pausar'); }
  video.addEventListener('play', syncPP); video.addEventListener('pause', syncPP); syncPP();
  mPP.addEventListener('click', e => { e.stopPropagation(); togglePlay(); pop(mPP); showUI(); });
  [['mBack', -10], ['mFwd', 10]].forEach(([id, d]) => {
    const b = $(id), arrow = b.querySelector('svg'), fl = b.querySelector('.mfl');
    let total = 0, tt = null;
    b.addEventListener('click', e => {
      e.stopPropagation();
      if (!current || isLiveNow() || !isFinite(video.duration)) return;
      video.currentTime = Math.max(0, Math.min(video.duration - 1, video.currentTime + d));
      total += 10;
      anim(arrow, [{ transform: 'rotate(0)' }, { transform: `rotate(${d < 0 ? -360 : 360}deg)` }], 450);
      pop(b);
      fl.textContent = (d < 0 ? '−' : '+') + total + ' s';
      anim(fl, [{ opacity: 0, transform: 'translate(-50%,8px)' }, { opacity: 1, transform: 'translate(-50%,0)', offset: .2 }, { opacity: 1, transform: 'translate(-50%,-4px)', offset: .75 }, { opacity: 0, transform: 'translate(-50%,-10px)' }], 900);
      clearTimeout(tt); tt = setTimeout(() => { total = 0; }, 900);
      showUI();
    });
  });
  const _syncMode = window.syncMode;
  window.syncMode = function () { _syncMode(); stage.classList.toggle('m-live', isLiveNow()); };

  // barrinhas de brilho (esquerda) e volume (direita)
  const ind = {};
  ['L', 'R'].forEach(k => {
    const d = document.createElement('div');
    d.className = 'mind ' + k;
    d.innerHTML = '<span class="mic"></span><div class="mbar"><b></b></div><span class="mpct"></span>';
    stage.appendChild(d); ind[k] = d;
  });
  const getB = () => { try { return A.getBright ? +A.getBright() : 0.5; } catch (e) { return 0.5; } };
  const getV = () => { try { return A.getVol ? +A.getVol() : video.volume; } catch (e) { return video.volume; } };
  function paint(k, v) {
    const d = ind[k];
    d.querySelector('.mic').innerHTML = k === 'L' ? sunIcon(v) : volIcon(v);
    d.querySelector('.mbar b').style.height = Math.round(v * 100) + '%';
    d.querySelector('.mpct').textContent = Math.round(v * 100) + '%';
  }
  const paintAll = () => { paint('L', getB()); paint('R', getV()); };
  paintAll();
  new MutationObserver(() => { if (!stage.classList.contains('hide-ui')) paintAll(); }).observe(stage, { attributes: true, attributeFilter: ['class'] });

  let locked = false, drag = null, dragEnd = 0;
  const NOGEST = 'button, input, select, .seek, .cbar, #guide, .fitmenu, .mmid';
  stage.addEventListener('touchstart', e => {
    if (window.NS_IOS || locked || !current || e.touches.length !== 1 || e.target.closest(NOGEST)) { drag = null; return; }   // iPhone: o site não pode mudar brilho nem volume
    const r = stage.getBoundingClientRect(), t = e.touches[0], x = (t.clientX - r.left) / r.width;
    if (x > 0.3 && x < 0.7) { drag = null; return; }
    const k = x <= 0.3 ? 'L' : 'R';
    drag = { k, y: t.clientY, h: r.height, v: k === 'L' ? getB() : getV(), on: false };
  }, { passive: true });
  stage.addEventListener('touchmove', e => {
    if (!drag) return;
    const t = e.touches[0], dy = drag.y - t.clientY;
    if (!drag.on) {
      if (Math.abs(dy) < 10) return;
      drag.on = true; drag.y = t.clientY;
      clearTimeout(uiT); ind[drag.k].classList.add('on');
      return;
    }
    e.preventDefault();
    const v = Math.max(0, Math.min(1, drag.v + (drag.y - t.clientY) / (drag.h * 0.8)));
    try { if (drag.k === 'L') { if (A.setBright) A.setBright(v); } else if (A.setVol) A.setVol(v); else video.volume = v; } catch (x) {}
    paint(drag.k, v);
  }, { passive: false });
  const endDrag = () => {
    if (!drag) return;
    if (drag.on) {
      const d = ind[drag.k]; dragEnd = Date.now();
      setTimeout(() => d.classList.remove('on'), 1000);
      if (!stage.classList.contains('hide-ui')) showUI();
    }
    drag = null;
  };
  stage.addEventListener('touchend', endDrag); stage.addEventListener('touchcancel', endDrag);

  // um toque: mostra ou esconde os botões
  stage.addEventListener('click', e => {
    if (locked || !current || Date.now() - dragEnd < 400) return;
    if (e.target.closest('button, input, .seek, #guide, .fitmenu, .toast')) return;
    if (stage.classList.contains('hide-ui')) showUI();
    else if (!video.paused) { clearTimeout(uiT); stage.classList.add('hide-ui'); }
    else showUI();
  });

  // barra de tempo: tocar e arrastar com o dedo (o tempo aparece em cima do dedo e pula ao soltar)
  const sk = $('seek');
  let sdrag = null;
  const skFrac = t => { const r = sk.getBoundingClientRect(); return Math.max(0, Math.min(1, (t.clientX - r.left) / r.width)); };
  function skPaint(f) {
    $('sPlayed').style.width = f * 100 + '%'; $('sKnob').style.left = f * 100 + '%';
    const tip = $('sTip'); tip.textContent = fmtTime(f * video.duration); tip.style.left = f * 100 + '%';
  }
  sk.addEventListener('touchstart', e => {
    if (locked || isLiveNow() || !isFinite(video.duration)) return;
    e.preventDefault(); e.stopPropagation();
    sdrag = skFrac(e.touches[0]); sk.classList.add('mdrag'); clearTimeout(uiT); skPaint(sdrag);
  }, { passive: false });
  sk.addEventListener('touchmove', e => { if (sdrag === null) return; e.preventDefault(); sdrag = skFrac(e.touches[0]); skPaint(sdrag); }, { passive: false });
  const skEnd = () => {
    if (sdrag === null) return;
    if (isFinite(video.duration)) video.currentTime = sdrag * video.duration;
    sdrag = null; sk.classList.remove('mdrag'); showUI();
  };
  sk.addEventListener('touchend', skEnd); sk.addEventListener('touchcancel', skEnd);
  video.addEventListener('timeupdate', () => { if (sdrag !== null) skPaint(sdrag); });

  // cadeado (só em tela cheia)
  const lk = document.createElement('button');
  lk.id = 'mLock'; lk.setAttribute('aria-label', 'Travar tela'); lk.innerHTML = SV.lockOpen;
  stage.appendChild(lk);
  let askT = null;
  function ask() {
    stage.classList.add('mask');
    anim(lk, [{ transform: 'rotate(0)' }, { transform: 'rotate(-18deg)' }, { transform: 'rotate(15deg)' }, { transform: 'rotate(-12deg)' }, { transform: 'rotate(9deg)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(0)' }], 600);
    clearTimeout(askT); askT = setTimeout(() => stage.classList.remove('mask'), 2500);
  }
  function setLock(on) {
    locked = on;
    stage.classList.toggle('mlock', on);
    lk.innerHTML = on ? SV.lock : SV.lockOpen;
    lk.setAttribute('aria-label', on ? 'Destravar tela' : 'Travar tela');
    if (on) { closeGuide(); $('fitMenu').classList.remove('open'); ask(); }
    else { clearTimeout(askT); stage.classList.remove('mask'); pop(lk); showUI(); }
  }
  lk.addEventListener('click', e => { e.stopPropagation(); setLock(!locked); });
  // tela travada: qualquer toque só mostra o cadeado balançando
  ['click', 'touchstart'].forEach(ev => stage.addEventListener(ev, e => {
    if (!locked || e.target.closest('#mLock')) return;
    e.stopPropagation(); if (ev === 'click') e.preventDefault();
    if (ev === 'touchstart') ask();
  }, { capture: true, passive: false }));
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && locked) setLock(false); });

  // tela acesa só com vídeo tocando; avisa o Android para o giro e a janelinha
  function report() {
    const media = !!current && view === 'cat';
    const playing = media && !video.paused && !video.ended;
    try { if (A.keepOn) A.keepOn(playing); } catch (e) {}
    try { if (A.setState) A.setState(media, playing, video.videoWidth | 0, video.videoHeight | 0); } catch (e) {}
  }
  ['play', 'playing', 'pause', 'ended', 'emptied', 'loadedmetadata'].forEach(ev => video.addEventListener(ev, report));
  window.nsReport = report;
  const _stopAll = window.stopAll; window.stopAll = function () { _stopAll(); report(); };

  // girar o celular: deitado = tela cheia, em pé = sai (o Android só chama com a rotação automática ligada)
  window.nsRotate = function (land) {
    if (locked || !current || view !== 'cat') return;
    if (land && !document.fullscreenElement) { closeSheet(); toggleFull(); }
    else if (!land && document.fullscreenElement) document.exitFullscreen();
  };
  // janelinha (PiP): só o vídeo ocupa a janela
  window.nsPip = function (on) {
    root.classList.toggle('pip', !!on);
    if (on) { try { closeGuide(); } catch (e) {} $('fitMenu').classList.remove('open'); stage.classList.add('hide-ui'); }
    else showUI();
  };

  // ---------- botão "Categorias" ----------
  const chips = $('chips');
  const chipBar = document.createElement('div');
  chipBar.className = 'mchipbar';
  chipBar.innerHTML = '<button id="mcat" class="mcat"><svg class="ic" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg><span id="mcatLbl">Categorias</span></button>';
  chips.parentNode.insertBefore(chipBar, chips);
  chipBar.appendChild(chips);
  $('mcat').onclick = openSheet;

  const sheet = document.createElement('div');
  sheet.id = 'msheet';
  sheet.innerHTML = '<div class="msh-bg"></div><div class="msh"><div class="msh-h"><b>Categorias</b><button class="msh-x" aria-label="Fechar">✕</button></div>' +
    '<input class="msh-q" type="search" placeholder="Procurar categoria..."><div class="msh-l"></div></div>';
  document.body.appendChild(sheet);
  sheet.querySelector('.msh-bg').onclick = closeSheet;
  sheet.querySelector('.msh-x').onclick = closeSheet;
  const q = sheet.querySelector('.msh-q'), list = sheet.querySelector('.msh-l');
  function openSheet() {
    q.value = ''; paintSheet(); sheet.classList.add('open');
  }
  function closeSheet() { sheet.classList.remove('open'); }
  function paintSheet() {
    const f = plain(q.value).toLowerCase();
    list.innerHTML = '';
    chips.querySelectorAll('.cat').forEach(b => {
      const name = (b.title || b.querySelector('span').textContent).trim();
      if (f && !plain(name).toLowerCase().includes(f)) return;
      const small = b.querySelector('small');
      const it = document.createElement('button');
      it.className = 'msh-i' + (b.classList.contains('on') ? ' on' : '');
      it.innerHTML = `<span>${esc(name)}</span>` + (small ? `<small>${esc(small.textContent)}</small>` : '');
      it.onclick = () => { closeSheet(); $('search').value = ''; b.click(); b.scrollIntoView({ inline: 'center', block: 'nearest' }); sync(); };
      list.appendChild(it);
    });
    if (!list.children.length) list.innerHTML = '<div class="empty">Nenhuma categoria com esse nome.</div>';
  }
  q.addEventListener('input', paintSheet);
  chips.addEventListener('click', () => setTimeout(sync, 0));

  // botão Voltar do celular: fecha a lista de categorias primeiro
  window.nsMobBack = function () {
    if (locked) { ask(); return true; }
    if (sheet.classList.contains('open')) { closeSheet(); return true; }
    return false;
  };

  // ---------- Início estilo Netflix ----------
  const home = $('home');
  const rows = document.createElement('div');
  rows.id = 'mrows';
  const anchor = $('contWrap');
  home.insertBefore(rows, anchor);
  const bg = (c, name) => {
    const g = GRADS[hash(name || '') % GRADS.length];
    return (c && c.logo ? `url("${encodeURI(c.logo)}"),` : '') + `linear-gradient(160deg,${g})`;
  };
  function card(c, name, kind, onclick) {
    const b = document.createElement('button');
    b.className = 'mcard' + (kind === 'ch' ? ' ch' : '');
    b.style.backgroundImage = bg(c, name);
    b.innerHTML = (kind === 'ch' && !c.logo ? `<i>${esc((name || '?').trim()[0] || '?')}</i>` : '') + `<span>${esc(name)}</span>`;
    b.onclick = onclick;
    return b;
  }
  function section(title, items, more) {
    if (!items.length) return;
    const s = document.createElement('section');
    s.className = 'mrow';
    s.innerHTML = `<h3><span>${esc(title)}</span>${more ? '<a href="#">Ver tudo</a>' : ''}</h3>`;
    const sc = document.createElement('div'); sc.className = 'mscroll';
    items.forEach(x => sc.appendChild(x));
    s.appendChild(sc);
    if (more) s.querySelector('a').onclick = e => { e.preventDefault(); more(); };
    rows.appendChild(s);
  }
  const pickGroup = (type, re) => {
    const groups = [...new Set(items.filter(c => c.type === type && visible(c)).map(c => c.group))];
    return groups.find(g => re.test(plain(g))) || groups.sort(byName).reverse()[0];
  };
  function openGroup(t, g) { openTab(t); chip = g; fillChips(); renderList(); sync(); }
  function buildHome() {
    rows.innerHTML = '';
    if (!items.length) return;
    // destaque: o último que a pessoa estava assistindo
    const last = Object.entries(prog).sort((a, b) => b[1].at - a[1].at)[0];
    if (last) {
      const [url, p] = last;
      const h = document.createElement('div');
      h.className = 'mhero';
      h.style.backgroundImage = bg(p, p.series || p.name);
      h.innerHTML = `<small>CONTINUAR ASSISTINDO</small><b>${esc(p.type === 'series' ? p.series : p.name)}</b>` +
        `<p>${p.type === 'series' && p.season ? `Temporada ${p.season} · Episódio ${p.episode}` : 'Parou em ' + fmtTime(p.t)}</p><span class="mplay">▶ Continuar</span>`;
      h.onclick = () => resume(url, p);
      rows.appendChild(h);
    }
    // canais: os recentes primeiro
    const rec = recentItems();
    const lives = (rec.length ? rec : items.filter(c => c.type === 'live' && visible(c))).slice(0, 15);
    section(rec.length ? 'Canais assistidos recentemente' : 'Ao vivo', lives.map(c => card(c, c.name, 'ch', () => { openTab('live'); play(c); })), () => openTab('live'));
    // filmes: lançamentos
    const gm = pickGroup('movie', /lancamento/i);
    if (gm) section(shortNames([gm]).get(gm) || gm, items.filter(c => c.type === 'movie' && c.group === gm).slice(0, 15).map(c => card(c, c.name, 'poster', () => { openTab('movie'); play(c); })), () => openGroup('movie', gm));
    // séries
    const gs = pickGroup('series', /lancamento|novas|novidade/i);
    if (gs) {
      const seen = new Set(), list = [];
      items.forEach(c => { if (c.type === 'series' && c.group === gs && !seen.has(c.series) && list.length < 15) { seen.add(c.series); list.push(c); } });
      section(shortNames([gs]).get(gs) || gs, list.map(c => card(c, c.series, 'poster', () => { openTab('series'); openSeriesView(c.series); })), () => openGroup('series', gs));
    }
    // favoritos
    const fav = items.filter(c => favs.has(favKey(c)) && c.type !== 'series').slice(0, 15);
    if (fav.length) section('Seus favoritos', fav.map(c => card(c, c.name, c.type === 'live' ? 'ch' : 'poster', () => { openTab(c.type); play(c); })), () => openTab('fav'));
  }


  // ---------- entrar só com usuário e senha (servidor atmos fixo) ----------
  const SERVER = 'atmos';
  $('xtServer').value = SERVER;
  $('btnXt').addEventListener('click', () => { $('xtServer').value = SERVER; }, true);
  const accP = $('btnXt').closest('.card').querySelector('p');
  if (accP) accP.textContent = 'Entre com o usuário e a senha que a NS Stream te mandou.';
  const m3uCard = $('url').closest('.card'); if (m3uCard) m3uCard.style.display = 'none';
  const lg = document.createElement('div');
  lg.id = 'mlogin';
  lg.innerHTML = '<h2>ENTRAR COM SEU<br><b>ACESSO</b></h2><p>Digite o usuário e a senha que a NS Stream te mandou.</p>' +
    '<label for="mlUser">Usuário</label><input id="mlUser" type="text" autocomplete="off" autocapitalize="off" spellcheck="false">' +
    '<label for="mlPass">Senha</label><div class="mlpw"><input id="mlPass" type="password" autocomplete="off" autocapitalize="off"><button type="button" id="mlShow">Mostrar</button></div>' +
    '<button class="pri" id="mlGo">Entrar</button><div class="msg" id="mlMsg"></div>' +
    `<div class="mlwa">Não tem acesso? <a href="${waLink('new')}" target="_blank">Peça seu teste grátis</a></div>`;
  home.insertBefore(lg, home.querySelector('.top').nextSibling);
  $('mlShow').onclick = () => { const p = $('mlPass'); const sh = p.type === 'password'; p.type = sh ? 'text' : 'password'; $('mlShow').textContent = sh ? 'Ocultar' : 'Mostrar'; };
  $('mlGo').onclick = async () => {
    const user = $('mlUser').value.trim(), pass = $('mlPass').value;
    if (!user || !pass) { msg('mlMsg', 'Digite o usuário e a senha.', 'err'); return; }
    $('mlGo').disabled = true; msg('mlMsg', 'Entrando...');
    $('xtServer').value = SERVER; $('xtUser').value = user; $('xtPass').value = pass;
    const ok = await loginXtream({ server: SERVER, user, pass });
    $('mlGo').disabled = false;
    if (ok) { msg('mlMsg', ''); startView(); } else msg('mlMsg', $('xtMsg').textContent || 'Não foi possível entrar.', 'err');
  };
  $('mlPass').onkeydown = e => { if (e.key === 'Enter') $('mlGo').click(); };
  $('mlUser').onkeydown = e => { if (e.key === 'Enter') $('mlPass').focus(); };
  function syncLogin() { root.classList.toggle('mnolist', !items.length && !booting); }
  const _rh2 = window.renderHome; window.renderHome = function () { _rh2(); syncLogin(); };

  // primeira arrumação
  setTimeout(() => { sync(); if (view === 'home') buildHome(); syncLogin(); }, 0);
  setInterval(syncLogin, 1500);
})();
