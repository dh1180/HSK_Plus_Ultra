import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { matchesWord } from '../lib/search';
import { isStudied } from '../lib/study';
import { COLORS } from '../theme';
import { ProgressMap, VocabularyWord } from '../types';
import { chinese, Icon } from './StudyControls';

interface Props {
  words: VocabularyWord[];
  progress: ProgressMap;
  title: string;
  query: string;
  onChangeQuery: (query: string) => void;
  preview: boolean;
  allLevels?: boolean;
  onSelect: (word: VocabularyWord) => void;
}

export function WordList({ words, progress, title, query, onChangeQuery, preview, allLevels, onSelect }: Props) {
  const { width, fontScale } = useWindowDimensions();
  const [focused, setFocused] = useState(false);
  const [page, setPage] = useState({ title, query, count: 50 });
  const count = page.title === title && page.query === query ? page.count : 50;
  const visible = useMemo(() => query.trim() ? words.filter(word => matchesWord(word, query)) : words, [words, query]);
  const stacked = width / fontScale < 375;

  return (
    <>
      <View style={[styles.field, focused && styles.focused]}>
        <Icon name="search" color={focused ? COLORS.success : COLORS.subtext} />
        <TextInput
          accessibilityLabel="단어 검색"
          placeholder={stacked ? '한자 · 병음 · 뜻' : '한자 · 병음 · 한국어 뜻 검색'}
          placeholderTextColor={COLORS.subtext}
          value={query}
          onChangeText={onChangeQuery}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={styles.input}
        />
        {query.length > 0 && (
          <Pressable accessibilityRole="button" accessibilityLabel="검색어 지우기" onPress={() => onChangeQuery('')} style={styles.clear}>
            <Text style={styles.clearText}>지우기</Text>
          </Pressable>
        )}
      </View>
      <View style={styles.summary} accessibilityLiveRegion="polite">
        <Text style={styles.title}>{title} · {visible.length.toLocaleString()}개</Text>
        <Text style={styles.caption}>{preview ? '미리 보기' : '개별 학습'}</Text>
      </View>
      <View style={styles.list}>
        {visible.length === 0 && (
          <Text style={styles.empty}>{query ? '검색 결과가 없습니다.' : '아직 이 목록에 단어가 없습니다.'}</Text>
        )}
        {visible.slice(0, count).map(word => {
          const draft = word.meaningStatus === 'dictionary-draft';
          const entry = progress[word.id];
          const stage = !isStudied(entry) ? '새 단어' : entry?.stage === 'LONG_TERM' ? '장기 기억' : '복습 중';
          const action = draft ? '참고 열람' : preview ? '미리 보기' : '학습하기';
          const column = stacked || word.word.length > 4;
          return (
            <Pressable
              key={word.id}
              accessibilityRole="button"
              accessibilityLabel={`${word.word}, ${word.pinyin}, ${word.meaningKo}, ${action}`}
              accessibilityHint={`HSK ${word.level} · ${stage}`}
              onPress={() => onSelect(word)}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <View style={[styles.content, column && styles.stacked]}>
                <View style={!column && { width: 100 * fontScale }}>
                  <Text {...chinese} style={styles.word}>{word.word}</Text>
                  <Text style={styles.stage}>{allLevels ? `HSK ${word.level} · ` : ''}{stage}</Text>
                </View>
                <View style={!column && styles.details}>
                  <Text style={styles.pinyin}>{word.pinyin}</Text>
                  <Text style={styles.meaning}>{word.meaningKo}</Text>
                  {draft && <Text style={styles.draft}>뜻 검토 필요 · 참고 열람</Text>}
                </View>
              </View>
              <Icon name="right" />
            </Pressable>
          );
        })}
      </View>
      {count < visible.length && (
        <Pressable
          accessibilityRole="button"
          onPress={() => setPage({ title, query, count: count + 50 })}
          style={({ pressed }) => [styles.more, pressed && styles.pressed]}
        >
          <Text style={styles.title}>더 보기 ({count} / {visible.length})</Text>
        </Pressable>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 14, paddingRight: 8, borderRadius: 14, backgroundColor: COLORS.surface, borderColor: COLORS.line, borderWidth: 1.5 },
  focused: { borderColor: COLORS.success },
  input: { flex: 1, minWidth: 0, minHeight: 48, paddingVertical: 10, paddingHorizontal: 0, color: COLORS.text, fontSize: 15 },
  clear: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  clearText: { color: COLORS.success, fontWeight: '700', fontSize: 13 },
  summary: { minHeight: 48, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12, rowGap: 4, paddingVertical: 10 },
  title: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  caption: { color: COLORS.subtext, fontSize: 13 },
  list: { backgroundColor: COLORS.surface, borderRadius: 18, overflow: 'hidden', borderColor: COLORS.line, borderWidth: 1 },
  row: { paddingHorizontal: 14, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.line },
  content: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12 },
  stacked: { flexDirection: 'column', alignItems: 'stretch', gap: 8 },
  details: { flex: 1, minWidth: 0 },
  word: { color: COLORS.text, fontSize: 22, fontWeight: '700' },
  stage: { color: COLORS.subtext, fontSize: 12, marginTop: 4 },
  pinyin: { color: COLORS.success, fontSize: 14, fontWeight: '600' },
  meaning: { color: COLORS.text, fontSize: 14, marginTop: 4 },
  draft: { color: '#795400', fontSize: 13, marginTop: 4 },
  empty: { textAlign: 'center', color: COLORS.subtext, paddingVertical: 30, paddingHorizontal: 12, fontSize: 14 },
  more: { marginTop: 10, borderRadius: 14, minHeight: 50, alignItems: 'center', justifyContent: 'center', padding: 10, backgroundColor: COLORS.surface, borderColor: COLORS.line, borderWidth: 1 },
  pressed: { backgroundColor: COLORS.mintSoft },
});
