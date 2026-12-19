import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { VOCABULARY } from '../src/data/vocabulary';
import { matchesWord } from '../src/lib/search';
import { applyAnswer } from '../src/lib/srs';
import {
  answerStudy, beginStudy, emptyData, endStudySession, getStudySession, parseAppData,
  parseBackup, selectStudyLevel, serializeBackup, type AppData,
} from '../src/lib/state';
import {
  loadAppData, replaceAppData, resetStudyData, saveAppData, STATE_KEY, StorageConflictError,
} from '../src/lib/storage';
import { buildStudyQueue, countLevelStats } from '../src/lib/study';

const now = new Date('2026-11-05T01:00:00Z');
const first = 'hsk1-0001', second = 'hsk1-0002', left = 'hsk2-0500';
const studied = answerStudy(beginStudy(emptyData(), 2, [left]), 'KNOWN', now).data;

// Run the web AsyncStorage adapter against a separate store per test. A direct
// change to records simulates a completed save from a second browser tab.
function webStore(t: TestContext) {
  const records = new Map<string, string>();
  const localStorage = {
    records, failWrite: false, failRemove: false,
    getItem(key: string) { return records.get(key) ?? null; },
    setItem(key: string, value: string) {
      if (this.failWrite) throw new Error('disk full');
      records.set(key, value);
    },
    removeItem(key: string) {
      if (this.failRemove) throw new Error('legacy removal failed');
      records.delete(key);
    },
    saved() { return parseAppData(records.get(STATE_KEY)!); },
  };
  Object.assign(globalThis, { window: { localStorage }, document: {} });
  t.after(() => {
    Reflect.deleteProperty(globalThis, 'window');
    Reflect.deleteProperty(globalThis, 'document');
  });
  return localStorage;
}

test('a stale target change retains the other tab’s answer, including after a failed write', async t => {
  const store = webStore(t);
  const stale = { ...await loadAppData(), dailyTarget: 10 };
  store.records.set(STATE_KEY, JSON.stringify(studied));
  store.failWrite = true;
  await assert.rejects(saveAppData(stale), /disk full/);
  assert.deepEqual(store.saved(), studied);
  store.failWrite = false;
  const merged = await saveAppData(stale);
  assert.deepEqual(merged, { ...studied, dailyTarget: 10 });
  assert.deepEqual(await loadAppData(), merged);
});

test('a competing answer blocks pending writes and retries until the latest session is used', async t => {
  const store = webStore(t);
  const active = beginStudy(emptyData(), 1, [first, second]);
  store.records.set(STATE_KEY, JSON.stringify(active));
  const local = answerStudy(await loadAppData(), 'KNOWN', now).data;
  const remote = answerStudy(active, 'RELEARN', now).data;
  store.records.set(STATE_KEY, JSON.stringify(remote));
  const conflict = (error: unknown) => {
    assert.ok(error instanceof StorageConflictError);
    assert.deepEqual(error.latest, remote);
    return true;
  };
  await Promise.all([
    assert.rejects(saveAppData(local), conflict),
    assert.rejects(saveAppData(answerStudy(local, 'KNOWN', now).data), conflict),
  ]);
  await assert.rejects(saveAppData(local), conflict);
  assert.deepEqual(store.saved(), remote);
  const next = answerStudy(await loadAppData(), 'KNOWN', now).data;
  assert.deepEqual(await saveAppData(next), next);
  assert.deepEqual(store.saved(), next);
});

test('a concurrent settings edit does not overwrite the study queue or the new target', async t => {
  const store = webStore(t);
  const starting = beginStudy(await loadAppData(), 1, [first]);
  store.records.set(STATE_KEY, JSON.stringify({ ...emptyData(), dailyTarget: 30 }));
  assert.deepEqual(await saveAppData(starting), { ...starting, dailyTarget: 30 });
  assert.deepEqual(store.saved(), { ...starting, dailyTarget: 30 });
});

