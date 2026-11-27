// ===== NS Player iPhone: site + intermediário no mesmo endereço (Cloudflare Pages) =====
// O app fica num site https e o servidor IPTV é http. O iPhone bloqueia essa mistura,
// então o app pede tudo a /p/... deste mesmo site, que busca no servidor.
// Ex.: https://nsplayer.pages.dev/p/http/servidor:porta/caminho?...
// Qualquer outro endereço devolve os arquivos do app normalmente.
const UA = 'VLC/3.0.20 LibVLC/3.0.20';

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/diag/')) return diag(url);           // teste: mostra o que o servidor responde
    if (!url.pathname.startsWith('/p/')) return env.ASSETS.fetch(req);   // arquivos do app
    if (req.method === 'OPTIONS') return cors(new Response(null, { status: 204 }), req);

    // só aceita pedidos feitos pelo próprio app (o player de vídeo do iPhone às vezes não manda origem)
    const from = req.headers.get('Origin') || req.headers.get('Referer') || '';
    if (from && !from.startsWith(url.origin)) return new Response('Proibido', { status: 403 });

    const m = url.pathname.match(/^\/p\/(https?)\/([^/]+)(\/.*)?$/);
    if (!m) return new Response('Endereço inválido', { status: 400 });
    const target = m[1] + '://' + m[2] + (m[3] || '/') + url.search;

    const h = new Headers({ 'User-Agent': UA, 'Accept': '*/*' });
    const range = req.headers.get('Range');
    if (range) h.set('Range', range);

    let r;
    try {
      // lista do ao vivo (.m3u8) nunca pode vir guardada da Cloudflare, senão o canal congela
      const isPl = /\.m3u8?$/i.test(m[3] || '');
      r = await fetch(target, { method: req.method === 'HEAD' ? 'HEAD' : 'GET', headers: h, redirect: 'follow', cf: isPl ? { cacheTtl: -1, cacheEverything: false } : undefined });
    } catch (e) {
      return cors(new Response('Servidor não respondeu', { status: 502 }), req);
    }
    const finalUrl = r.url || target;
    const ct = r.headers.get('content-type') || '';
    const isList = /mpegurl/i.test(ct) || /\.m3u8$/i.test(new URL(finalUrl).pathname);

    if (isList && r.ok) {
      const text = await r.text();
      // lista de canais (M3U comum): devolve sem mexer
      if (!/#EXT-X-(TARGETDURATION|STREAM-INF|MEDIA-SEQUENCE|MEDIA:)/.test(text)) {
        const hh = new Headers({ 'Content-Type': ct || 'audio/x-mpegurl', 'Cache-Control': 'no-cache' });
        return cors(new Response(text, { status: 200, headers: hh }), req);
      }
      // lista de pedaços do vídeo (HLS): reescreve os endereços para passarem por aqui também
      const base = url.origin;
      const out = text.split('\n').map(line => {
        const t = line.trim();
        if (!t) return line;
        if (t.startsWith('#')) return line.replace(/URI="([^"]+)"/g, (_, u) => 'URI="' + via(base, u, finalUrl) + '"');
        return via(base, t, finalUrl);
      }).join('\n');
      const hh = new Headers({ 'Content-Type': 'application/vnd.apple.mpegurl', 'Cache-Control': 'no-cache' });
      return cors(new Response(out, { status: 200, headers: hh }), req);
    }

    const hh = new Headers();
    ['content-type', 'content-length', 'content-range', 'accept-ranges', 'last-modified', 'etag'].forEach(k => {
      const v = r.headers.get(k); if (v) hh.set(k, v);
    });
    if (/^image\//i.test(ct)) hh.set('Cache-Control', 'public, max-age=86400');   // logos: guarda por 1 dia
    // o iPhone só toca filme se souber que é vídeo e se puder pular partes
    const ext = (new URL(finalUrl).pathname.match(/\.([a-z0-9]{2,4})$/i) || [])[1] || (url.pathname.match(/\.([a-z0-9]{2,4})$/i) || [])[1] || '';
    const VT = { mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', mkv: 'video/x-matroska', ts: 'video/mp2t' };
    if (VT[ext.toLowerCase()] && (!ct || /octet-stream|text\/|plain/i.test(ct))) hh.set('content-type', VT[ext.toLowerCase()]);
    if (VT[ext.toLowerCase()] && !hh.get('accept-ranges')) hh.set('accept-ranges', 'bytes');
    return cors(new Response(r.body, { status: r.status, headers: hh }), req);
  }
};

// /diag/http/servidor:porta/caminho -> resumo do que o servidor responde (senha escondida)
async function diag(url) {
  const m = url.pathname.match(/^\/diag\/(https?)\/([^/]+)(\/.*)?$/);
  if (!m) return new Response('use /diag/http/servidor/caminho');
  const target = m[1] + '://' + m[2] + (m[3] || '/') + url.search;
  const hide = t => String(t).replace(/\/(movie|series|live)\/([^/]+)\/([^/]+)\//g, '/$1/***/***/').replace(/(password|username)=[^&]+/g, '$1=***');
  const out = [];
  try {
    const r = await fetch(target, { headers: { 'User-Agent': UA, 'Range': 'bytes=0-1' }, redirect: 'follow' });
    out.push('Status: ' + r.status, 'Endereço final: ' + hide(r.url || target));
    ['content-type', 'content-length', 'content-range', 'accept-ranges'].forEach(k => out.push(k + ': ' + (r.headers.get(k) || '-')));
    try { r.body && r.body.cancel(); } catch (e) {}
  } catch (e) { out.push('Erro: ' + e.message); }
  return new Response(out.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

function via(base, u, rel) {
  const x = new URL(u, rel);
  return base + '/p/' + x.protocol.replace(':', '') + '/' + x.host + x.pathname + x.search;
}

function cors(res, req) {
  res.headers.set('Access-Control-Allow-Origin', new URL(req.url).origin);
  res.headers.set('Access-Control-Allow-Methods', 'GET, HEAD, POST, OPTIONS');
  res.headers.set('Access-Control-Allow-Headers', '*');
  res.headers.set('Access-Control-Expose-Headers', 'Content-Length, Content-Range, Accept-Ranges');
  return res;
}
