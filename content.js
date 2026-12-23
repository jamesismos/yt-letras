'use strict';

(() => {
  const HOST_ID = 'letras-livres-youtube';
  let host;
  let queryVideo = '';
  let results = [];
  let lyricsVisible = true;
  let requestId = 0;
  let alternateTitleMatch = null;

  const normalize = value => (value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const titleNow = () => document.querySelector('h1.ytd-watch-metadata yt-formatted-string')?.textContent?.trim()
    || document.querySelector('h1.ytd-watch-metadata')?.textContent?.trim()
    || document.title.replace(/\s*-\s*YouTube\s*$/i, '').trim();
  const artistNow = () => document.querySelector('#channel-name a, ytd-channel-name a, #owner #channel-name a')?.textContent?.trim() || '';
  const videoNow = () => new URL(location.href).searchParams.get('v') || location.pathname;

  function ensurePanel() {
    const theater = document.querySelector('ytd-watch-flexy[theater]');
    const target = theater
      ? document.querySelector('#primary-inner #below') || document.querySelector('#primary-inner')
      : document.querySelector('#secondary-inner') || document.querySelector('#secondary');
    if (!target) return false;
    if (!host) {
      host = document.createElement('div');
      host.id = HOST_ID;
      const shadow = host.attachShadow({ mode: 'open' });
      shadow.innerHTML = `
        <style>
          :host { display:block; width:100%; box-sizing:border-box; margin:12px 0; color:#f1f1f1; font:14px/1.5 Roboto,Arial,sans-serif; }
          * { box-sizing:border-box; }
          .panel { border:1px solid #3f3f3f; border-radius:12px; background:#181818; overflow:hidden; }
          header { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:12px 14px; border-bottom:1px solid #333; }
          .actions { display:flex; align-items:center; gap:8px; }
          h2 { margin:0; color:#f1f1f1; font-size:15px; font-weight:600; }
          button,select,input { color:#f1f1f1; background:#282828; border:1px solid #555; border-radius:8px; font:inherit; padding:7px 10px; }
          button { cursor:pointer; } button:hover,select:hover { background:#383838; }
          .body { padding:12px 14px 14px; }
          .search-fields { display:grid; grid-template-columns:1fr 1fr auto; gap:8px; margin-bottom:12px; align-items:end; }
          label { display:grid; gap:4px; color:#aaa; font-size:12px; min-width:0; }
          input { width:100%; min-width:0; }
          .meta { color:#aaa; font-size:12px; margin-bottom:9px; }
          .choose { width:100%; margin:0 0 12px; }
          .lyrics { white-space:pre-wrap; overflow-wrap:anywhere; max-height:440px; overflow:auto; color:#eee; }
          .translate-row { display:flex; gap:8px; align-items:end; margin-top:14px; }
          .translate-row label { flex:1; }
          .translated { border-top:1px solid #333; margin-top:12px; padding-top:12px; white-space:pre-wrap; overflow-wrap:anywhere; max-height:440px; overflow:auto; }
          .status { color:#bbb; margin:0; }
          [hidden] { display:none !important; }
          @media (max-width:600px) { .lyrics,.translated { max-height:300px; } .search-fields { grid-template-columns:1fr 1fr; } .search-fields button { grid-column:1/-1; } }
        </style>
        <section class="panel" aria-label="Letra da música">
          <header><h2>Letra</h2><div class="actions"><button class="settings" type="button">Configurações</button><button class="toggle" type="button" aria-expanded="true">Ocultar letra</button></div></header>
          <div class="body">
            <div class="search-fields"><label>Artista<input class="artist" autocomplete="off" placeholder="Nome do artista"></label><label>Música<input class="track" autocomplete="off" placeholder="Nome da música"></label><button class="search" type="button">Buscar letra</button></div>
            <p class="status" role="status" aria-live="polite">Reconhecendo a música…</p>
            <div class="content" hidden><div class="meta"></div><select class="choose" aria-label="Escolher versão da letra" hidden></select><div class="lyrics"></div>
              <div class="translate-row"><label>Traduzir de<select class="source" aria-label="Idioma de origem"><option value="en">Inglês</option><option value="es">Espanhol</option><option value="fr">Francês</option><option value="ja">Japonês</option><option value="ko">Coreano</option><option value="de">Alemão</option><option value="it">Italiano</option><option value="pt">Português</option></select></label><label>para<select class="target" aria-label="Idioma de destino"><option value="pt">Português</option><option value="en">Inglês</option><option value="es">Espanhol</option><option value="fr">Francês</option><option value="de">Alemão</option><option value="it">Italiano</option><option value="ja">Japonês</option><option value="ko">Coreano</option></select></label><button class="translate" type="button">Traduzir</button></div>
              <div class="translated" hidden></div>
            </div>
          </div>
        </section>`;
      const toggle = shadow.querySelector('.toggle');
      toggle.addEventListener('click', () => {
        lyricsVisible = !lyricsVisible;
        applyVisibility();
        chrome.storage.local.set({ lyricsPanelVisible: lyricsVisible });
      });
      shadow.querySelector('.settings').addEventListener('click', () => chrome.runtime.openOptionsPage());
      shadow.querySelector('.choose').addEventListener('change', event => showResult(Number(event.target.value)));
      shadow.querySelector('.search').addEventListener('click', () => searchLyrics());
      shadow.querySelector('.translate').addEventListener('click', () => translateSelectedLyrics());
      if (results.length) {
        const select = shadow.querySelector('.choose');
        select.replaceChildren(...results.map((item, index) => {
          const option = document.createElement('option');
          option.value = String(index);
          option.textContent = `${item.trackName || 'Música'} — ${item.artistName || 'Artista'}`;
          return option;
        }));
        select.hidden = results.length < 2;
        showResult(0);
      }
      chrome.storage.local.get(['source', 'target'], value => {
        for (const key of ['source', 'target']) {
          const select = shadow.querySelector(`.${key}`);
          if (value[key] && [...select.options].some(option => option.value === value[key])) select.value = value[key];
        }
      });
    }
    if (host.parentElement !== target) target.prepend(host);
    return true;
  }

  function applyVisibility() {
    if (!host) return;
    const shadow = host.shadowRoot;
    shadow.querySelector('.content').hidden = !lyricsVisible || !results.length;
    shadow.querySelector('.toggle').textContent = lyricsVisible ? 'Ocultar letra' : 'Exibir letra';
    shadow.querySelector('.toggle').setAttribute('aria-expanded', String(lyricsVisible));
  }

  function setStatus(message) {
    if (!host) return;
    host.shadowRoot.querySelector('.status').textContent = message;
  }

  function showResult(index) {
    const item = results[index];
    if (!item) return;
    const shadow = host.shadowRoot;
    shadow.querySelector('.meta').textContent = `${item.trackName || 'Música'} — ${item.artistName || 'Artista não identificado'}${item.albumName ? ` · ${item.albumName}` : ''}`;
    shadow.querySelector('.lyrics').textContent = item.plainLyrics;
    shadow.querySelector('.translated').textContent = '';
    shadow.querySelector('.translated').hidden = true;
    shadow.querySelector('.translate').disabled = false;
    shadow.querySelector('.content').hidden = !lyricsVisible;
    shadow.querySelector('.status').textContent = '';
  }

  function chunkText(text, limit = 450) {
    const parts = []; let part = '';
    for (const word of text.split(/(\s+)/)) {
      if (encodeURIComponent(word).length > limit) {
        if (part) parts.push(part);
        part = '';
        for (const char of word) {
          if (encodeURIComponent(part + char).length > limit) { parts.push(part); part = ''; }
          part += char;
        }
      } else if (encodeURIComponent(part + word).length > limit) { if (part) parts.push(part); part = word; }
      else part += word;
    }
    if (part) parts.push(part);
    return parts;
  }

  async function translateSelectedLyrics() {
    const item = results[Number(host.shadowRoot.querySelector('.choose').value) || 0] || results[0];
    if (!item?.plainLyrics) return;
    const shadow = host.shadowRoot;
    const button = shadow.querySelector('.translate');
    const target = shadow.querySelector('.target').value;
    button.disabled = true;
    shadow.querySelector('.translated').textContent = '';
    shadow.querySelector('.translated').hidden = true;
    setStatus('Lendo as preferências de tradução…');
    try {
      const prefs = await chrome.storage.local.get(['provider']);
      const source = shadow.querySelector('.source').value;
      const provider = prefs.provider || 'mymemory';
      if (source === target) throw new Error('Escolha um idioma de destino diferente do idioma de origem nas Configurações.');
      let translated = '';
      if (provider === 'libre') {
        const response = await fetch('http://127.0.0.1:5000/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: item.plainLyrics, source, target, format: 'text' }) });
        const data = await response.json();
        if (!response.ok || !data.translatedText) throw new Error(data.error || `erro ${response.status}`);
        translated = data.translatedText;
      } else {
        const chunks = chunkText(item.plainLyrics);
        for (let index = 0; index < chunks.length; index++) {
          setStatus(`Traduzindo trecho ${index + 1} de ${chunks.length}…`);
          const url = 'https://api.mymemory.translated.net/get?' + new URLSearchParams({ q: chunks[index], langpair: `${source}|${target}` });
          const response = await fetch(url); const data = await response.json();
          if (!response.ok || data.responseStatus !== 200 || !data.responseData?.translatedText) throw new Error(data.responseDetails || `erro ${response.status}`);
          translated += data.responseData.translatedText;
        }
      }
      shadow.querySelector('.translated').textContent = translated;
      shadow.querySelector('.translated').hidden = false;
      shadow.querySelector('.status').textContent = 'Tradução automática. Confira o sentido e a versão.';
      chrome.storage.local.set({ source, target });
    } catch (error) {
      setStatus(`Não foi possível traduzir: ${error.message}`);
    } finally { button.disabled = false; }
  }

  async function searchLyrics() {
    if (!ensurePanel()) return;
    const id = ++requestId;
    const alternateMatch = alternateTitleMatch;
    results = [];
    applyVisibility();
    const shadow = host.shadowRoot;
    const title = shadow.querySelector('.track').value.trim();
    const artist = shadow.querySelector('.artist').value.trim();
    if (!title) { setStatus('Informe o nome da música.'); return; }
    setStatus(`Buscando “${title}”${artist ? ` de ${artist}` : ''}…`);
    try {
      const fields = { track_name: title, ...(artist ? { artist_name: artist } : {}) };
      let response = await fetch(`https://lrclib.net/api/search?${new URLSearchParams(fields)}`);
      if (!response.ok) throw new Error(`LRCLIB respondeu ${response.status}`);
      let found = await response.json();
      if (!found.some(item => item.plainLyrics) && alternateMatch) {
        const alternate = await fetch(`https://lrclib.net/api/search?${new URLSearchParams(alternateMatch)}`);
        if (alternate.ok) found = await alternate.json();
      }
      if (!found.some(item => item.plainLyrics) && artist) {
        response = await fetch(`https://lrclib.net/api/search?${new URLSearchParams({ track_name: title })}`);
        if (response.ok) found = await response.json();
      }
      if (id !== requestId) return;
      const expected = [{ track_name: title, artist_name: artist }, ...(alternateMatch ? [alternateMatch] : [])];
      results = found.filter(item => item.plainLyrics).sort((a, b) => {
        const score = item => Math.max(...expected.map(pair => {
          const trackKey = normalize(pair.track_name);
          const artistKey = normalize(pair.artist_name);
          return (normalize(item.trackName) === trackKey ? 4 : normalize(item.trackName).includes(trackKey) ? 2 : 0)
            + (artistKey && normalize(item.artistName).includes(artistKey) ? 3 : 0);
        }));
        return score(b) - score(a);
      }).slice(0, 8);
      if (!results.length) { setStatus('Não encontrei uma letra para esta música.'); return; }
      const select = host.shadowRoot.querySelector('.choose');
      select.replaceChildren(...results.map((item, index) => {
        const option = document.createElement('option');
        option.value = String(index);
        option.textContent = `${item.trackName || 'Música'} — ${item.artistName || 'Artista'}`;
        return option;
      }));
      select.hidden = results.length < 2;
      showResult(0);
      applyVisibility();
    } catch (error) {
      if (id === requestId) setStatus(`Busca indisponível: ${error.message}`);
    }
  }

  function findLyrics() {
    if (!ensurePanel()) return;
    const currentVideo = videoNow();
    if (currentVideo === queryVideo) return;
    queryVideo = currentVideo;
    let title = titleNow().replace(/\s*[|–—-]\s*(?:official|lyrics?|audio|music video|visualizer|clipe oficial).*/i, '').replace(/\s*[[(](?:official|lyrics?|audio|music video|visualizer).*?[\])]/i, '').trim();
    let artist = artistNow();
    alternateTitleMatch = null;
    const by = title.match(/^(.+?)\s+by\s+(.+)$/i);
    const split = by || title.match(/^(.+?)\s+[-–—|:]\s+(.+)$/);
    if (split) {
      const left = split[1].trim();
      const right = split[2].trim();
      const channel = normalize(artist);
      if (by) {
        title = left; artist = right;
        alternateTitleMatch = { track_name: right, artist_name: left };
      } else if (channel && normalize(left).includes(channel)) {
        title = right; artist = left;
        alternateTitleMatch = { track_name: left, artist_name: right };
      } else if (channel && normalize(right).includes(channel)) {
        title = left; artist = right;
        alternateTitleMatch = { track_name: right, artist_name: left };
      } else {
        title = right; artist = left;
        alternateTitleMatch = { track_name: left, artist_name: right };
      }
    } else if (artist && title.toLowerCase().startsWith(artist.toLowerCase()) && /^\s*[-–—|:]\s*/.test(title.slice(artist.length))) {
      title = title.slice(artist.length).replace(/^\s*[-–—|:]\s*/, '').trim();
    }
    host.shadowRoot.querySelector('.track').value = title;
    host.shadowRoot.querySelector('.artist').value = artist;
    searchLyrics();
  }

  findLyrics();
  chrome.storage.local.get(['lyricsPanelVisible'], value => {
    lyricsVisible = value.lyricsPanelVisible !== false;
    ensurePanel();
    applyVisibility();
  });

  document.addEventListener('yt-navigate-finish', () => setTimeout(findLyrics, 500));
  document.addEventListener('yt-page-data-updated', () => setTimeout(findLyrics, 300));
  chrome.runtime.onMessage.addListener(message => {
    if (message?.type !== 'pin-lyrics-panel') return;
    lyricsVisible = true;
    chrome.storage.local.set({ lyricsPanelVisible: true });
    ensurePanel();
    applyVisibility();
  });
  new MutationObserver(() => {
    if (host && !host.isConnected) host = null;
    if (ensurePanel()) {
      applyVisibility();
      if (videoNow() !== queryVideo) findLyrics();
    }
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['theater'] });
})();
