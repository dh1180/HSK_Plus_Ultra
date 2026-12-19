import assert from 'node:assert/strict';
import test from 'node:test';
import sourceReport from '../data/official-source-audit.json';
import manifest from '../data/review/manifest.json';
import contextBatch from '../data/review/context-review.json';
import snapshot from '../src/data/generated-hsk.json';
import { HSK1_VOCABULARY, VOCABULARY } from '../src/data/vocabulary';

const byId = new Map(VOCABULARY.map(word => [word.id, word]));
const get = (id: string) => {
  const word = byId.get(id);
  assert.ok(word, id);
  return word;
};

test('published parts of speech cover the official rows without inventing missing labels', () => {
  for (const row of snapshot.words) {
    const label = get(row.id).partOfSpeech;
    assert.equal(Boolean(label), Boolean(row.partOfSpeechZh), row.id);
    if (label) assert.doesNotMatch(label, /\p{Script=Han}/u, row.id);
  }
  assert.equal(HSK1_VOCABULARY.filter(word => word.partOfSpeech).length, 294);
  assert.equal(get('hsk1-0001').partOfSpeech, '동사');
  assert.equal(get('hsk5-2459').partOfSpeech, '의성어·감탄사');
  assert.equal(get('hsk6-4948').partOfSpeech, '의성어');
});

test('example readings follow the sense, word boundary and aspect in context', () => {
  const readings: [string[], string][] = [
    [['hsk4-1056', 'hsk6-5319'], 'jié guǒ'],
    [['hsk4-1879', 'hsk5-2410'], 'qiē cài'],
    [['hsk5-2484'], 'jǐ zhī hóu zi'],
    [['hsk5-3166'], 'chuān zhe'],
    [['hsk5-3241', 'hsk6-4903', 'hsk6-5188'], 'hěn cháng'],
    [['hsk6-3797', 'hsk6-5090', 'hsk6-5248'], 'dào le'],
    [['hsk6-3799'], 'chù chù'],
    [['hsk6-4084'], 'pìn qǐng wéi'],
    [['hsk6-4149'], 'hǎo chù hé huài chù'],
    [['hsk6-4576'], 'kè rén cān guān'],
    [['hsk6-4664'], 'hòu tóu nǎo'],
    [['hsk6-4895', 'hsk6-5050', 'hsk6-5219'], 'zhòng zhe'],
  ];
  for (const [ids, reading] of readings) {
    for (const id of ids) assert.ok(get(id).examplePinyin?.includes(reading), id);
  }
  assert.match(get('hsk3-0726').examplePinyin!, /jiē guǒ shí/);
  assert.match(get('hsk5-2607').examplePinyin!, /zā jǐn/);
});

test('replacement examples teach the published pronunciation with accurate attribution', () => {
  const replacements: [string, string, RegExp, RegExp][] = [
    ['hsk4-1818', 'xiě', /피/, /yǒu xiě/],
    ['hsk6-3878', 'dǎochē', /환승/, /dǎo chē/],
    ['hsk6-5254', 'zhā', /찌르다/, /zhā dào/],
  ];
  for (const [id, pinyin, meaning, reading] of replacements) {
    const word = get(id);
    assert.equal(word.pinyin, pinyin);
    assert.match(word.meaningKo, meaning);
    assert.match(word.examplePinyin!, reading);
    assert.match(word.exampleSource!, /자체 작성/);
  }
  assert.match(get('hsk6-3788').exampleKo!, /기꺼이 힘을 보태려/);
  assert.match(get('hsk6-4309').exampleKo!, /비로소 지금의 모습/);
  assert.match(get('hsk5-2621').exampleKo!, /명반으로 꼽힌다/);
  for (const id of ['hsk5-2292', 'hsk6-3839']) {
    assert.match(get(id).exampleKo!, /주먹다짐/);
    assert.match(get(id).exampleSource!, /no7z.*CC BY-SA/);
  }
});

test('translations preserve the outcome, earned credits and star status of the player', () => {
  for (const id of ['hsk5-2212', 'hsk5-2856', 'hsk5-3274']) {
    assert.match(get(id).exampleKo!, /합의/);
  }
  assert.match(get('hsk5-3309').exampleKo!, /20학점을 이수/);
  assert.match(get('hsk6-4198').exampleKo!, /스타 선수/);
});

test('the context batch and the source report refer to the current editorial ledger', () => {
  const checked = new Map(manifest.entries.map(entry => [entry.id, entry]));
  assert.equal(contextBatch.reviewedCount, contextBatch.entries.length);
  assert.equal(new Set(contextBatch.entries.map(entry => entry.id)).size, 40);
  for (const entry of contextBatch.entries) {
    assert.equal(checked.get(entry.id)?.contentHash, entry.contentHash, entry.id);
  }
  const coverage = sourceReport.editorialCoverage;
  assert.equal(coverage.reviewedEntries, manifest.entries.filter(e => e.decision === 'reviewed').length);
  assert.equal(coverage.totalEntries, snapshot.words.length);
});
