import React, { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { hero, Icon, PrimaryAction, Tabs, useStudyClock } from '../components/StudyControls';
import { WordList } from '../components/WordList';
import { getLevelVocabulary } from '../data/vocabulary';
import { buildStudyQueue, countLevelStats, isStudied } from '../lib/study';
import { COLORS, LEVEL_META } from '../theme';
import { HskLevel, ProgressMap, VocabularyWord } from '../types';

type WordTab = 'ALL' | 'STUDIED' | 'LONG_TERM' | 'ACTIVE';

interface Props {
  level: HskLevel;
  progress: ProgressMap;
  dailyTarget: number;
  onChangeTarget: (value: number) => void;
  onBack: () => void;
  onStartStudy: () => void;
  onStartReview: () => void;
  resumeCard: React.ReactNode;
  onReviewWord: (word: VocabularyWord) => void;
}

export function LevelScreen({
  level, progress, dailyTarget, onChangeTarget, onBack,
  onStartStudy, onStartReview, resumeCard, onReviewWord,
}: Props) {
  const { height, width, fontScale } = useWindowDimensions();
  const compact = height / fontScale < 470 || width / fontScale < 300;
  const [tab, setTab] = useState<WordTab>('ALL');
  const [query, setQuery] = useState('');
  const now = useStudyClock();
  const vocabulary = useMemo(() => getLevelVocabulary(level), [level]);
  const { newWords, cumulativeWords } = LEVEL_META[level];
  const groups = useMemo(() => {
    const studied = vocabulary.filter(word => isStudied(progress[word.id]));
    return {
      ALL: vocabulary, STUDIED: studied,
      LONG_TERM: studied.filter(word => progress[word.id]?.stage === 'LONG_TERM'),
      ACTIVE: studied.filter(word => progress[word.id]?.stage !== 'LONG_TERM'),
    };
  }, [vocabulary, progress]);
  const draftCount = useMemo(() => vocabulary.filter(word => word.meaningStatus === 'dictionary-draft').length, [vocabulary]);
  const stats = useMemo(() => countLevelStats(vocabulary, progress, now), [vocabulary, progress, now]);
  const queue = useMemo(() => buildStudyQueue(vocabulary, progress, dailyTarget, now), [vocabulary, progress, dailyTarget, now]);
  const listTitles = { ALL: `HSK ${level} 전체 단어`, STUDIED: '학습한 단어', LONG_TERM: '장기 기억 단어', ACTIVE: '복습 중 단어' };
  const study = (
    <PrimaryAction
      label={queue.words.length ? `${queue.words.length}개 학습하기` : '지금 학습할 단어가 없습니다'}
      disabled={!queue.words.length}
      onPress={onStartStudy}
    />
  );

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={[styles.page, (compact || width < 365) && styles.smallPage]} keyboardShouldPersistTaps="handled">
        <View style={[styles.nav, compact && styles.shortNav]}>
          <Pressable accessibilityRole="button" accessibilityLabel="급수 선택으로 돌아가기" onPress={onBack} style={styles.back}>
            <Icon name="left" color={COLORS.ink} />
          </Pressable>
          <Text accessibilityRole="header" style={styles.navTitle}>HSK {level} 단어</Text>
          <View style={styles.spacer} />
        </View>

        {resumeCard || (
          <View style={[hero.card, compact && hero.compact]}>
            <View style={hero.row}>
              <Text style={[hero.kicker, hero.flex]}>자동 학습 · 복습 우선</Text>
              <Text style={hero.detail}>복습 대기 {stats.due.toLocaleString()}개</Text>
            </View>
            <Text accessibilityRole="header" style={[styles.title, compact && styles.shortTitle]}>
              새 단어 {queue.newCount}개 · 복습 {queue.reviewCount}개
            </Text>
            {compact && study}
            <Text style={hero.detail}>한 번에 학습할 단어 수</Text>
            <View style={styles.targets}>
              {[10, 20, 30].map(value => {
                const selected = dailyTarget === value;
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    {...(Platform.OS === 'web' && { 'aria-pressed': selected })}
                    onPress={() => onChangeTarget(value)}
                    style={({ pressed }) => [styles.target, selected && styles.chosen, pressed && styles.pressed]}
                  >
                    <Text style={[styles.targetText, selected && styles.chosenText]}>{value}개</Text>
                  </Pressable>
                );
              })}
            </View>
            {!compact && study}
            {!!queue.reviewCount && (
              <Pressable accessibilityRole="button" onPress={onStartReview}
                style={({ pressed }) => [styles.review, pressed && styles.pressed]}>
                <Text style={styles.targetText}>복습만 {queue.reviewCount}개</Text>
                <Icon name="arrow" color={COLORS.mint} />
              </Pressable>
            )}
          </View>
        )}

        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.heading}>단어장</Text>
          <Text style={styles.note}>신규 {newWords.toLocaleString()} · 누적 {cumulativeWords.toLocaleString()}개</Text>
        </View>
        <View style={styles.tabs}>
          <Tabs<WordTab>
            label="단어 목록 필터"
            selected={tab}
            onChange={setTab}
            items={[
              { id: 'ALL', label: `전체 ${vocabulary.length}` },
              { id: 'STUDIED', label: `학습 ${groups.STUDIED.length}` },
              { id: 'LONG_TERM', label: `장기 ${groups.LONG_TERM.length}` },
              { id: 'ACTIVE', label: `복습 ${groups.ACTIVE.length}` },
            ]}
          />
        </View>
        {resumeCard && <Text style={styles.hint}>이 급수의 학습을 마칠 때까지 목록에서는 미리 보기만 가능해요.</Text>}
        {draftCount > 0 && <Text style={styles.hint}>자동 학습 가능 {vocabulary.length - draftCount}개 · 뜻 검토 대기 {draftCount}개</Text>}
        {tab === 'LONG_TERM' && groups.LONG_TERM.length > 0 && !resumeCard && (
          <Text style={styles.hint}>장기 기억 단어에서 ‘다시 학습’을 누르면 7일 단계로 돌아갑니다.</Text>
        )}
        {/* Reserve a viewport below the search field even when there are zero matches. */}
        <View style={{ minHeight: height }}>
          <WordList
            words={groups[tab]} title={listTitles[tab]} progress={progress}
            query={query} onChangeQuery={setQuery} preview={!!resumeCard} onSelect={onReviewWord}
          />
          <Text style={styles.dataNote}>
            1~6급 어휘의 뜻·용법·예문·번역·병음은 AI로 검토했습니다. 기기에서 읽어 주는 발음은 표기된 병음과 다를 수 있습니다.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  page: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32 },
  smallPage: { paddingHorizontal: 13, paddingTop: 5 },
  nav: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  shortNav: { marginBottom: 5 },
  back: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  navTitle: { flex: 1, fontSize: 19, fontWeight: '800', textAlign: 'center', color: COLORS.text },
  spacer: { width: 44 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.surface, letterSpacing: -0.4 },
  shortTitle: { fontSize: 17 },
  targets: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  target: { flex: 1, minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: '#829590', justifyContent: 'center', alignItems: 'center', paddingVertical: 6 },
  chosen: { backgroundColor: COLORS.mint, borderColor: COLORS.mint },
  targetText: { color: COLORS.surface, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  chosenText: { color: COLORS.ink, fontWeight: '900' },
  pressed: { opacity: 0.75 },
  review: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44, marginBottom: -10 },
  section: { marginTop: 24, marginBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  heading: { fontSize: 19, fontWeight: '800', color: COLORS.text },
  note: { color: COLORS.subtext, fontSize: 13 },
  tabs: { backgroundColor: COLORS.surface, borderRadius: 15, borderWidth: 1, borderColor: COLORS.line, padding: 3, marginBottom: 12 },
  hint: { color: COLORS.subtext, fontSize: 14, marginBottom: 12 },
  dataNote: { color: COLORS.subtext, fontSize: 13, marginTop: 20 },
});
