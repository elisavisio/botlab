import cors from 'cors';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import helmet from 'helmet';
import {
  config,
  hasGeminiKey,
  isPinRequired,
  isPresenterPinRequired,
} from './config.js';
import { pinAuthMiddleware } from './middleware/pinAuth.js';
import { rateLimitMiddleware } from './middleware/rateLimit.js';
import { apisRouter } from './routes/apis.js';
import { configRouter } from './routes/config.js';
import { demoRouter } from './routes/demo.js';
import { executeRouter } from './routes/execute.js';
import { playRouter } from './routes/play.js';
import { submissionsRouter } from './routes/submissions.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Reverse proxy friendly (Caddy / Nginx) pour un rate-limit fiable sur l'IP réelle
app.set('trust proxy', 1);

// Sécurité HTTP de base (CSP adaptée pour charger les images HTTPS externes PokéAPI/TVMaze/OFF + Google Fonts)
// upgradeInsecureRequests et hsts sont désactivés pour permettre un accès HTTP local/LAN en atelier (HTTPS géré par Caddy/Nginx).
app.use(
  helmet({
    hsts: false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'https:'],
        mediaSrc: ["'self'", 'https:'],
        connectSrc: ["'self'"],
        upgradeInsecureRequests: null,
      },
    },
  }),
);

app.use(cors());
app.use(express.json({ limit: '512kb' }));

// Middlewares API : rate-limiting + PIN atelier optionnel
app.use('/api', rateLimitMiddleware);
app.use('/api', pinAuthMiddleware);

// Montage des routes API
app.use('/api', configRouter);
app.use('/api', demoRouter);
app.use('/api', apisRouter);
app.use('/api', executeRouter);
app.use('/api', playRouter);
app.use('/api', submissionsRouter);

// En production (ou après build), sert le build statique React/Vite sur le même port
const candidateDistDirs = [
  path.resolve(__dirname, '../../client/dist'), // depuis server/src (tsx)
  path.resolve(__dirname, '../../../../client/dist'), // depuis server/dist/server/src (node)
];
const clientDistDir = candidateDistDirs.find((dir) =>
  fs.existsSync(path.join(dir, 'index.html')),
);

if (clientDistDir) {
  const indexHtmlPath = path.join(clientDistDir, 'index.html');
  const indexHtmlTemplate = fs.readFileSync(indexHtmlPath, 'utf8');

  const resolveServerRoute = (req: express.Request): string => {
    const cleanPath = req.path.toLowerCase().replace(/\/index\.html$/, '').replace(/\/+$/, '') || '/';
    const modeQuery = String(req.query.mode ?? '').toLowerCase();
    const presenterFlag = String(req.query.presenter ?? '').toLowerCase();

    if (/(^|\/)play\/[^/]+$/.test(cleanPath)) return 'play';
    if (modeQuery === 'gallery' || /(^|\/)presenter\/gallery$/.test(cleanPath)) {
      return 'presenter_gallery';
    }
    if (modeQuery === 'presenter-studio' || /(^|\/)presenter\/studio$/.test(cleanPath)) {
      return 'presenter_studio';
    }
    if (
      modeQuery === 'presenter' ||
      presenterFlag === '1' ||
      presenterFlag === 'true' ||
      /(^|\/)presenter$/.test(cleanPath)
    ) {
      return 'presenter';
    }
    if (modeQuery === 'studio' || /(^|\/)studio$/.test(cleanPath)) {
      return 'studio';
    }
    return '';
  };

  // Ne laisse pas express.static servir index.html directement afin que / et /presenter passent par le handler SPA
  app.use(express.static(clientDistDir, { index: false }));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      next();
      return;
    }
    const serverRoute = resolveServerRoute(req);
    console.log(
      `[NAV] ${req.method} ${req.originalUrl} -> route=${serverRoute || 'home'}`,
    );
    const html = serverRoute
      ? indexHtmlTemplate.replace(
          /<html\b/i,
          `<html data-botlab-route="${serverRoute}"`,
        )
      : indexHtmlTemplate;
    res.setHeader('Cache-Control', 'no-store');
    res.type('html').send(html);
  });
}

app.listen(config.port, '0.0.0.0', () => {
  const versionLabel = config.buildSha
    ? `v${config.appVersion} (${config.buildSha})`
    : `v${config.appVersion}`;
  console.log(`\n🚀 BotLab ${versionLabel} démarré sur http://0.0.0.0:${config.port}`);
  console.log(
    `   • Mode IA       : ${hasGeminiKey() ? 'Gemini API live (gemini-decision-1 + gemini-3.5-flash-lite)' : 'Mode Démo locale (fallback sans clé API)'}`,
  );
  console.log(
    `   • PIN Élèves    : ${isPinRequired() ? 'Activé (WORKSHOP_PIN)' : 'Désactivé (accès libre avec prénom)'}`,
  );
  console.log(
    `   • PIN Animateur : ${isPresenterPinRequired() ? 'Activé (PRESENTER_PIN)' : 'Désactivé (/presenter ouvert)'}`,
  );
  console.log(`   • Rate limit    : ${config.rateLimitMax} req/min par IP/session`);
  console.log(
    `   • Frontend      : ${clientDistDir ? `Statique servi depuis ${clientDistDir}` : 'Mode dev (Vite séparé sur :5173)'}\n`,
  );
});
