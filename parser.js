// Leitor de listas M3U / M3U8 (formato #EXTM3U com #EXTINF)
(function (root) {
  function attr(line, name) {
    const m = line.match(new RegExp(name + '="([^"]*)"', 'i'));
    return m ? m[1].trim() : '';
  }

  function parseM3U(text) {
    const lines = String(text).replace(/^﻿/, '').split(/\r?\n/);
    const channels = [];
    let cur = null;
    for (let raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      if (line.toUpperCase().startsWith('#EXTINF')) {
        // nome = tudo após a última vírgula fora de aspas
        let inQ = false, cut = -1;
        for (let i = 0; i < line.length; i++) {
          if (line[i] === '"') inQ = !inQ;
          else if (line[i] === ',' && !inQ) cut = i;
        }
        const name = cut >= 0 ? line.slice(cut + 1).trim() : '';
        cur = {
          name: name || attr(line, 'tvg-name') || 'Sem nome',
          logo: attr(line, 'tvg-logo'),
          group: attr(line, 'group-title') || 'Sem categoria',
          id: attr(line, 'tvg-id')
        };
      } else if (line.toUpperCase().startsWith('#EXTGRP:')) {
        if (cur) cur.group = line.slice(8).trim() || cur.group;
      } else if (line.startsWith('#')) {
        continue; // outras diretivas (#EXTVLCOPT etc.)
      } else {
        const ch = cur || { name: line.split('/').pop() || line, logo: '', group: 'Sem categoria', id: '' };
        ch.url = line;
        channels.push(ch);
        cur = null;
      }
    }
    return channels;
  }

  // Separa em ao vivo / filme / série (pela URL do Xtream ou pela categoria/nome)
  const EP = /^(.*?)[\s\-_.|:]*S(\d{1,2})\s*[\.\-_ ]?E(\d{1,4})\b/i;
  function classify(ch) {
    const u = ch.url.toLowerCase(), g = (ch.group || '').toLowerCase();
    if (/\/series\//.test(u) || EP.test(ch.name) || /s[ée]rie|series|temporada|novela/.test(g)) ch.type = 'series';
    else if (/\/movie\//.test(u) || /filme|movie|vod|cinema|lançamento/.test(g) || /\.(mp4|mkv|avi)(\?|$)/.test(u)) ch.type = 'movie';
    else ch.type = 'live';
    if (ch.type === 'series') {
      const m = ch.name.match(EP);
      ch.series = m ? (m[1].trim() || ch.name) : ch.name;
      ch.season = m ? +m[2] : 1;
      ch.episode = m ? +m[3] : 0;
    }
    return ch;
  }

  function parseAll(text) { return parseM3U(text).map(classify); }

  if (typeof module !== 'undefined' && module.exports) module.exports = { parseM3U, parseAll };
  else { root.parseM3U = parseM3U; root.parseAll = parseAll; }
})(this);
