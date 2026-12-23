'use strict';

(() => {
  const HOST_ID = 'letras-livres-youtube';
  let host;
  let queryVideo = '';
  let results = [];
  let lyricsVisible = true;
  let requestId = 0;

  const normalize = value => (value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const titleNow = () => document.querySelector('h1.ytd-watch-metadata yt-formatted-string')?.textContent?.trim()
    || document.querySelector('h1.ytd-watch-metadata')?.textContent?.trim()
    || document.title.replace(/\s*-\s*YouTube\s*$/i, '').trim();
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
          button,select { color:#f1f1f1; background:#282828; border:1px solid #555; border-radius:8px; font:inherit; padding:7px 10px; }
          button { cursor:pointer; } button:hover,select:hover { background:#383838; }
          .body { padding:12px 14px 14px; }
          .meta { color:#aaa; font-size:12px; margin-bottom:9px; }
          .choose { width:100%; margin:0 0 12px; }
          .lyrics { white-space:pre-wrap; overflow-wrap:anywhere; max-height:440px; overflow:auto; color:#eee; }
          .status { color:#bbb; margin:0; }
          [hidden] { display:none !important; }
          @media (max-width:600px) { .lyrics { max-height:300px; } }
        </style>
        <section class="panel" aria-label="Letra da música">
          <header><h2>Letra</h2><div class="actions"><button class="settings" type="button">Configurações</button><button class="toggle" type="button" aria-expanded="true">Ocultar letra</button></div></header>
          <div class="body"><p class="status" role="status" aria-live="polite">Reconhecendo a música…</p>
            <div class="content" hidden><div class="meta"></div><select class="choose" aria-label="Escolher versão da letra" hidden></select><div class="lyrics"></div></div>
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
    }
    if (host.parentElement !== target) {
      if (theater) target.prepend(host);
      else target.append(host);
    }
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
    shadow.querySelector('.content').hidden = !lyricsVisible;
    shadow.querySelector('.status').textContent = '';
  }

  async function findLyrics() {
    if (!ensurePanel()) return;
    const currentVideo = videoNow();
    if (currentVideo === queryVideo) return;
    queryVideo = currentVideo;
    const id = ++requestId;
    results = [];
    applyVisibility();
    const title = titleNow();
    setStatus(`Buscando a letra de “${title}”…`);
    try {
      const response = await fetch(`https://lrclib.net/api/search?${new URLSearchParams({ q: title })}`);
      if (!response.ok) throw new Error(`LRCLIB respondeu ${response.status}`);
      const found = await response.json();
      if (id !== requestId) return;
      const titleKey = normalize(title);
      results = found.filter(item => item.plainLyrics).sort((a, b) => {
        const aExact = normalize(a.trackName) === titleKey ? 1 : 0;
        const bExact = normalize(b.trackName) === titleKey ? 1 : 0;
        return bExact - aExact;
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
