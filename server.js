import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.disable('x-powered-by');

app.use(
  '/assets',
  express.static(path.join(__dirname, 'assets'), {
    dotfiles: 'ignore',
  })
);
app.use('/assets', (_req, res) => {
  res.status(404).end();
});

app.use(
  '/vendor/three',
  express.static(path.join(__dirname, 'node_modules/three/build'), {
    dotfiles: 'ignore',
  })
);
app.use(
  '/vendor/three-addons',
  express.static(path.join(__dirname, 'node_modules/three/examples/jsm'), {
    dotfiles: 'ignore',
  })
);
app.use(['/vendor/three', '/vendor/three-addons'], (_req, res) => {
  res.status(404).end();
});

// Redirect legacy /e-dealer paths cleanly to the root index
app.get(['/e-dealer', '/e-dealer/', '/e-dealer/index.html'], (_req, res) => {
  res.redirect(301, '/');
});
app.get(/^\/e-dealer\/(.+)$/, (req, res) => {
  const subpath = req.params[0];
  res.redirect(301, `/${subpath}`);
});

// Redirect legacy /work routes to contact page
app.get(['/work', '/work.html'], (_req, res) => {
  res.redirect(301, '/contact.html');
});

const pages = {
  '/': 'index.html',
  '/index.html': 'index.html',
  '/services': 'services.html',
  '/services.html': 'services.html',
  '/contact': 'contact.html',
  '/contact.html': 'contact.html',
  '/404.html': '404.html',
};

for (const [route, file] of Object.entries(pages)) {
  app.get(route, (_req, res) => {
    res.sendFile(path.join(__dirname, file));
  });
}

app.use((_req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
