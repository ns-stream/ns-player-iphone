// ===== NS Player para TV Box / Smart TV =====
// Ponte com o Android e navegação pelo controle remoto (setas, OK e Voltar).
// Só faz alguma coisa quando o app roda dentro do NS Player para Android.
(function () {
  const A = window.NSAndroid;
  if (!A) return;
  const TV = !A.isTv || A.isTv();          // TV Box / Smart TV (controle remoto) ou celular (toque)
  document.documentElement.classList.add(TV ? 'tv' : 'mob');

  // ---------- aparelho ----------
  window.nsDevice = {
    info: async () => { try { return JSON.parse(A.info()); } catch (e) { return {}; } },
    encrypt: async t => t,
    decrypt: async t => t,
    onUpdate: () => {},
    installUpdate: () => {}
  };

  // ---------- tela cheia (o app já ocupa a TV inteira; o player só cresce) ----------
  let fsEl = null;
  Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => fsEl });
  const fsChanged = () => document.dispatchEvent(new Event('fullscreenchange'));
  Element.prototype.requestFullscreen = function () {
    if (fsEl) fsEl.classList.remove('fake-full');
    fsEl = this; this.classList.add('fake-full'); fsChanged();
    try { if (A.setFull) A.setFull(true); } catch (e) {}
    try { showUI(); } catch (e) {}
    return Promise.resolve();
  };
  document.exitFullscreen = function () {
    if (fsEl) { fsEl.classList.remove('fake-full'); fsEl = null; fsChanged(); try { if (A.setFull) A.setFull(false); } catch (e) {} if (TV) setTimeout(focusDefault, 50); }
    return Promise.resolve();
  };

  // ---------- aviso rápido ----------
  let tT;
  function tvToast(msg) {
    let t = document.getElementById('tvToast');
    if (!t) { t = document.createElement('div'); t.id = 'tvToast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(tT); tT = setTimeout(() => t.classList.remove('show'), 2200);
  }

  // ---------- navegação pelas setas ----------
  const SEL = 'button, a[href], input, select, li, .tile, .cover, .cat, .stage, [data-open], [data-go], [data-tab]';
  const GROUPS = '#list, #chips, .side, .tiles, #contRow, .seasonbar, .cbar, .tb, .top, .devbar, .cfgbody, .lh, .fitmenu';
  const group = el => el.closest(GROUPS);
  function isVisible(el) {
    if (!el || el.disabled) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    if (r.bottom < -2000 || r.top > innerHeight + 2000) return false;
    for (let p = el; p && p !== document.body; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false;
    }
    return true;
  }
  function scope() {
    const po = window.nsProfScope && window.nsProfScope();   // tela de perfis aberta
    if (po) return po;
    const fm = document.getElementById('fitMenu');
    if (fm && fm.classList.contains('open')) return fm;
    if (fsEl) return fsEl;
    return document.getElementById(view) || document.body;
  }
  function focusEl(el) {
    if (!el) return;
    if (el.tabIndex < 0 && !/^(BUTTON|A|INPUT|SELECT)$/.test(el.tagName)) el.tabIndex = -1;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function focusDefault() {
    const root = scope();
    const pick = view === 'cat'
      ? (root.querySelector('#list li.on') || root.querySelector('#list li') || root.querySelector('.cat.on') || root.querySelector('.nav.on'))
      : view === 'home' ? root.querySelector('.tile') : null;
    focusEl(pick && isVisible(pick) ? pick : [...root.querySelectorAll(SEL)].find(isVisible));
  }
  window.nsFocus = focusDefault;
  function gap(a1, a2, b1, b2) { return a2 < b1 ? b1 - a2 : b2 < a1 ? a1 - b2 : 0; }
  function move(dir) {
    const cur = document.activeElement;
    const root = scope();
    if (!cur || cur === document.body || !root.contains(cur) || !isVisible(cur)) { focusDefault(); return; }
    const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bs = Infinity;
    for (const el of root.querySelectorAll(SEL)) {
      if (el === cur || el.contains(cur) || !isVisible(el)) continue;
      const b = el.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2;
      let main, cross;
      if (dir === 'up') { if (!(by < ay - 2 && b.top < a.top - 2)) continue; main = Math.max(0, a.top - b.bottom); cross = gap(a.left, a.right, b.left, b.right); }
      else if (dir === 'down') { if (!(by > ay + 2 && b.bottom > a.bottom + 2)) continue; main = Math.max(0, b.top - a.bottom); cross = gap(a.left, a.right, b.left, b.right); }
      else if (dir === 'left') { if (!(bx < ax - 2 && b.left < a.left - 2)) continue; main = Math.max(0, a.left - b.right); cross = gap(a.top, a.bottom, b.top, b.bottom); }
      else { if (!(bx > ax + 2 && b.right > a.right + 2)) continue; main = Math.max(0, b.left - a.right); cross = gap(a.top, a.bottom, b.top, b.bottom); }
      let s = main + cross * 4 + (dir === 'up' || dir === 'down' ? Math.abs(bx - ax) : Math.abs(by - ay)) * 0.05;
      if ((dir === 'up' || dir === 'down') && group(el) !== group(cur)) s += 5000;   // sobe/desce dentro da mesma coluna
      if (el.classList.contains('stage') && dir !== 'right' && dir !== 'left') s += 5000;
      if (s < bs) { bs = s; best = el; }
    }
    if (best) focusEl(best);
    else if (dir === 'down' || dir === 'up') {   // fim da parte desenhada da lista: rola para desenhar mais
      const ul = cur.closest('ul, .cats, .items');
      if (ul) { ul.scrollTop += dir === 'down' ? 300 : -300; setTimeout(() => move(dir), 60); }
    }
  }

  // ---------- teclas do controle ----------
  const DIRS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  if (TV) window.addEventListener('keydown', e => {
    const k = e.key;
    let guide = false; try { guide = guideOpen(); } catch (x) {}
    if (guide) return;                                   // o guia de canais já tem as setas dele

    // player em tela cheia
    if (fsEl) {
      const live = current && current.type === 'live';
      const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
      if (k === 'ArrowUp' || k === 'ArrowDown') { stop(); if (live) zap(k === 'ArrowUp' ? -1 : 1); else showUI(); return; }
      if (k === 'ArrowLeft' || k === 'ArrowRight') {
        stop();
        if (live && k === 'ArrowRight' && curDelay() >= 1000) { goLive(); showUI(); }   // atrasado: volta para o ao vivo
        else if (live) openGuide(); else skip(k === 'ArrowLeft' ? -10 : 10);
        return;
      }
      if (k === 'Enter') { stop(); if (live && !video.paused) openGuide(); else { togglePlay(); showUI(); } return; }
      return;
    }

    const el = document.activeElement;
    const typing = el && (el.tagName === 'INPUT' && !/^(button|checkbox|radio|range|file)$/.test(el.type) || el.tagName === 'TEXTAREA');
    if (DIRS[k]) {
      if (typing && (k === 'ArrowLeft' || k === 'ArrowRight')) return;
      e.preventDefault(); e.stopImmediatePropagation();
      move(DIRS[k]);
      return;
    }
    if (k === 'Enter' && el && el !== document.body) {
      // OK no canal/episódio que já está passando: abre em tela cheia
      if (el.classList.contains('stage')) { e.preventDefault(); e.stopImmediatePropagation(); if (current) toggleFull(); return; }
      if (el.tagName === 'LI' && el._c && current && el._c.url === current.url) { e.preventDefault(); e.stopImmediatePropagation(); toggleFull(); return; }
      if (!/^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) { e.preventDefault(); e.stopImmediatePropagation(); el.click(); }
    }
  }, true);

  // 1º OK no canal: toca no player pequeno. 2º OK no mesmo canal: tela cheia (feito no Enter acima).

  // ---------- botão Voltar do controle ----------
  let lastBack = 0;
  window.nsBack = function () {
    try {
      if (window.nsProfBack && window.nsProfBack()) return '1';
      if (window.nsMobBack && window.nsMobBack()) return '1';
      if (guideOpen()) { closeGuide(); return '1'; }
      const fm = document.getElementById('fitMenu');
      if (fm && fm.classList.contains('open')) { fm.classList.remove('open'); return '1'; }
      if (fsEl) { document.exitFullscreen(); return '1'; }
      if (theater) { setTheater(false); return '1'; }
      if (view === 'cat' && openSeries) { document.getElementById('back').click(); if (TV) setTimeout(focusDefault, 50); return '1'; }
      if (view !== 'home') { stopAll(); go('home'); if (TV) setTimeout(focusDefault, 50); return '1'; }
    } catch (e) {}
    if (Date.now() - lastBack < 2500) return '0';
    lastBack = Date.now(); tvToast('Aperte Voltar de novo para sair');
    return '1';
  };

  // teclas especiais (CH+, CH-, play/pause) e app indo para segundo plano
  window.nsKey = function (k) {
    try {
      if (k === 'chup') zap(-1);
      else if (k === 'chdown') zap(1);
      else if (k === 'pp') { togglePlay(); showUI(); }
    } catch (e) {}
  };
  window.nsPause = function () { try { if (current && !video.paused) video.pause(); } catch (e) {} };

  // primeiro foco quando o app abre
  if (TV) window.addEventListener('load', () => setTimeout(focusDefault, 3000));
  if (TV) document.addEventListener('click', () => setTimeout(() => { if (!document.activeElement || document.activeElement === document.body) focusDefault(); }, 80), true);
})();
