import appConfig from '../../app.json';
import { HskLevel, ProgressMap, StudyAnswer, StudySessionResult } from '../types';
import { applyAnswer, recordSessionRetryAnswer } from './srs';
import { parseProgress, validDate } from './progress';

export interface StudySession {
  level: HskLevel;
  originalIds: string[];
  remainingIds: string[];
  answeredIds: string[];
  retryIds: string[];
  result: StudySessionResult;
}
export interface AppData {
  schemaVersion: 2;
  progress: ProgressMap;
  dailyTarget: number;
  session: StudySession | null;
  pausedSessions?: Partial<Record<HskLevel, StudySession>>;
}
export const emptyData = (): AppData => ({ schemaVersion: 2, progress: {}, dailyTarget: 20, session: null });
export const emptyResult = (): StudySessionResult => ({ total: 0, known: 0, relearn: 0, longTermAdded: 0 });
const ranges = [[1,300],[301,500],[501,1000],[1001,2000],[2001,3600],[3601,5400]];
export function validWordId(id: unknown): id is string {
  if (typeof id !== 'string' || !/^hsk[1-6]-\d{4}$/.test(id)) return false;
  const level = Number(id[3]), n = Number(id.slice(5));
  const range = ranges[level - 1]!;
  return n >= range[0]! && n <= range[1]!;
}
const record = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const count = (x: unknown): x is number => Number.isSafeInteger(x) && (x as number) >= 0;
const ids = (v: unknown): v is string[] =>
  Array.isArray(v) && v.length <= 30 && v.every(validWordId) && new Set(v).size === v.length;

function parseSession(s: unknown, progress: ProgressMap): StudySession {
  if (!record(s) || ![1,2,3,4,5,6].includes(s.level as number) || !ids(s.originalIds) || !s.originalIds.length ||
    !ids(s.remainingIds) || !s.remainingIds.length || !ids(s.answeredIds) || !ids(s.retryIds) || !record(s.result)) {
    throw new Error('진행 중인 학습 기록이 손상되었습니다.');
  }
  const { originalIds, remainingIds, answeredIds, retryIds } = s;
  const original = new Set(originalIds);
  if (![...remainingIds,...answeredIds,...retryIds].every(id => original.has(id)) ||
    !originalIds.every(id => Number(id[3]) === s.level) ||
    !retryIds.every(id => remainingIds.includes(id) && answeredIds.includes(id)) ||
    !originalIds.every(id => remainingIds.includes(id) || answeredIds.includes(id)) ||
    remainingIds.some(id => answeredIds.includes(id) && !retryIds.includes(id))) {
    throw new Error('학습 큐의 연결이 올바르지 않습니다.');
  }

  let longTerm = 0, relearns = 0;
  for (const id of answeredIds) {
    const item = progress[id];
    if (!item || item.stage === 'NEW' || (retryIds.includes(id)
      ? item.relearnCount === 0 || !['MIN_30', 'DAY_3', 'DAY_7'].includes(item.stage)
      : item.knownCount === 0)) {
      throw new Error('학습 응답과 복습 기록이 일치하지 않습니다.');
    }
    if (item.stage === 'LONG_TERM') longTerm++;
    relearns += item.relearnCount;
  }
  // Word counts span all sessions, so they bound the current session from above.
  const r = s.result;
  if (!count(r.total) || !count(r.known) || !count(r.relearn) || !count(r.longTermAdded) ||
    r.total !== answeredIds.length || r.known !== originalIds.length - remainingIds.length ||
    r.relearn < retryIds.length || r.relearn > relearns || r.longTermAdded > longTerm) {
    throw new Error('학습 집계가 올바르지 않습니다.');
  }
  return { level: s.level as HskLevel, originalIds, remainingIds, answeredIds, retryIds,
    result: { total: r.total, known: r.known, relearn: r.relearn, longTermAdded: r.longTermAdded } };
}

export function parseAppData(raw: string): AppData {
  if (raw.length > 5_000_000) throw new Error('파일 크기는 5MB 이하여야 합니다.');
  const x: unknown = JSON.parse(raw);
  if (!record(x) || x.schemaVersion !== 2 || ![10,20,30].includes(x.dailyTarget as number)) throw new Error('지원하지 않는 기록 형식입니다.');
  const progress = parseProgress(JSON.stringify(x.progress));
  if (Object.keys(progress).length > 5400 || !Object.keys(progress).every(validWordId)) throw new Error('어휘 범위를 벗어난 기록입니다.');
  const session = x.session === null ? null : parseSession(x.session, progress);
  const data: AppData = { schemaVersion: 2, progress, dailyTarget: x.dailyTarget as number, session };
  if (x.pausedSessions !== undefined) {
    if (!record(x.pausedSessions)) throw new Error('급수별 학습 기록이 올바르지 않습니다.');
    for (const [key, value] of Object.entries(x.pausedSessions)) {
      const paused = parseSession(value, progress);
      if (String(paused.level) !== key || session?.level === paused.level) {
        throw new Error('급수별 학습 기록이 올바르지 않습니다.');
      }
      data.pausedSessions ??= {};
      data.pausedSessions[paused.level] = paused;
    }
  }
  return data;
}

