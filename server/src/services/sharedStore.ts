import crypto from 'node:crypto';
import type { BotFlow, SharedBoardEntry } from '../../../shared/bot.js';

/**
 * Stockage en mémoire vive (RAM) des bots partageables par lien / QR Code.
 * Limité aux 60 derniers bots (éviction FIFO) et réinitialisé au redémarrage.
 */
const MAX_PLAYABLE_BOTS = 60;

/** Index principal par shareId (ex. "k8m2p4x9" ou UUID de soumission) */
const playableById = new Map<string, SharedBoardEntry>();

/** Index secondaire pour réutiliser le même shareId lorsqu'un élève met à jour son bot */
const idBySessionBotKey = new Map<string, string>();

const SHORT_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

function generateShortId(length = 8): string {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += SHORT_ALPHABET[bytes[i] % SHORT_ALPHABET.length];
  }
  return out;
}

function evictOverflow(): void {
  while (playableById.size > MAX_PLAYABLE_BOTS) {
    const oldestId = playableById.keys().next().value;
    if (oldestId === undefined) break;
    playableById.delete(oldestId);
    for (const [k, v] of idBySessionBotKey.entries()) {
      if (v === oldestId) {
        idBySessionBotKey.delete(k);
      }
    }
  }
}

/**
 * Enregistre ou met à jour un bot partagé via son identifiant de session + nom,
 * en lui attribuant un identifiant court stable pour le QR Code (/play/:id).
 */
export function upsertSharedPlayableBot(params: {
  sessionId?: string;
  author: string;
  botName: string;
  flow: BotFlow;
}): { entry: SharedBoardEntry; updated: boolean } {
  const key = params.sessionId
    ? `${params.sessionId}::${params.botName.toLowerCase()}`
    : `${params.author.toLowerCase()}::${params.botName.toLowerCase()}`;

  const existingId = idBySessionBotKey.get(key);
  const existing = existingId ? playableById.get(existingId) : undefined;

  let shareId = existing?.id;
  if (!shareId) {
    do {
      shareId = generateShortId(8);
    } while (playableById.has(shareId));
  }

  const entry: SharedBoardEntry = {
    id: shareId,
    author: params.author,
    botName: params.botName,
    sharedAt: new Date().toISOString(),
    flow: params.flow,
  };

  if (existing) {
    playableById.delete(shareId);
  }
  playableById.set(shareId, entry);
  idBySessionBotKey.set(key, shareId);
  evictOverflow();

  return { entry, updated: Boolean(existing) };
}

/**
 * Enregistre aussi une soumission du tableau animateur comme bot jouable (/play/:id).
 */
export function registerSubmittedBotPlayable(entry: SharedBoardEntry): void {
  if (playableById.has(entry.id)) {
    playableById.delete(entry.id);
  }
  playableById.set(entry.id, entry);
  evictOverflow();
}

export function getPlayableBotById(id: string): SharedBoardEntry | null {
  return playableById.get(id) ?? null;
}
