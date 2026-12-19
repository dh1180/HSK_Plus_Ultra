import { VocabularyWord } from '../types';

export function normalizeSearch(value: string) {
  // Keep ü distinct for keyboards that type it as v. Recompose Hangul after
  // stripping tone marks so a match cannot stop halfway through a syllable.
  return value.toLowerCase().normalize('NFD')
    .replace(/u\u0308/gu, 'v')
    .replace(/[\u0300-\u036f\s'’‘ʼ]/gu, '')
    .normalize('NFC');
}

export function matchesWord(word: VocabularyWord, query: string) {
  const needle = normalizeSearch(query);
  if (!needle) return !query.trim();
  if (normalizeSearch(word.word).includes(needle) || normalizeSearch(word.meaningKo).includes(needle)) return true;
  const pinyin = normalizeSearch(word.pinyin);
  return pinyin.includes(needle) || (needle.includes('u') && pinyin.replace(/v/gu, 'u').includes(needle));
}