export function getStudySession(data: AppData, level: HskLevel): StudySession | null {
  return data.session?.level === level ? data.session : data.pausedSessions?.[level] ?? null;
}

export function selectStudyLevel(data: AppData, level: HskLevel): AppData {
  if (data.session?.level === level) return data;
  const paused = { ...data.pausedSessions };
  const next = { ...data, session: paused[level] ?? null };
  delete paused[level];
  if (data.session) paused[data.session.level] = data.session;
  if (Object.keys(paused).length) next.pausedSessions = paused;
  else delete next.pausedSessions;
  return next;
}

export function endStudySession(data: AppData, level: HskLevel): AppData {
  if (!getStudySession(data, level)) return data;
  const paused = { ...data.pausedSessions };
  delete paused[level];
  const next = { ...data };
  if (next.session?.level === level || !next.session) {
    next.session = Object.values(paused)[0] ?? null;
    if (next.session) delete paused[next.session.level];
  }
  if (Object.keys(paused).length) next.pausedSessions = paused;
  else delete next.pausedSessions;
  return next;
}

export function beginStudy(data: AppData, level: HskLevel, ids: string[]): AppData {
  if (!ids.length || ids.length > 30 || new Set(ids).size !== ids.length || !ids.every(id => validWordId(id) && Number(id[3]) === level)) throw new Error('학습 대상을 확인해 주세요.');
  const selected = selectStudyLevel(data, level);
  if (selected.session) return selected;
  return { ...selected, session: { level, originalIds: [...ids], remainingIds: [...ids], answeredIds: [], retryIds: [], result: emptyResult() } };
}
export function answerStudy(data: AppData, answer: StudyAnswer, now = new Date()): { data: AppData; result: StudySessionResult } {
  const s = data.session;
  if (!s) throw new Error('진행 중인 학습이 없습니다.');
  const id = s.remainingIds[0]!;
  const previous = data.progress[id];
  const retry = s.retryIds.includes(id);
  if (answer !== 'KNOWN' && answer !== 'RELEARN') {
    throw new Error('지원하지 않는 학습 응답입니다.');
  }
  const item = retry && previous ? recordSessionRetryAnswer(previous, answer, now) : applyAnswer(previous, answer, now);
  const remainingIds = s.remainingIds.slice(1);
  if (answer === 'RELEARN') remainingIds.push(id);
  const retryIds = s.retryIds.filter(x => x !== id);
  if (answer === 'RELEARN') retryIds.push(id);
  const answeredIds = s.answeredIds.includes(id) ? s.answeredIds : [...s.answeredIds,id];
  const result = {
    total: answeredIds.length,
    known: s.result.known + (answer === 'KNOWN' ? 1 : 0),
    relearn: s.result.relearn + (answer === 'RELEARN' ? 1 : 0),
    longTermAdded: s.result.longTermAdded + (previous?.stage !== 'LONG_TERM' && item.stage === 'LONG_TERM' ? 1 : 0),
  };
  const next = { ...data, progress: { ...data.progress, [id]: item } };
  return { data: remainingIds.length ? { ...next, session: { ...s, remainingIds, retryIds, answeredIds, result } } : endStudySession(next, s.level), result };
}
export function serializeBackup(data: AppData, now = new Date()): string {
  return JSON.stringify({ app: appConfig.expo.name, formatVersion: 1, exportedAt: now.toISOString(), data: parseAppData(JSON.stringify(data)) }, null, 2);
}
export function parseBackup(raw: string): AppData {
  if (raw.length > 5_000_000) throw new Error('파일 크기는 5MB 이하여야 합니다.');
  const x: unknown = JSON.parse(raw);
  if (!record(x) || (x.app !== appConfig.expo.name && x.app !== 'HSK Plus Ultra') || x.formatVersion !== 1 || !validDate(x.exportedAt)) throw new Error('단어판다 백업 파일이 아닙니다.');
  return parseAppData(JSON.stringify(x.data));
}
