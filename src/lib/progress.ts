import { ProgressMap, ReviewStage, WordProgress } from '../types';

const stages: ReviewStage[] = ['NEW', 'MIN_30', 'DAY_3', 'DAY_7', 'DAY_21', 'LONG_TERM'];
export function validDate(value: unknown): value is string {
  // Date.parse alone accepts strings such as "0" and rolls February 30 into March.
  if (typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}(?:T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?)?$/u.test(value) ||
    !Number.isFinite(Date.parse(value))) return false;
  const day = value.slice(0, 10);
  return Number(day.slice(8)) <= 28 || new Date(day + 'T00:00:00Z').toISOString().slice(0, 10) === day;
}

/** Reject invalid data without silently replacing the user's saved history. */
export function parseProgress(raw: string | null): ProgressMap {
  if (raw === null) return {};
  const value: unknown = JSON.parse(raw);
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('학습 기록 형식이 올바르지 않습니다.');
  }
  for (const [id, entry] of Object.entries(value)) {
    const item = entry as WordProgress | null;
    if (!/^hsk[1-6]-\d{4}$/.test(id) || !item || !stages.includes(item.stage) ||
      !validDate(item.lastReviewedAt) ||
      ![item.seenCount, item.knownCount, item.relearnCount].every(n => Number.isSafeInteger(n) && n >= 0) ||
      (item.stage !== 'NEW' && item.seenCount === 0) ||
      item.seenCount > Number.MAX_SAFE_INTEGER / 30 ||
      item.seenCount !== item.knownCount + item.relearnCount ||
      (['NEW', 'LONG_TERM'].includes(item.stage)
        ? item.nextReviewAt !== null
        : !validDate(item.nextReviewAt))) {
      throw new Error('손상된 학습 기록이 있습니다. 기존 기록은 보존됩니다.');
    }
  }
  return value as ProgressMap;
}

export function createWriteQueue() {
  let tail: Promise<void> = Promise.resolve();
  return <T>(write: () => Promise<T>) => {
    const current = tail.then(write);
    tail = current.then(() => undefined, () => undefined);
    return current;
  };
}
