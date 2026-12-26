import assert from 'node:assert/strict';
import test from 'node:test';
import { VOCABULARY } from '../src/data/vocabulary';

test('examples read adverbial 地 as de and the animal classifier 只 as zhī', () => {
  const cases = [
    ['hsk4-1088', '频繁地出差', 'pín fán de chū chāi'],
    ['hsk5-2157', '这只鸟', 'zhè zhī niǎo'],
    ['hsk6-3990', '愤怒地走', 'fèn nù de zǒu'],
    ['hsk6-4476', '慢慢地开', 'màn màn de kāi'],
  ] as const;
  for (const [id, phrase, reading] of cases) {
    const card = VOCABULARY.find(w => w.id === id);
    assert.ok(card, id);
    assert.ok(card.exampleZh?.includes(phrase), id);
    assert.ok(card.examplePinyin?.includes(reading), `${id} should read ${phrase} as ${reading}`);
  }
});
