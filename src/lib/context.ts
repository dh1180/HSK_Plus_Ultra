import { VOCABULARY } from '../data/vocabulary';
import { VocabularyWord } from '../types';

const seen = new Set<string>();
const ambiguous = new Set<string>();
const entryKey = (word: VocabularyWord) => word.level + '/' + word.word;
for (const entry of VOCABULARY) {
  const key = entryKey(entry);
  if (seen.has(key)) ambiguous.add(key);
  else seen.add(key);
}

// A bare character cannot distinguish the two senses, even with the level shown.
export function needsContext(word: VocabularyWord) {
  return ambiguous.has(entryKey(word));
}
