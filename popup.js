'use strict';
const $ = id => document.getElementById(id);
const status = message => { $('status').textContent = message; };
const save = () => chrome.storage.local.set({ source: $('source').value, target: $('target').value, provider: $('provider').value, key: $('key').value });
for (const id of ['source', 'target', 'provider', 'key']) $(id).addEventListener('change', () => { $('key-wrap').hidden = $('provider').value !== 'libre'; save(); });
chrome.storage.local.get(['source', 'target', 'provider', 'key'], values => { for (const [key, value] of Object.entries(values)) if ($(key) && value) $(key).value = value; $('key-wrap').hidden = $('provider').value !== 'libre'; });
chrome.tabs.query({active: true, currentWindow: true}, tabs => { const tab = tabs[0]; if (tab && /^https:\/\/(www\.|music\.)?youtube\.com\//.test(tab.url || '')) $('query').value = (tab.title || '').replace(/\s*-\s*YouTube(?: Music)?\s*$/i, ''); });
$('search').addEventListener('click', async () => {
  const q = $('query').value.trim(); if (!q) return status('Digite uma música ou artista.');
  $('search').disabled = true; $('results').replaceChildren(); status('Buscando no LRCLIB…');
  try { const response = await fetch('https://lrclib.net/api/search?' + new URLSearchParams({q})); if (!response.ok) throw new Error(`LRCLIB respondeu ${response.status}`); const items = await response.json();
    const usable = items.filter(item => item.plainLyrics).slice(0, 8); if (!usable.length) return status('Nenhuma letra encontrada. Você pode colar a letra manualmente.');
    for (const item of usable) { const button = document.createElement('button'); button.className = 'result'; button.textContent = `${item.trackName} — ${item.artistName}${item.albumName ? ' · ' + item.albumName : ''}`; button.addEventListener('click', () => { $('lyrics').value = item.plainLyrics; $('translated').value = ''; status('Letra selecionada. Confira a música e escolha Traduzir.'); }); $('results').append(button); } status(`${usable.length} resultado(s). Escolha a versão correta.`);
  } catch (error) { status(`Busca indisponível: ${error.message}. Você pode colar a letra.`); } finally { $('search').disabled = false; }
});
function chunks(text, limit = 450) { const parts = []; let part = ''; for (const word of text.split(/(\s+)/)) { if (encodeURIComponent(word).length > limit) { if (part) parts.push(part); part = ''; for (const char of word) { if (encodeURIComponent(part + char).length > limit) { parts.push(part); part = ''; } part += char; } } else if (encodeURIComponent(part + word).length > limit) { if (part) parts.push(part); part = word; } else part += word; } if (part) parts.push(part); return parts; }
$('translate').addEventListener('click', async () => {
  const text = $('lyrics').value.trim(), source = $('source').value, target = $('target').value, provider = $('provider').value;
  if (!text) return status('Escolha ou cole uma letra primeiro.'); if (source === target) return status('Escolha idiomas diferentes.');
  if (provider === 'libre' && !$('key').value.trim()) return status('Informe sua chave do LibreTranslate.com.');
  $('translate').disabled = true; $('translated').value = ''; status('Traduzindo…'); save();
  try { let result = ''; if (provider === 'libre') { const response = await fetch('https://libretranslate.com/translate', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({q:text, source, target, format:'text', api_key:$('key').value.trim()})}); const data = await response.json(); if (!response.ok || !data.translatedText) throw new Error(data.error || `erro ${response.status}`); result = data.translatedText; }
    else { const parts = chunks(text); for (let i = 0; i < parts.length; i++) { status(`Traduzindo trecho ${i + 1} de ${parts.length}…`); const url = 'https://api.mymemory.translated.net/get?' + new URLSearchParams({q:parts[i], langpair:`${source}|${target}`}); const response = await fetch(url); const data = await response.json(); if (!response.ok || data.responseStatus !== 200 || !data.responseData?.translatedText) throw new Error(data.responseDetails || `erro ${response.status}`); result += data.responseData.translatedText; } }
    $('translated').value = result; status('Tradução concluída. Confira o sentido e a versão da música.');
  } catch (error) { status(`Não foi possível traduzir: ${error.message}. Tente outro serviço ou mais tarde.`); } finally { $('translate').disabled = false; }
});
