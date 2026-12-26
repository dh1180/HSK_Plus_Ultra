import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VOCABULARY } from '../src/data/vocabulary';
import { needsContext } from '../src/lib/context';
import { answerStudy, beginStudy, emptyData, parseBackup, serializeBackup } from '../src/lib/state';
import { isDue } from '../src/lib/srs';

test('every ambiguous prompt within a level has a differentiating sentence', () => {
  const groups = new Map<string, Set<string>>();
  for (const w of VOCABULARY.filter(needsContext)) {
    assert.ok(w.exampleZh?.includes(w.word));
    const key = w.level + '/' + w.word;
    const examples = groups.get(key) ?? new Set<string>();
    assert.ok(!examples.has(w.exampleZh!));
    examples.add(w.exampleZh!);
    groups.set(key, examples);
  }
  assert.equal(groups.size, 17);
  for (const examples of groups.values()) assert.equal(examples.size, 2);
});

test('new words either enter long-term memory or return for another attempt with a three-day review', () => {
  const id = 'hsk1-0001';
  const now = new Date('2026-12-01T00:00:00Z');
  const session = beginStudy(emptyData(), 1, [id, 'hsk1-0002']);
  const known = answerStudy(session, 'KNOWN', now);
  assert.deepEqual(known.result, { total: 1, known: 1, relearn: 0, longTermAdded: 1 });
  assert.deepEqual(known.data.session?.remainingIds, ['hsk1-0002']);
  assert.equal(known.data.progress[id]?.stage, 'LONG_TERM');
  assert.equal(known.data.progress[id]?.nextReviewAt, null);
  const { data, result } = answerStudy(session, 'RELEARN', now);
  assert.deepEqual(result, { total: 1, known: 0, relearn: 1, longTermAdded: 0 });
  const restored = parseBackup(serializeBackup(data, now));
  assert.deepEqual(restored.session?.remainingIds, ['hsk1-0002', id]);
  assert.deepEqual(restored.session?.retryIds, [id]);
  assert.equal(restored.progress[id]?.stage, 'DAY_3');
  assert.equal(isDue(restored.progress[id], new Date('2026-12-03T23:59:59Z')), false);
  assert.equal(isDue(restored.progress[id], new Date('2026-12-04T00:00:00Z')), true);
});
