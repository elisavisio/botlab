import type { A2UIPayload } from '@shared/a2ui';
import type {
  ApiProvider,
  BotExecutionResult,
  BotFlow,
  DecisionTrace,
  SharedBoardEntry,
} from '@shared/bot';
import {
  getOrCreateSessionId,
  loadPresenterPin,
  loadWorkshopPin,
} from './storage';

export interface ServerConfig {
  version: string;
  buildSha?: string;
  pinRequired: boolean;
  presenterPinRequired: boolean;
  demoMode: boolean;
  models: {
    decision: string;
    llm: string;
  };
  rateLimitMax: number;
}

export interface DemoRouteResponse {
  decision: DecisionTrace;
  comparison100k: {
    decisionEur: number;
    flashLiteEur: number;
    classicLlmEur: number;
    decisionLatencyMs: number;
    classicLlmEstimatedLatencyMs: number;
    savingsFactorVsClassic: number;
  };
}

export interface DemoA2UIResponse {
  provider: ApiProvider;
  query: string;
  source: 'live' | 'cache' | 'fallback';
  latencyMs: number;
  rawTextWall: string;
  a2ui: A2UIPayload;
  a2uiValidated: boolean;
}

export class ApiHttpError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const workshopPin = loadWorkshopPin();
  const presenterPin = loadPresenterPin();
  const sessionId = getOrCreateSessionId();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-student-session': sessionId,
    ...(workshopPin ? { 'x-workshop-pin': workshopPin } : {}),
    ...(presenterPin ? { 'x-presenter-pin': presenterPin } : {}),
  };

  const res = await fetch(path, {
    ...init,
    headers: {
      ...headers,
      ...(init?.headers as Record<string, string> | undefined),
    },
  });

  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
  };
  if (!res.ok) {
    throw new ApiHttpError(
      data.error || `Erreur serveur (${res.status})`,
      res.status,
      data.code,
    );
  }
  return data as T;
}

export function fetchServerConfig(): Promise<ServerConfig> {
  return apiFetch<ServerConfig>('/api/config');
}

export function verifyWorkshopPin(pin: string): Promise<{ valid: boolean }> {
  return apiFetch<{ valid: boolean }>('/api/auth/verify-pin', {
    method: 'POST',
    body: JSON.stringify({ pin }),
  });
}

export function verifyPresenterPin(pin: string): Promise<{ valid: boolean }> {
  return apiFetch<{ valid: boolean }>('/api/auth/verify-presenter-pin', {
    method: 'POST',
    body: JSON.stringify({ pin }),
  });
}

export function runDemoRoute(params: {
  message: string;
  threshold: number;
}): Promise<DemoRouteResponse> {
  return apiFetch<DemoRouteResponse>('/api/demo/route', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export function runDemoA2UI(params: {
  provider: ApiProvider;
  query: string;
}): Promise<DemoA2UIResponse> {
  return apiFetch<DemoA2UIResponse>('/api/demo/a2ui', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export function executeBot(params: {
  flow: BotFlow;
  message: string;
  studentName: string;
  conversationTurn?: number;
}): Promise<BotExecutionResult> {
  return apiFetch<BotExecutionResult>('/api/bot/execute', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export function submitBotToGallery(params: {
  author: string;
  botName: string;
  flow: BotFlow;
}): Promise<{ entry: SharedBoardEntry; updated: boolean; total: number }> {
  return apiFetch<{ entry: SharedBoardEntry; updated: boolean; total: number }>(
    '/api/submissions',
    {
      method: 'POST',
      body: JSON.stringify(params),
    },
  );
}

export function fetchSubmissions(
  overridePresenterPin?: string,
): Promise<{ items: SharedBoardEntry[]; total: number; maxItems: number }> {
  return apiFetch<{
    items: SharedBoardEntry[];
    total: number;
    maxItems: number;
  }>('/api/submissions', {
    headers: overridePresenterPin
      ? { 'x-presenter-pin': overridePresenterPin }
      : undefined,
  });
}

export interface SharedBotLinkResponse {
  shareId: string;
  urlPath: string;
  updated: boolean;
  entry: SharedBoardEntry;
}

export interface PublicPlayableBot {
  id: string;
  botName: string;
  author: string;
  sharedAt: string;
  welcomePrompt: string;
  sampleMessages: string[];
  hasWelcomeBeforeRouter: boolean;
}

export interface PlayChatResponse {
  replyText?: string;
  replySuggestions?: string[];
  replyMessages?: Array<{
    text: string;
    imageUrl?: string;
    videoUrl?: string;
    suggestions?: string[];
  }>;
  conversationStage?: 'welcome' | 'active';
  a2ui: A2UIPayload | null;
  a2uiValidated: boolean;
  latencyMs: number;
  usedDemoFallback: boolean;
}

export function shareBotForMobile(params: {
  author: string;
  botName: string;
  flow: BotFlow;
}): Promise<SharedBotLinkResponse> {
  return apiFetch<SharedBotLinkResponse>('/api/shared', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export function fetchPlayableBot(id: string): Promise<PublicPlayableBot> {
  return apiFetch<PublicPlayableBot>(`/api/play/${encodeURIComponent(id)}`);
}

export function sendPlayableBotMessage(
  id: string,
  params: {
    message: string;
    visitorName?: string;
    conversationTurn?: number;
  },
): Promise<PlayChatResponse> {
  return apiFetch<PlayChatResponse>(
    `/api/play/${encodeURIComponent(id)}/chat`,
    {
      method: 'POST',
      body: JSON.stringify(params),
    },
  );
}
