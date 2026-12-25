import React, { useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { isLoaded } from 'expo-font';
import { Text } from './Text';
import { matchesWord } from '../lib/search';
import { isStudied } from '../lib/study';
import { COLORS, LEVEL_META } from '../theme';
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
  inputRef?: React.RefObject<React.ComponentRef<typeof TextInput> | null>;
  note?: string;
  emptyHint?: string;
  onShowAll?: () => void;
  onSelect: (word: VocabularyWord) => void;
}

const pageSize = 50;

export function WordList({
  words, progress, title, query, onChangeQuery, preview, allLevels,
  inputRef, note, emptyHint, onShowAll, onSelect,
}: Props) {
  const { width, fontScale } = useWindowDimensions();
  const localInput = useRef<React.ComponentRef<typeof TextInput>>(null);
  const field = inputRef ?? localInput;
  const [focused, setFocused] = useState(false);
  const [level, setLevel] = useState(0);
  const [page, setPage] = useState({ title, query, count: pageSize });
  const pageKey = title + '/' + level;
  const count = page.title === pageKey && page.query === query ? page.count : pageSize;
  const searching = !!query.trim();
  const visible = useMemo(() => {
    const group = level ? words.filter(word => word.level === level) : words;
    return query.trim() ? group.filter(word => matchesWord(word, query)) : group;
  }, [words, query, level]);
  const rows = visible.slice(0, count);
  const available = Math.min(width, 840) / fontScale;
  const narrow = available < 310;
  const wide = available >= 680;
  const clear = () => {
    onChangeQuery('');
    field.current?.focus();
  };

  return (
    <>
      <View style={[styles.field, focused && styles.focused]}>
        <Icon name="search" size={20} color={focused ? COLORS.success : COLORS.subtext} />
        <TextInput
          ref={field}
          accessibilityLabel="단어 검색"
          accessibilityHint="한자, 병음 또는 한국어 뜻으로 검색합니다."
          placeholder={available < 215 ? '단어 검색' : available < 365 ? '한자 · 병음 · 뜻' : '한자 · 병음 · 한국어 뜻 검색'}
          placeholderTextColor={COLORS.subtext}
          value={query}
          onChangeText={onChangeQuery}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.input, isLoaded('Paper') && { fontFamily: 'Paper' },
            Platform.OS === 'web' && { outlineStyle: 'solid', outlineWidth: 0, outlineColor: 'transparent' }]}
        />
        {!!query && (
          <Pressable accessibilityRole="button" accessibilityLabel="검색어 지우기" onPress={clear}
            style={({ pressed }) => [styles.clear, pressed && styles.pressed]}>
            <View style={styles.clearCircle}><Icon name="close" size={14} color={COLORS.ink} /></View>
          </Pressable>
        )}
      </View>
      {allLevels && (
        <View style={styles.filters} accessibilityRole="radiogroup" accessibilityLabel="검색 급수">
          {[0, 1, 2, 3, 4, 5, 6].map(n => (
            <Pressable key={n} accessibilityRole="radio" accessibilityLabel={n ? 'HSK ' + n + '급' : '전체 급수'}
              accessibilityState={{ checked: n === level }} aria-checked={n === level}
              onPress={() => setLevel(n)}
              style={({ pressed }) => [styles.filter, available < 310 && styles.half,
                n === level && styles.scope, pressed && { opacity: 0.65 }]}>
              <Text style={[styles.filterLabel, n === level && styles.selected]}>{n ? n + '급' : '전체'}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={styles.summary} accessibilityLiveRegion="polite" aria-live="polite">
        <Text style={styles.title}>
          {searching ? '검색 결과' : level ? 'HSK ' + level + '급' : title}
          <Text style={styles.count}>  {visible.length.toLocaleString()}개</Text>
        </Text>
        <View style={styles.mode}>
          <Icon name={preview ? 'book' : 'layers'} size={15} />
          <Text style={styles.caption}>{preview ? '미리 보기' : '개별 학습'}</Text>
        </View>
      </View>
      {note && !!visible.length && <Text style={styles.note}>{note}</Text>}

      <View style={styles.list}>
        {!visible.length && (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Icon name={searching ? 'search' : 'book'} color={COLORS.success} size={25} />
            </View>
            <Text accessibilityRole="header" style={styles.emptyTitle}>
              {searching ? '검색 결과가 없습니다.' : '아직 이 목록에 단어가 없습니다.'}
            </Text>
            <Text style={styles.emptyHint}>
              {searching ? '검색어를 줄이거나 성조 없이 병음으로 찾아보세요.' : emptyHint}
            </Text>
            {(onShowAll || !!level) && (
              <Pressable accessibilityRole="button" onPress={level ? () => setLevel(0) : onShowAll}
                style={({ pressed }) => [styles.showAll, pressed && styles.pressed]}>
                <Text style={styles.showAllText}>{level ? '전체 급수에서 검색' : searching ? '전체 단어에서 검색' : '전체 단어 보기'}</Text>
                <Icon name="arrow" color={COLORS.success} size={16} />
              </Pressable>
            )}
          </View>
        )}

        {rows.map((word, index) => {
          const draft = word.meaningStatus === 'dictionary-draft';
          const entry = progress[word.id];
          const studied = isStudied(entry);
          const stage = !studied ? '새 단어' : entry.stage === 'LONG_TERM' ? '장기 기억' : '복습 중';
          const stageColor = !studied ? COLORS.subtext : entry.stage === 'LONG_TERM' ? COLORS.success : '#895909';
          const action = draft ? '참고 열람' : preview ? '미리 보기' : '학습하기';
          const stacked = narrow || word.word.length > 4;
          const meta = LEVEL_META[word.level];

          return (
            <Pressable
              key={word.id}
              accessibilityRole="button"
              accessibilityLabel={`${word.word}, ${word.pinyin}, ${word.meaningKo}, ${action}`}
              accessibilityHint={`HSK ${word.level} · ${stage}`}
              onPress={() => onSelect(word)}
              style={({ pressed }) => [
                styles.row,
                width < 365 && styles.smallRow,
                index > 0 && styles.divider,
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.content, stacked && styles.stacked]}>
                <View style={stacked ? styles.stackedHead : { width: (wide ? 128 : 100) * fontScale }}>
                  <Text {...chinese} style={styles.word}>{word.word}</Text>
                  <View style={styles.meta}>
                    {allLevels && (
                      <View style={[styles.level, { backgroundColor: meta.soft }]}>
                        <Text style={styles.levelText}>HSK {word.level}</Text>
                      </View>
                    )}
                    {(!allLevels || studied) && (
                      <View style={styles.stage}>
                        {!allLevels && <View style={[styles.dot, { backgroundColor: studied ? stageColor : '#A4B5AD' }]} />}
                        <Text style={[styles.stageText, { color: stageColor }]}>{stage}</Text>
                      </View>
                    )}
                  </View>
                </View>
                <View style={[!stacked && styles.details, wide && styles.wideDetails]}>
                  <Text style={[styles.pinyin, wide && styles.widePinyin]}>{word.pinyin}</Text>
                  <View style={wide && styles.translation}>
                    <Text style={styles.meaning}>{word.meaningKo}</Text>
                    {draft && <Text style={styles.draft}>뜻 검토 필요 · 참고 열람</Text>}
                  </View>
                </View>
              </View>
              <Icon name="right" size={16} color={COLORS.subtext} />
            </Pressable>
          );
        })}
      </View>

      {count < visible.length && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`더 보기 (${count} / ${visible.length})`}
          onPress={() => setPage({ title: pageKey, query, count: count + pageSize })}
          style={({ pressed }) => [styles.more, pressed && styles.pressed]}
        >
          <Text style={styles.title}>더 보기 ({count} / {visible.length})</Text>
          <Icon name="down" size={16} />
        </Pressable>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', flexWrap: 'wrap', paddingVertical: 6, rowGap: 4 },
  filter: { flex: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 13, paddingVertical: 5 },
  half: { flexBasis: '25%' },
  scope: { backgroundColor: COLORS.ink },
  filterLabel: { fontSize: 14, fontWeight: '600', color: COLORS.subtext },
  selected: { color: COLORS.surface, fontWeight: '800' },
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 14, paddingRight: 4, borderRadius: 16, backgroundColor: COLORS.surface, borderColor: COLORS.line, borderWidth: 2 },
  focused: { borderColor: COLORS.ink },
  input: { flex: 1, minWidth: 0, minHeight: 46, paddingVertical: 9, paddingHorizontal: 0, color: COLORS.text, fontSize: 16 },
  clear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  clearCircle: { height: 24, width: 24, borderRadius: 12, backgroundColor: COLORS.line, alignItems: 'center', justifyContent: 'center' },
  summary: { minHeight: 45, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 10, rowGap: 4, paddingVertical: 9 },
  title: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  count: { color: COLORS.ink, fontWeight: '800' },
  mode: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  caption: { color: COLORS.subtext, fontSize: 13, fontWeight: '600' },
  note: { color: COLORS.subtext, fontSize: 14, marginBottom: 12 },
  list: { backgroundColor: COLORS.surface, borderRadius: 18, overflow: 'hidden', borderColor: COLORS.line, borderWidth: 1 },
  row: { paddingHorizontal: 16, paddingVertical: 11, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 10 },
  smallRow: { paddingHorizontal: 11, gap: 6 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: COLORS.line },
  content: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  stacked: { flexDirection: 'column', alignItems: 'stretch', gap: 6 },
  stackedHead: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 10, rowGap: 4 },
  word: { color: COLORS.ink, lineHeight: 32, fontSize: 22, fontWeight: '700' },
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 5, rowGap: 2, marginTop: 3 },
  level: { borderRadius: 6, paddingHorizontal: 5, paddingVertical: 1 },
  levelText: { fontWeight: '800', color: COLORS.ink, fontSize: 11 },
  stage: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  stageText: { fontSize: 12, fontWeight: '600' },
  details: { flex: 1, minWidth: 0, gap: 3 },
  wideDetails: { flexDirection: 'row', gap: 24, alignItems: 'center' },
  pinyin: { color: COLORS.success, fontSize: 15, fontWeight: '600' },
  widePinyin: { flex: 2, minWidth: 0, fontSize: 15 },
  translation: { flex: 3, minWidth: 0 },
  meaning: { color: COLORS.text, fontSize: 15, lineHeight: 21 },
  draft: { color: '#795400', fontSize: 13, marginTop: 4 },
  empty: { alignItems: 'center', paddingVertical: 26, paddingHorizontal: 18, gap: 8 },
  emptyIcon: { width: 48, height: 48, borderRadius: 17, backgroundColor: COLORS.mintSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  emptyTitle: { textAlign: 'center', color: COLORS.text, fontWeight: '700', fontSize: 16 },
  emptyHint: { textAlign: 'center', color: COLORS.subtext, fontSize: 14 },
  showAll: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44, paddingHorizontal: 12, borderRadius: 12, backgroundColor: COLORS.mintSoft, marginTop: 4 },
  showAllText: { color: COLORS.success, fontSize: 14, fontWeight: '700', flexShrink: 1 },
  more: { flexDirection: 'row', gap: 8, marginTop: 10, borderRadius: 15, minHeight: 50, alignItems: 'center', justifyContent: 'center', padding: 10, backgroundColor: COLORS.surface, borderColor: COLORS.line, borderWidth: 1 },
  pressed: { backgroundColor: COLORS.mintSoft },
});
