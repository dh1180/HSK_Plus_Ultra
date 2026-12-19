import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppData, emptyData, parseAppData } from './state';
import { createWriteQueue, parseProgress } from './progress';

export const STATE_KEY = 'hsk-plus-ultra:state:v2';
const PROGRESS_KEY = 'hsk-plus-ultra:progress:v1';
const TARGET_KEY = 'hsk-plus-ultra:daily-target:v1';
const enqueue = createWriteQueue();

// Ordinary saves advance a shared baseline. A load, replacement or conflict
// starts a new one so queued edits from the old tab state cannot overwrite it.
interface Baseline { raw: string | null; data: AppData }
let baseline: Baseline | undefined;
const origins = new WeakMap<AppData, Baseline>();
let cleanupPending = false;

function adopt(next: Baseline) {
  baseline = next;
  origins.set(next.data, next);
  return next.data;
}

export class StorageConflictError extends Error {
  constructor(public readonly latest: AppData) {
    super('다른 탭에서 학습 기록이 변경되었습니다.');
    this.name = 'StorageConflictError';
  }
}

function exclusive<T>(operation: () => Promise<T>): Promise<T> {
  return enqueue(() => {
    const locks = typeof document !== 'undefined' && globalThis.navigator?.locks;
    return locks ? locks.request(STATE_KEY, operation) : operation();
  });
}

async function readData(raw: string | null): Promise<AppData> {
  if (raw !== null) return parseAppData(raw);
  // Keep v1 untouched until an atomic v2 save succeeds; damaged data is never erased.
  const [progress, target] = await Promise.all([AsyncStorage.getItem(PROGRESS_KEY), AsyncStorage.getItem(TARGET_KEY)]);
  const data = { ...emptyData(), progress: parseProgress(progress), dailyTarget: [10,20,30].includes(Number(target)) ? Number(target) : 20 };
  return parseAppData(JSON.stringify(data));
}

// The v2 write is the commit point. Never report a failed reset after it
// succeeds: the UI would keep the old records and write them straight back.
async function cleanupLegacy() {
  try {
    await AsyncStorage.multiRemove([PROGRESS_KEY, TARGET_KEY]);
    cleanupPending = false;
  } catch {
    cleanupPending = true;
  }
}

async function readBaseline(raw: string | null): Promise<Baseline> {
  const data = await readData(raw);
  // Only our reset writes the marker as the last top-level property. An
  // unknown field inside an imported word must never trigger a deletion.
  if (raw?.endsWith(',"legacyCleanupPending":true}')) await cleanupLegacy();
  return { raw, data };
}

export function loadAppData(): Promise<AppData> {
  return exclusive(async () => {
    return adopt(await readBaseline(await AsyncStorage.getItem(STATE_KEY)));
  });
}

async function write(data: AppData, reset = false): Promise<Baseline> {
  const validated = parseAppData(JSON.stringify(data));
  if (!reset && cleanupPending) await cleanupLegacy();
  const raw = JSON.stringify(reset || cleanupPending ? { ...validated, legacyCleanupPending: true } : validated);
  await AsyncStorage.setItem(STATE_KEY, raw);
  if (reset) await cleanupLegacy();
  return { raw, data };
}

function sameStudy(a: AppData, b: AppData) {
  return (a.progress === b.progress && a.session === b.session && a.pausedSessions === b.pausedSessions) ||
    JSON.stringify([a.progress, a.session, a.pausedSessions]) === JSON.stringify([b.progress, b.session, b.pausedSessions]);
}

export function saveAppData(data: AppData): Promise<AppData> {
  // A retry of the same rejected snapshot still belongs to the old baseline.
  const origin = origins.get(data) ?? baseline;
  if (origin) origins.set(data, origin);
  return exclusive(async () => {
    const raw = typeof document === 'undefined' && baseline ? baseline.raw : await AsyncStorage.getItem(STATE_KEY);
    const current = baseline?.raw === raw ? baseline : await readBaseline(raw);
    if (origin !== current) {
      const latest = current.data;
      // A setting can be applied independently of a session. Never merge two
      // competing answers, nor a stale session with an explicit reset.
      if (origin && data.dailyTarget !== origin.data.dailyTarget && sameStudy(origin.data, data)) {
        data = { ...latest, dailyTarget: data.dailyTarget };
      } else if (origin && data.dailyTarget === origin.data.dailyTarget && sameStudy(origin.data, latest)) {
        data = { ...data, dailyTarget: latest.dailyTarget };
      } else {
        throw new StorageConflictError(adopt(current));
      }
    }
    // Do not advance the baseline if a merged write itself fails: the next
    // retry must still rebase on the other tab's study record.
    return adopt(Object.assign(current, await write(data)));
  });
}

export function replaceAppData(data: AppData): Promise<void> {
  return exclusive(async () => {
    adopt(await write(data));
  });
}

export function resetStudyData(): Promise<void> {
  return exclusive(async () => {
    adopt(await write(emptyData(), true));
  });
}
// Useful for recovering a corrupt local state without parsing or overwriting it.
export async function loadRawData() {
  return { current: await AsyncStorage.getItem(STATE_KEY), legacyProgress: await AsyncStorage.getItem(PROGRESS_KEY), legacyTarget: await AsyncStorage.getItem(TARGET_KEY) };
}
