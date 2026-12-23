'use strict';

chrome.action.onClicked.addListener(async tab => {
  const youtubeWatch = /^https:\/\/www\.youtube\.com\/watch(?:\?|$)/.test(tab.url || '');
  if (youtubeWatch && tab.id !== undefined) {
    try {
      await chrome.tabs.sendMessage(tab.id, { type: 'show-lyrics-panel' });
      return;
    } catch {
      await chrome.tabs.reload(tab.id);
      return;
    }
  }
  await chrome.tabs.create({ url: 'https://www.youtube.com/' });
});
