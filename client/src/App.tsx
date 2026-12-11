import { useEffect, useState } from 'react';
import type { SharedBoardEntry } from '@shared/bot';
import { PlayBotPage } from './components/PlayBotPage';
import { PresenterGallery } from './components/presenter/PresenterGallery';
import { PresenterGate } from './components/presenter/PresenterGate';
import { PresenterMode } from './components/presenter/PresenterMode';
import { StudioMode } from './components/studio/StudioMode';
import { WelcomeGate } from './components/WelcomeGate';
import {
  fetchServerConfig,
  verifyPresenterPin,
  type ServerConfig,
} from './lib/api';
import {
  clearPresenterPin,
  loadPresenterPin,
  loadStudentName,
} from './lib/storage';

type AppRoute =
  | 'home'
  | 'studio'
  | 'play'
  | 'presenter'
  | 'presenter_gallery'
  | 'presenter_studio';

function extractPlayBotId(): string | null {
  const pathMatch = window.location.pathname.match(/(?:^|\/)play\/([^/?#]+)/i);
  if (pathMatch?.[1]) return decodeURIComponent(pathMatch[1]);
  const hashMatch = window.location.hash.replace(/^#/, '').match(/(?:^|\/)play\/([^/?#]+)/i);
  if (hashMatch?.[1]) return decodeURIComponent(hashMatch[1]);
  return null;
}

function resolveRouteFromLocation(): AppRoute {
  if (extractPlayBotId()) {
    return 'play';
  }
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const hash = window.location.hash.replace(/^#/, '').toLowerCase().replace(/\/+$/, '');
  const modeParam = new URLSearchParams(window.location.search).get('mode')?.toLowerCase();

  // Supporte aussi les hash (#/presenter) et query (?mode=presenter) si un proxy/iframe réécrit le chemin
  if (modeParam === 'gallery' || /(^|\/)presenter\/gallery$/.test(path) || /(^|\/)presenter\/gallery$/.test(hash)) {
    return 'presenter_gallery';
  }
  if (modeParam === 'presenter-studio' || /(^|\/)presenter\/studio$/.test(path) || /(^|\/)presenter\/studio$/.test(hash)) {
    return 'presenter_studio';
  }
  if (modeParam === 'presenter' || /(^|\/)presenter$/.test(path) || /(^|\/)presenter$/.test(hash)) {
    return 'presenter';
  }
  if (modeParam === 'studio' || /(^|\/)studio$/.test(path) || /(^|\/)studio$/.test(hash)) {
    return 'studio';
  }
  return 'home';
}

function getBasePrefix(): string {
  const clean = window.location.pathname.replace(/\/+$/, '');
  const match = clean.match(/^(.*?)(\/presenter(?:\/gallery|\/studio)?|\/studio|\/play\/[^/]+)$/i);
  if (match) return match[1];
  return '';
}

function routeToPath(route: AppRoute): string {
  const base = getBasePrefix();
  switch (route) {
    case 'home':
      return base || '/';
    case 'studio':
      return `${base}/studio`;
    case 'play':
      return window.location.pathname;
    case 'presenter':
      return `${base}/presenter`;
    case 'presenter_gallery':
      return `${base}/presenter/gallery`;
    case 'presenter_studio':
      return `${base}/presenter/studio`;
  }
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => resolveRouteFromLocation());
  const [studentName, setStudentName] = useState<string>(() => loadStudentName());
  const [serverConfig, setServerConfig] = useState<ServerConfig | null>(null);
  const [presenterUnlocked, setPresenterUnlocked] = useState(false);
  const [checkingPresenterAuth, setCheckingPresenterAuth] = useState(true);
  const [crashTestEntry, setCrashTestEntry] = useState<SharedBoardEntry | null>(
    null,
  );

  useEffect(() => {
    void fetchServerConfig()
      .then(async (cfg) => {
        setServerConfig(cfg);
        if (!cfg.presenterPinRequired) {
          setPresenterUnlocked(true);
        } else {
          const savedPin = loadPresenterPin();
          if (savedPin) {
            try {
              await verifyPresenterPin(savedPin);
              setPresenterUnlocked(true);
            } catch {
              clearPresenterPin();
              setPresenterUnlocked(false);
            }
          } else {
            setPresenterUnlocked(false);
          }
        }
      })
      .catch(() => {
        setServerConfig({
          version: '1.4.1',
          pinRequired: false,
          presenterPinRequired: false,
          demoMode: true,
          models: {
            decision: 'gemini-decision-1',
            llm: 'gemini-3.5-flash-lite',
          },
          rateLimitMax: 30,
        });
        setPresenterUnlocked(true);
      })
      .finally(() => {
        setCheckingPresenterAuth(false);
      });
  }, []);

  const [playBotId, setPlayBotId] = useState<string | null>(() =>
    extractPlayBotId(),
  );

  useEffect(() => {
    const syncRoute = () => {
      setPlayBotId(extractPlayBotId());
      setRoute(resolveRouteFromLocation());
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const navigate = (next: AppRoute) => {
    const targetPath = routeToPath(next);
    if (window.location.pathname !== targetPath || window.location.search || window.location.hash) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(next);
  };

  // Page mobile publique d'un bot partagé par QR Code (/play/:id)
  if (route === 'play' && playBotId) {
    return <PlayBotPage shareId={playBotId} version={serverConfig?.version} />;
  }

  const isPresenterRoute =
    route === 'presenter' ||
    route === 'presenter_gallery' ||
    route === 'presenter_studio';

  // Protection stricte des routes /presenter* par PRESENTER_PIN (si défini dans .env)
  if (isPresenterRoute) {
    if (checkingPresenterAuth) {
      return (
        <div className="min-h-screen bg-slate-900 text-slate-300 flex items-center justify-center text-sm font-semibold">
          Chargement de l’espace Animateur…
        </div>
      );
    }

    if (serverConfig?.presenterPinRequired && !presenterUnlocked) {
      return <PresenterGate onUnlocked={() => setPresenterUnlocked(true)} />;
    }

    if (route === 'presenter_gallery') {
      return (
        <PresenterGallery
          serverConfig={serverConfig}
          onGoSlides={() => navigate('presenter')}
          onLaunchDemoStudio={() => {
            setCrashTestEntry(null);
            navigate('presenter_studio');
          }}
          onCrashTestBot={(entry) => {
            setCrashTestEntry(entry);
            navigate('presenter_studio');
          }}
          onAuthExpired={() => {
            clearPresenterPin();
            setPresenterUnlocked(false);
          }}
        />
      );
    }

    if (route === 'presenter_studio') {
      return (
        <StudioMode
          studentName={crashTestEntry?.author || 'Animateur'}
          serverConfig={serverConfig}
          onGoHome={() => navigate('presenter')}
          presenterContext={{
            inspectedSubmission: crashTestEntry,
            onBackToSlides: () => navigate('presenter'),
            onBackToGallery: () => navigate('presenter_gallery'),
          }}
        />
      );
    }

    return (
      <PresenterMode
        serverConfig={serverConfig}
        onOpenGallery={() => navigate('presenter_gallery')}
        onLaunchDemoStudio={() => {
          setCrashTestEntry(null);
          navigate('presenter_studio');
        }}
      />
    );
  }

  // Routes réservées aux élèves : / et /studio (aucun lien vers /presenter)
  if (route === 'studio') {
    return (
      <StudioMode
        studentName={studentName || 'Élève'}
        serverConfig={serverConfig}
        onGoHome={() => navigate('home')}
      />
    );
  }

  return (
    <WelcomeGate
      serverConfig={serverConfig}
      onEnterStudio={(name) => {
        setStudentName(name);
        navigate('studio');
      }}
    />
  );
}
export default App;
