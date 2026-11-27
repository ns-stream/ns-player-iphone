// Acesso a servidores Xtream Codes (player_api.php)
(function (root) {
  function normServer(s) {
    s = String(s || '').trim().replace(/\/+$/, '');
    if (s && !/^https?:\/\//i.test(s)) s = 'http://' + s;
    return s;
  }

  function api(cred, action, extra) {
    let u = `${cred.server}/player_api.php?username=${encodeURIComponent(cred.user)}&password=${encodeURIComponent(cred.pass)}`;
    if (action) u += '&action=' + action;
    if (extra) u += '&' + extra;
    return fetch(u).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }

  // Lê usuário/senha/servidor de um link get.php?username=...&password=...
  function fromM3UUrl(url) {
    try {
      const u = new URL(url);
      const user = u.searchParams.get('username'), pass = u.searchParams.get('password');
      if (!user || !pass) return null;
      return { server: u.origin, user, pass };
    } catch (e) { return null; }
  }

  async function accountInfo(cred) {
    const r = await api(cred);
    if (!r || !r.user_info || String(r.user_info.auth) === '0') throw new Error('Usuário ou senha incorretos');
    return r.user_info;
  }

  const arr = x => Array.isArray(x) ? x : (x && typeof x === 'object' ? Object.values(x) : []);

  async function loadAll(cred) {
    cred = { ...cred, server: normServer(cred.server) };
    const safe = p => p.catch(() => []);
    // conta e listas são pedidas ao mesmo tempo (mais rápido)
    // se o servidor recusar pedidos simultâneos, a conta é pedida de novo, sozinha
    const acc = accountInfo(cred).catch(async e => {
      if (/incorretos/.test(e.message)) throw e;
      await new Promise(r => setTimeout(r, 1500));
      return accountInfo(cred);
    });
    const [info, lc, ls, vc, vs, sc, ss] = await Promise.all([
      acc,
      safe(api(cred, 'get_live_categories')), safe(api(cred, 'get_live_streams')),
      safe(api(cred, 'get_vod_categories')), safe(api(cred, 'get_vod_streams')),
      safe(api(cred, 'get_series_categories')), safe(api(cred, 'get_series'))
    ]);
    const fmts = arr(info.allowed_output_formats);
    const liveExt = !fmts.length || fmts.includes('ts') ? 'ts' : 'm3u8';
    const base = `${cred.server}`, up = `${encodeURIComponent(cred.user)}/${encodeURIComponent(cred.pass)}`;
    const catMap = list => { const m = {}; arr(list).forEach(c => m[c.category_id] = c.category_name); return m; };
    const L = catMap(lc), V = catMap(vc), S = catMap(sc);
    const items = [];
    arr(ls).forEach(s => items.push({ type: 'live', name: s.name || 'Canal', logo: s.stream_icon || '', group: L[s.category_id] || 'Sem categoria',
      id: s.epg_channel_id || '', sid: s.stream_id, url: `${base}/live/${up}/${s.stream_id}.${liveExt}` }));
    arr(vs).forEach(s => items.push({ type: 'movie', name: s.name || 'Filme', logo: s.stream_icon || '', group: V[s.category_id] || 'Sem categoria',
      url: `${base}/movie/${up}/${s.stream_id}.${s.container_extension || 'mp4'}` }));
    arr(ss).forEach(s => items.push({ type: 'series', ph: true, xtId: s.series_id, series: s.name || 'Série', name: s.name || 'Série',
      logo: s.cover || '', group: S[s.category_id] || 'Sem categoria', url: 'xtseries:' + s.series_id }));
    return { info, items, cred };
  }

  async function seriesEpisodes(cred, ph) {
    const r = await api(cred, 'get_series_info', 'series_id=' + encodeURIComponent(ph.xtId));
    const up = `${encodeURIComponent(cred.user)}/${encodeURIComponent(cred.pass)}`;
    const eps = [];
    const groups = r && r.episodes ? r.episodes : {};
    Object.keys(groups).forEach(season => arr(groups[season]).forEach(e => eps.push({
      type: 'series', series: ph.series, group: ph.group,
      season: +(e.season || season) || 1, episode: +e.episode_num || 0,
      name: e.title || `${ph.series} T${season} E${e.episode_num}`,
      logo: (e.info && e.info.movie_image) || ph.logo,
      url: `${cred.server}/series/${up}/${e.id}.${e.container_extension || 'mp4'}`
    })));
    return eps;
  }

  // Programação (EPG) curta de um canal: agora e a seguir
  const b64 = t => { try { return decodeURIComponent(escape(atob(t || ''))); } catch (e) { return t || ''; } };
  async function shortEpg(cred, sid, limit = 4) {
    const r = await api(cred, 'get_short_epg', 'stream_id=' + encodeURIComponent(sid) + '&limit=' + limit);
    return arr(r && r.epg_listings).map(e => ({
      title: b64(e.title), start: +e.start_timestamp * 1000, end: +e.stop_timestamp * 1000
    })).filter(e => e.title && e.start && e.end).sort((a, b) => a.start - b.start);
  }

  const XT = { normServer, fromM3UUrl, accountInfo, loadAll, seriesEpisodes, shortEpg };
  if (typeof module !== 'undefined' && module.exports) module.exports = XT;
  else root.XT = XT;
})(this);