test('reset commits once and legacy cleanup is retried without reviving any old study records', async t => {
  const store = webStore(t);
  const legacy = 'hsk-plus-ultra:progress:v1';
  store.records.set(legacy, JSON.stringify(studied.progress));
  assert.deepEqual(await loadAppData(), studied);
  await replaceAppData(studied);
  store.failWrite = true;
  await assert.rejects(resetStudyData(), /disk full/);
  assert.deepEqual(store.saved(), studied);
  assert.ok(store.records.has(legacy));
  store.failWrite = false;
  store.failRemove = true;
  await resetStudyData();
  assert.deepEqual(store.saved(), emptyData());
  await saveAppData({ ...emptyData(), dailyTarget: 10 });
  assert.deepEqual(store.saved(), { ...emptyData(), dailyTarget: 10 });
  store.failRemove = false;
  assert.deepEqual(await loadAppData(), { ...emptyData(), dailyTarget: 10 });
  assert.equal(store.records.has(legacy), false);
});

test('corrupt local data remains untouched until an explicit valid restore', async t => {
  const store = webStore(t);
  store.records.set(STATE_KEY, '{');
  await assert.rejects(loadAppData());
  await assert.rejects(replaceAppData({ ...studied, dailyTarget: 999 }));
  assert.equal(store.getItem(STATE_KEY), '{');
  await replaceAppData(parseBackup(serializeBackup(studied)));
  assert.deepEqual(await loadAppData(), studied);
});

test('nested backup metadata cannot request removal of legacy data', async t => {
  const store = webStore(t);
  const legacy = 'hsk-plus-ultra:progress:v1';
  store.records.set(legacy, JSON.stringify(studied.progress));
  const backup = JSON.parse(serializeBackup(studied));
  backup.data.progress[left].legacyCleanupPending = true;
  await replaceAppData(parseBackup(JSON.stringify(backup)));
  await loadAppData();
  assert.ok(store.records.has(legacy));
});

test('a 0.3.0 JSON backup keeps its three-day review and resumes at the next unanswered card', async t => {
  webStore(t);
  // Capture the original file format independently of the current exporter.
  const backup = {
    app: 'HSK Plus Ultra', formatVersion: 1, exportedAt: '2026-11-05T01:01:00.000Z',
    data: {
      schemaVersion: 2, dailyTarget: 10,
      progress: {
        [first]: {
          stage: 'DAY_3', nextReviewAt: '2026-11-08T01:00:00.000Z',
          lastReviewedAt: '2026-11-05T01:00:00.000Z', seenCount: 1, knownCount: 1, relearnCount: 0,
        },
      },
      session: {
        level: 1, originalIds: [first, second], remainingIds: [second], answeredIds: [first], retryIds: [],
        result: { total: 1, known: 1, relearn: 0, longTermAdded: 0 },
      },
    },
  };
  await replaceAppData(parseBackup(JSON.stringify(backup)));
  const restored = await loadAppData();
  assert.deepEqual(restored, backup.data);
  const done = answerStudy(restored, 'KNOWN', new Date('2026-11-05T01:02:00Z'));
  assert.deepEqual(done.result, { total: 2, known: 2, relearn: 0, longTermAdded: 1 });
  assert.equal(done.data.session, null);
  assert.equal(done.data.progress[second]?.stage, 'LONG_TERM');
  await saveAppData(done.data);
  const saved = await loadAppData();
  assert.deepEqual(saved.progress[first], backup.data.progress[first]);
  const due = new Date(backup.data.progress[first].nextReviewAt);
  const words = VOCABULARY.filter(w => w.id === first || w.id === second);
  assert.equal(buildStudyQueue(words, saved.progress, 10, new Date(due.getTime() - 1)).reviewCount, 0);
  assert.deepEqual(buildStudyQueue(words, saved.progress, 10, due).words.map(w => w.id), [first]);
});

