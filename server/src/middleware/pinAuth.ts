import type { Request, Response, NextFunction } from 'express';
import { config, isPinRequired, isPresenterPinRequired } from '../config.js';

/**
 * Middleware optionnel de protection d'atelier par WORKSHOP_PIN (côté élèves).
 * L'animateur muni d'un PRESENTER_PIN valide peut également exécuter les démos
 * et le studio de démonstration sans avoir à saisir le PIN élève.
 */
export function pinAuthMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  // Routes publiques nécessaires avant saisie du PIN
  const publicPaths = [
    '/health',
    '/config',
    '/auth/verify-pin',
    '/auth/verify-presenter-pin',
  ];
  if (publicPaths.includes(req.path)) {
    next();
    return;
  }

  // Routes publiques de jeu mobile via QR Code (/api/play/:id et /api/play/:id/chat)
  // Restent protégées par le rate-limiting global et ne permettent que d'exécuter un bot déjà partagé.
  if (req.path.startsWith('/play/')) {
    next();
    return;
  }

  // GET /api/submissions est protégé spécifiquement par presenterPinMiddleware
  if (req.path === '/submissions' && req.method === 'GET') {
    next();
    return;
  }

  if (!isPinRequired()) {
    next();
    return;
  }

  const providedWorkshopPin = String(req.headers['x-workshop-pin'] || '').trim();
  const providedPresenterPin = String(req.headers['x-presenter-pin'] || '').trim();

  const hasValidWorkshopPin = providedWorkshopPin === config.workshopPin;
  const hasValidPresenterPin =
    isPresenterPinRequired() && providedPresenterPin === config.presenterPin;

  if (!hasValidWorkshopPin && !hasValidPresenterPin) {
    res.status(401).json({
      error: 'Code PIN atelier requis ou incorrect.',
      code: 'PIN_REQUIRED',
    });
    return;
  }

  next();
}

/**
 * Middleware réservé aux endpoints animateur (ex. GET /api/submissions).
 * Vérifie strictement PRESENTER_PIN si défini dans .env.
 */
export function presenterPinMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!isPresenterPinRequired()) {
    next();
    return;
  }

  const providedPresenterPin = String(req.headers['x-presenter-pin'] || '').trim();
  if (providedPresenterPin !== config.presenterPin) {
    res.status(401).json({
      error: 'Code PIN animateur (PRESENTER_PIN) requis ou incorrect.',
      code: 'PRESENTER_PIN_REQUIRED',
    });
    return;
  }

  next();
}
