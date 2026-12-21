'use strict';

const fs = require('node:fs');
const path = require('node:path');
const express = require('express');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const ROOT = __dirname;
const SITE_DIR = path.join(ROOT, 'site');

// Minimal Chrome Extension API shim for running popup.html directly in a browser
const CHROME_SHIM = `
(function () {
  if (window.chrome && window.chrome.storage && window.chrome.tabs) return;
  const PREFIX = 'letras-livres:';
  const memory = Object.create(null);

  function readKey(key) {
    try {
      const value = window.localStorage.getItem(PREFIX + key);
      return value === null ? undefined : value;
    } catch {
      return memory[key];
    }
  }

  function writeKey(key, value) {
    try {
      window.localStorage.setItem(PREFIX + key, String(value));
    } catch {
      memory[key] = String(value);
    }
  }

  window.chrome = Object.assign({}, window.chrome, {
    storage: {
      local: {
        get(keys, cb) {
          const result = {};
          const list = Array.isArray(keys) ? keys : [keys];
          for (const key of list) {
            const value = readKey(key);
            if (value !== undefined) result[key] = value;
          }
          if (typeof cb === 'function') cb(result);
        },
        set(items, cb) {
          if (items && typeof items === 'object') {
            for (const [key, value] of Object.entries(items)) {
              writeKey(key, value);
            }
          }
          if (typeof cb === 'function') cb();
        },
      },
    },
    tabs: {
      query(_query, cb) {
        if (typeof cb === 'function') cb([]);
      },
    },
  });
})();
`;

// Redirect root directly to the default Portuguese landing page so relative links resolve cleanly
app.get('/', (_req, res) => {
  res.redirect(302, '/pt/');
});

// Serve the extension popup preview under /popup/ without colliding with site/style.css
app.get('/popup', (_req, res) => {
  res.redirect(302, '/popup/');
});

app.get(['/popup/', '/popup/index.html', '/popup/popup.html'], (_req, res, next) => {
  fs.readFile(path.join(ROOT, 'popup.html'), 'utf8', (err, html) => {
    if (err) return next(err);
    const patched = html.replace(
      '<script src="popup.js"></script>',
      '<script src="chrome-shim.js"></script><script src="popup.js"></script>'
    );
    res.type('html').send(patched);
  });
});

app.get('/popup/chrome-shim.js', (_req, res) => {
  res.type('application/javascript').send(CHROME_SHIM);
});

for (const asset of ['popup.js', 'style.css', 'pix-chave.png', 'icon-8bit.svg']) {
  app.get(`/popup/${asset}`, (_req, res) => {
    res.sendFile(path.join(ROOT, asset));
  });
}

// Serve the multilingual static site (PT, EN, ES, RU)
app.use(express.static(SITE_DIR));

app.listen(PORT, HOST, () => {
  console.log(`Letras Livres running at http://${HOST}:${PORT}`);
});