test('switching levels and backing up preserve outstanding retries and promote a remaining session', () => {
  const retrying = answerStudy(beginStudy(emptyData(), 1, [first, second]), 'RELEARN', now).data;
  const other = beginStudy(retrying, 2, [left]);
  const copy = parseBackup(serializeBackup(other, now));
  assert.deepEqual(getStudySession(copy, 1), retrying.session);
  assert.deepEqual(selectStudyLevel(copy, 1).session, retrying.session);
  assert.deepEqual(endStudySession(copy, 2), retrying);
  assert.deepEqual(endStudySession(copy, 1).session, other.session);
  const done = answerStudy(copy, 'KNOWN', now);
  assert.deepEqual(done.result, { total: 1, known: 1, relearn: 0, longTermAdded: 1 });
  assert.deepEqual(done.data.session, retrying.session);
  assert.equal(done.data.pausedSessions, undefined);
  assert.equal(done.data.progress[left]?.nextReviewAt, null);
  const retry = answerStudy(done.data, 'KNOWN', now);
  assert.deepEqual(retry.data.session?.remainingIds, [first]);
  const complete = answerStudy(retry.data, 'KNOWN', now);
  assert.equal(complete.data.session, null);
  assert.equal(complete.data.progress[first]?.nextReviewAt, '2026-11-08T01:00:00.000Z');
});

test('backup validation rejects impossible dates, counts, retries and duplicate or mismatched levels', () => {
  const retrying = answerStudy(beginStudy(emptyData(), 1, [first, second]), 'RELEARN', now).data;
  const valid = answerStudy(retrying, 'KNOWN', now).data;
  const corruptions: ((data: AppData) => void)[] = [
    d => { d.session!.result.longTermAdded = 2; },
    d => { d.session!.result.relearn = 500; },
    d => { d.progress[first] = applyAnswer(undefined, 'KNOWN', now); },
    d => { d.progress[first]!.lastReviewedAt = '2026-02-30T00:00:00Z'; },
    d => { d.progress[first]!.nextReviewAt = '0'; },
    d => { d.progress[first]!.seenCount = d.progress[first]!.relearnCount = 0; },
    d => { d.progress[first]!.seenCount = d.progress[first]!.relearnCount = Number.MAX_SAFE_INTEGER; },
    d => { d.pausedSessions = { 1: d.session! }; },
    d => { d.pausedSessions = { 2: d.session! }; },
  ];
  for (const corrupt of corruptions) {
    const backup = JSON.parse(serializeBackup(valid, now));
    corrupt(backup.data);
    assert.throws(() => parseBackup(JSON.stringify(backup)));
  }
  assert.deepEqual(parseBackup(serializeBackup(valid, now)), valid);
});

test('an unanswered NEW record counts only as a new word', () => {
  const word = VOCABULARY[0]!;
  const progress = { [word.id]: {
    stage: 'NEW' as const, seenCount: 0, knownCount: 0, relearnCount: 0,
    lastReviewedAt: now.toISOString(), nextReviewAt: null,
  } };
  const restored = parseBackup(serializeBackup({ ...emptyData(), progress }, now));
  assert.deepEqual(countLevelStats([word], restored.progress), { studied: 0, longTerm: 0, due: 0 });
  assert.equal(buildStudyQueue([word], restored.progress, 10).newCount, 1);
});

test('pinyin keyboard variants match and Hangul searches respect syllable boundaries', () => {
  const find = (word: string) => VOCABULARY.find(item => item.word === word)!;
  for (const [word, query] of [['可爱', 'keai'], ['可爱', "ke'ai"], ['女', 'nv'], ['女儿', "nv'er"],
    ['旅游', 'lvyou'], ['旅游', 'luyou'], ['苹果', '사과']] as const) {
    assert.equal(matchesWord(find(word), query), true);
  }
  assert.equal(matchesWord(find('使馆'), '사과'), false);
  assert.equal(matchesWord(find('使馆'), '대사관'.normalize('NFD')), true);
  for (const word of VOCABULARY) {
    const plain = word.pinyin.normalize('NFD').replace(/[\u0300-\u036f\s’']/gu, '');
    assert.ok(matchesWord(word, plain), word.word);
    const keyboard = word.pinyin.normalize('NFD').replace(/u\u0308/gu, 'v').replace(/[\u0300-\u036f\s]/gu, '').replace(/’/gu, "'");
    assert.ok(matchesWord(word, keyboard), word.word);
  }
});
