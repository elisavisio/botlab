import { BotFlowSchema, type BotFlow } from '@shared/bot';
import { STARTER_BOT_FLOW } from '@shared/missions';

const KEYS = {
  studentName: 'botlab.studentName',
  workshopPin: 'botlab.workshopPin',
  presenterPin: 'botlab.presenterPin',
  sessionId: 'botlab.sessionId',
  botFlow: 'botlab.botFlow',
  missionFlags: 'botlab.missionFlags',
} as const;

export interface StoredMissionFlags {
  testedCount: number;
  openedUnderTheHood: boolean;
  triggeredUncertainBranch: boolean;
  usedRealApi: boolean;
  clickedA2UIButton: boolean;
}

const DEFAULT_FLAGS: StoredMissionFlags = {
  testedCount: 0,
  openedUnderTheHood: false,
  triggeredUncertainBranch: false,
  usedRealApi: false,
  clickedA2UIButton: false,
};

export function getOrCreateSessionId(): string {
  try {
    let id = localStorage.getItem(KEYS.sessionId);
    if (!id) {
      id = `stu-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(KEYS.sessionId, id);
    }
    return id;
  } catch {
    return 'stu-local';
  }
}

export function loadStudentName(): string {
  try {
    return localStorage.getItem(KEYS.studentName) || '';
  } catch {
    return '';
  }
}

export function saveStudentName(name: string): void {
  try {
    localStorage.setItem(KEYS.studentName, name.trim());
  } catch {
    // ignore
  }
}

export function loadWorkshopPin(): string {
  try {
    return localStorage.getItem(KEYS.workshopPin) || '';
  } catch {
    return '';
  }
}

export function saveWorkshopPin(pin: string): void {
  try {
    localStorage.setItem(KEYS.workshopPin, pin.trim());
  } catch {
    // ignore
  }
}

export function loadPresenterPin(): string {
  try {
    return localStorage.getItem(KEYS.presenterPin) || '';
  } catch {
    return '';
  }
}

export function savePresenterPin(pin: string): void {
  try {
    localStorage.setItem(KEYS.presenterPin, pin.trim());
  } catch {
    // ignore
  }
}

export function clearPresenterPin(): void {
  try {
    localStorage.removeItem(KEYS.presenterPin);
  } catch {
    // ignore
  }
}

export function loadBotFlow(): BotFlow {
  try {
    const raw = localStorage.getItem(KEYS.botFlow);
    if (!raw) return structuredClone(STARTER_BOT_FLOW);
    const parsed = BotFlowSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
    return structuredClone(STARTER_BOT_FLOW);
  } catch {
    return structuredClone(STARTER_BOT_FLOW);
  }
}

export function saveBotFlow(flow: BotFlow): void {
  try {
    localStorage.setItem(KEYS.botFlow, JSON.stringify(flow));
  } catch {
    // ignore
  }
}

export function loadMissionFlags(): StoredMissionFlags {
  try {
    const raw = localStorage.getItem(KEYS.missionFlags);
    if (!raw) return { ...DEFAULT_FLAGS };
    const parsed = JSON.parse(raw) as Partial<StoredMissionFlags>;
    return {
      testedCount: Number(parsed.testedCount) || 0,
      openedUnderTheHood: Boolean(parsed.openedUnderTheHood),
      triggeredUncertainBranch: Boolean(parsed.triggeredUncertainBranch),
      usedRealApi: Boolean(parsed.usedRealApi),
      clickedA2UIButton: Boolean(parsed.clickedA2UIButton),
    };
  } catch {
    return { ...DEFAULT_FLAGS };
  }
}

export function saveMissionFlags(flags: StoredMissionFlags): void {
  try {
    localStorage.setItem(KEYS.missionFlags, JSON.stringify(flags));
  } catch {
    // ignore
  }
}
