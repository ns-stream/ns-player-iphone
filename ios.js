// ===== NS Player para iPhone (app web: Safari > Compartilhar > Adicionar à Tela de Início) =====
// Faz o papel que no Android é do app nativo e resolve as travas do iPhone:
//  - canais ao vivo vão no formato HLS (.m3u8), o único que o iPhone toca;
//  - o servidor IPTV é "http" e o app é "https": tudo passa pelo intermediário (Cloudflare);
//  - tela acesa enquanto toca, girar o celular para tela cheia e Picture-in-Picture.
(function () {
  // O intermediário fica no próprio site (Cloudflare Pages, arquivo _worker.js): nada para configurar.
  window.NS_PROXY = location.origin;

  window.NS_IOS = true;
  const VERSAO = '1.0.0';
  document.documentElement.classList.add('ios');
  const standalone = window.navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  if (standalone) document.documentElement.classList.add('standalone');

  // Correção do iPhone (iOS 17/26): depois que o teclado fecha, o app instalado às vezes
  // "encolhe" e deixa uma faixa vazia embaixo da barra de abas. Força o iPhone a recalcular.
  if (standalone) {
    const fixView = () => {
      window.scrollTo(0, 0);
      const h = document.documentElement;
      h.style.height = (window.innerHeight + 1) + 'px';
      requestAnimationFrame(() => { h.style.height = ''; window.scrollTo(0, 0); });
    };
    document.addEventListener('focusout', () => setTimeout(fixView, 120));
    if (window.visualViewport) visualViewport.addEventListener('resize', () => {
      if (!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) setTimeout(fixView, 60);
    });
    window.addEventListener('pageshow', fixView);
  }

  // ---------- intermediário (proxy) ----------
  const PX = () => String(window.NS_PROXY || '').replace(/\/$/, '');
  const proxyOn = () => /^https:\/\//.test(PX());
  const DIRECT = [location.host, 'ns-stream.github.io', 'supabase.co', 'cdn.jsdelivr.net'];
  function needsProxy(url) {
    if (!proxyOn()) return false;
    let u; try { u = new URL(url, location.href); } catch (e) { return false; }
    if (!/^https?:$/.test(u.protocol)) return false;
    if (DIRECT.some(h => u.host === h || u.host.endsWith('.' + h))) return false;
    if (url.startsWith(PX())) return false;
    return true;   // servidor IPTV: http (bloqueado pelo iPhone) ou sem permissão para sites
  }
  function px(url) {
    const u = new URL(url, location.href);
    return PX() + '/p/' + u.protocol.replace(':', '') + '/' + u.host + u.pathname + u.search;
  }
  window.nsProxyUrl = url => (needsProxy(url) ? px(url) : url);

  const of = window.fetch.bind(window);
  window.fetch = function (input, init) {
    try {
      const url = typeof input === 'string' ? input : input && input.url;
      if (url && needsProxy(url)) input = px(url);
    } catch (e) {}
    return of(input, init);
  };

  // logos dos canais/filmes (endereços http): também pelo intermediário
  const fixImg = img => { try { const s = img.getAttribute('src'); if (s && /^http:\/\//i.test(s) && needsProxy(s)) img.setAttribute('src', px(s)); } catch (e) {} };
  new MutationObserver(ms => ms.forEach(m => {
    if (m.type === 'attributes') { if (m.target.tagName === 'IMG') fixImg(m.target); return; }
    m.addedNodes.forEach(n => { if (n.nodeType !== 1) return; if (n.tagName === 'IMG') fixImg(n); else n.querySelectorAll && n.querySelectorAll('img').forEach(fixImg); });
  })).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] });

  // ---------- ponte no mesmo formato do Android (tv.js e mobile.js usam) ----------
  let lock = null;
  async function keepOn(on) {
    try {
      if (on && !lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); }
      else if (!on && lock) { await lock.release(); lock = null; }
    } catch (e) { lock = null; }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && window.nsReport) window.nsReport(); });
  window.NSAndroid = {
    isTv: () => false,
    info: () => JSON.stringify({ mac: '', version: VERSAO, computer: 'iPhone' }),
    keepOn: keepOn,
    setState: () => {},
    setFull: () => {},
    openUrl: u => { window.open(u, '_blank'); },
    exit: () => {}
  };

  // ---------- canais ao vivo em HLS ----------
  try { if (localStorage.getItem('ns_fmt') !== 'hls') localStorage.setItem('ns_fmt', 'hls'); } catch (e) {}
  // o player do próprio iPhone já segura o ao vivo sozinho; o "modo estável" do Android
  // pausava e soltava o vídeo e causava as travadas
  try { localStorage.setItem('ns_mode', 'fast'); } catch (e) {}
  function liveToHls(url) {
    try {
      const u = new URL(url);
      if (/\.m3u8$/i.test(u.pathname)) return url;
      let m = u.pathname.match(/^\/live\/([^/]+)\/([^/]+)\/([^/.]+)(\.ts)?$/i);
      if (!m) m = u.pathname.match(/^\/([^/]+)\/([^/]+)\/(\d+)(\.ts)?$/i);   // formato curto do Xtream: /usuario/senha/123
      if (m) { u.pathname = '/live/' + m[1] + '/' + m[2] + '/' + m[3] + '.m3u8'; return u.toString(); }
      if (/\.ts$/i.test(u.pathname)) { u.pathname = u.pathname.replace(/\.ts$/i, '.m3u8'); return u.toString(); }
    } catch (e) {}
    return url;
  }
  window.addEventListener('DOMContentLoaded', () => {
    // playUrl é do app.js: aqui ele passa a devolver o endereço que o iPhone consegue tocar
    if (typeof playUrl === 'function') {
      const orig = playUrl;
      window.playUrl = function (c) {
        let u = orig(c);
        if (c && c.type === 'live') u = liveToHls(u);
        return window.nsProxyUrl(u);
      };
    }
    const v = document.getElementById('video');
    if (v) {
      // filme/série que o iPhone não consegue abrir: explica o motivo e mostra o teste do servidor
      const vodDiag = async why => {
        try {
          if (!current || current.type === 'live' || current._diag) return;
          const c = current; c._diag = true;
          const raw = String(c.url);
          const ext = (raw.split('?')[0].match(/\.([a-z0-9]{2,4})$/i) || [])[1] || '';
          if (/^(mkv|avi|wmv|flv)$/i.test(ext)) return status('Este título está em formato ' + ext.toUpperCase() + ', que o iPhone não reproduz.', 'err');
          status('Não abriu (' + why + '). Testando o servidor...', 'err');
          const u = new URL(raw);
          const r = await of(PX() + '/diag/' + u.protocol.replace(':', '') + '/' + u.host + u.pathname + u.search);
          const t = (await r.text()).split('\n').join(' | ');
          if (current === c) status('Não abriu (' + why + ', ' + (ext || 'sem extensão') + '). ' + t, 'err');
        } catch (e) {}
      };
      v.addEventListener('error', () => vodDiag('erro ' + ((v.error && v.error.code) || '?')));
      v.addEventListener('loadstart', () => {
        const c = current;
        if (!c || c.type === 'live') return;
        setTimeout(() => { if (current === c && v.readyState < 2 && v.currentTime < 0.5) vodDiag('não carregou em 20 s'); }, 20000);
      });
      v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
      v.removeAttribute('disablepictureinpicture');
      v.setAttribute('x-webkit-airplay', 'allow');
      // Picture-in-Picture: botão na barra do player
      const can = v.webkitSupportsPresentationMode && v.webkitSupportsPresentationMode('picture-in-picture');
      const bar = document.querySelector('.cbar'), full = document.getElementById('btnFull');
      if (can && bar) {
        const b = document.createElement('button');
        b.className = 'cb'; b.id = 'btnPip'; b.title = 'Janelinha (Picture-in-Picture)';
        b.innerHTML = '<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><rect x="12" y="11" width="8" height="7" rx="1" fill="currentColor"/></svg>';
        b.onclick = e => {
          e.stopPropagation();
          try { v.webkitSetPresentationMode(v.webkitPresentationMode === 'picture-in-picture' ? 'inline' : 'picture-in-picture'); } catch (x) {}
        };
        bar.insertBefore(b, full || null);
      }
    }
    // girar o celular: deitado = tela cheia, em pé = sai (com a rotação travada o iPhone não gira)
    const mq = matchMedia('(orientation: landscape)');
    const onRot = () => { try { window.nsRotate && window.nsRotate(mq.matches); } catch (e) {} };
    if (mq.addEventListener) mq.addEventListener('change', onRot); else if (mq.addListener) mq.addListener(onRot);

    // aviso para instalar (quando aberto no Safari, fora da Tela de Início)
    if (!standalone) {
      let off = false; try { off = sessionStorage.getItem('ns_inst') === '1'; } catch (e) {}
      if (!off) {
        const d = document.createElement('div'); d.id = 'iosInstall';
        d.innerHTML = '<img src="img/apple-touch-icon.png" alt=""><div><b>Instale o NS Player</b><span>Toque em <svg viewBox="0 0 24 24"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg> <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>.</span></div><button aria-label="Fechar">✕</button>';
        d.querySelector('button').onclick = () => { d.remove(); try { sessionStorage.setItem('ns_inst', '1'); } catch (e) {} };
        document.body.appendChild(d);
      }
    }
    if (!proxyOn()) console.warn('NS Player iPhone: abra pelo endereço https da Cloudflare');
  });
})();
