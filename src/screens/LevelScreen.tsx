import React, { useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { hero, Icon, LevelMark, PrimaryAction, Tabs, useStudyClock } from '../components/StudyControls';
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
  const wide = Math.min(width, 840) / fontScale >= 690;
  const [tab, setTab] = useState<WordTab>('ALL');
  const [query, setQuery] = useState('');
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const searchTop = useRef(0);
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
  const emptyHints = {
    ALL: '다른 급수의 단어를 확인해 보세요.',
    STUDIED: '학습 카드에서 답한 단어가 여기에 모여요.',
    LONG_TERM: '장기 기억 단계에 도달한 단어가 여기에 모여요.',
    ACTIVE: '다시 볼 단어가 생기면 여기에서 확인할 수 있어요.',
  };

  const openSearch = () => {
    scrollRef.current?.scrollTo({ y: Math.max(searchTop.current - 10, 0), animated: false });
    inputRef.current?.focus();
  };
  const study = (
    <PrimaryAction
      label={queue.words.length ? `${queue.words.length}개 학습하기` : '지금 학습할 단어가 없습니다'}
      disabled={!queue.words.length}
      onPress={onStartStudy}
    />
  );
  const lineup = [
    queue.reviewCount ? `복습 ${queue.reviewCount}개` : '',
    queue.newCount ? `새 단어 ${queue.newCount}개` : '',
  ].filter(Boolean).join(' · ');

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView ref={scrollRef} contentContainerStyle={[styles.page, (compact || width < 365) && styles.smallPage]} keyboardShouldPersistTaps="handled">
        <View style={[styles.nav, compact && styles.shortNav]}>
          <Pressable accessibilityRole="button" accessibilityLabel="급수 선택으로 돌아가기" onPress={onBack}
            style={({ pressed }) => [styles.navButton, pressed && styles.pressed]}>
            <Icon name="left" color={COLORS.ink} size={21} />
          </Pressable>
          <View style={styles.headingGroup}>
            {width / fontScale >= 235 && <LevelMark level={level} size={32} />}
            <Text accessibilityRole="header" style={styles.navTitle}>HSK {level} 단어</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="단어 검색으로 이동" onPress={openSearch}
            style={({ pressed }) => [styles.navButton, pressed && styles.pressed]}>
            <Icon name="search" color={COLORS.ink} size={21} />
          </Pressable>
        </View>

        {resumeCard || (
          <View style={[hero.card, compact && hero.compact, wide && styles.wideHero]}>
            <View style={[styles.plan, compact && styles.tightPlan, wide && styles.column]}>
              <View style={styles.planTop}>
                <View style={styles.kicker}>
                  <Icon name="layers" size={17} color={COLORS.mint} />
                  <Text style={hero.kicker}>자동 학습</Text>
                </View>
                {!!stats.due && <Text style={styles.waiting}>복습 대기 {stats.due.toLocaleString()}개</Text>}
              </View>
              <Text accessibilityRole="header" style={[styles.title, (compact || width / fontScale < 365) && styles.shortTitle]}>
                {lineup || '오늘의 학습 완료'}
              </Text>
              {compact && !wide && study}
              <View style={styles.selector}>
                <Text style={styles.targetLabel}>한 번에 학습할 단어 수</Text>
                <View style={styles.targets}>
                  {[10, 20, 30].map(value => {
                    const selected = dailyTarget === value;
                    return (
                      <Pressable
                        key={value}
                        accessibilityRole="button"
                        accessibilityLabel={`${value}개`}
                        accessibilityState={{ selected }}
                        {...(Platform.OS === 'web' && { 'aria-pressed': selected })}
                        onPress={() => onChangeTarget(value)}
                        style={({ pressed }) => [styles.target, selected && styles.chosen, pressed && styles.pressed]}
                      >
                        {selected && width / fontScale >= 320 && <Icon name="check" color={COLORS.ink} size={15} />}
                        <Text style={[styles.targetText, selected && styles.chosenText]}>{value}개</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>
            {(!compact || wide || !!queue.reviewCount) && (
              <View style={[styles.actions, wide && styles.column]}>
                {(!compact || wide) && study}
                {!!queue.reviewCount && (
                  <Pressable accessibilityRole="button" accessibilityLabel={`복습만 ${queue.reviewCount}개`} onPress={onStartReview}
                    style={({ pressed }) => [styles.review, pressed && styles.pressed]}>
                    <Icon name="repeat" color={COLORS.mint} size={17} />
                    <Text style={styles.reviewText}>복습만 {queue.reviewCount}개</Text>
                  </Pressable>
                )}
              </View>
            )}
          </View>
        )}

        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.heading}>단어장</Text>
          <Text style={styles.note}>신규 {newWords.toLocaleString()}개 · 누적 {cumulativeWords.toLocaleString()}개</Text>
        </View>
        <View onLayout={event => { searchTop.current = event.nativeEvent.layout.y; }} style={styles.tabs}>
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
        {resumeCard && <Text style={styles.hint}>진행 중인 학습을 마칠 때까지 단어장에서는 미리 보기만 가능해요.</Text>}
        {draftCount > 0 && <Text style={styles.hint}>자동 학습 가능 {vocabulary.length - draftCount}개 · 뜻 검토 대기 {draftCount}개</Text>}
        {/* Keep the field at the same scroll position when a search has no results. */}
        <View style={{ minHeight: height }}>
          <WordList
            inputRef={inputRef} words={groups[tab]} title={listTitles[tab]} progress={progress}
            query={query} onChangeQuery={setQuery} preview={!!resumeCard} onSelect={onReviewWord}
            emptyHint={emptyHints[tab]} onShowAll={tab === 'ALL' ? undefined : () => setTab('ALL')}
            note={tab === 'LONG_TERM' && groups.LONG_TERM.length > 0 && !resumeCard
              ? '장기 기억 단어에서 ‘다시 학습’을 누르면 7일 단계로 돌아갑니다.' : undefined}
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
  page: { width: '100%', maxWidth: 840, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 36 },
  smallPage: { paddingHorizontal: 13, paddingTop: 6 },
  nav: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  shortNav: { marginBottom: 6 },
  navButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 16, borderColor: COLORS.line, borderWidth: 1, backgroundColor: COLORS.surface },
  headingGroup: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 6 },
  navTitle: { flexShrink: 1, fontSize: 19, fontWeight: '800', letterSpacing: -0.4, textAlign: 'center', color: COLORS.text },
  wideHero: { flexDirection: 'row', alignItems: 'center', gap: 30 },
  column: { flex: 1, minWidth: 0 },
  plan: { gap: 10 },
  tightPlan: { gap: 7 },
  planTop: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6 },
  kicker: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  waiting: { color: '#DEEBE5', fontSize: 13, fontWeight: '600' },
  title: { fontSize: 25, fontWeight: '800', color: COLORS.surface, letterSpacing: -0.6 },
  shortTitle: { fontSize: 19 },
  selector: { gap: 7, marginTop: 3 },
  targetLabel: { color: '#DEEBE5', fontSize: 13, fontWeight: '600' },
  targets: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.10)', borderRadius: 15, padding: 4, gap: 3 },
  target: { flex: 1, flexDirection: 'row', gap: 4, minHeight: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center', paddingVertical: 5 },
  chosen: { backgroundColor: COLORS.mintSoft },
  targetText: { flexShrink: 1, color: COLORS.surface, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  chosenText: { color: COLORS.ink, fontWeight: '800' },
  pressed: { opacity: 0.7 },
  actions: { gap: 4, justifyContent: 'center' },
  review: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, minHeight: 44 },
  reviewText: { color: COLORS.surface, fontSize: 15, fontWeight: '700', flexShrink: 1 },
  section: { marginTop: 24, marginBottom: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  heading: { fontSize: 19, fontWeight: '800', color: COLORS.text, letterSpacing: -0.4 },
  note: { color: COLORS.subtext, fontSize: 13 },
  tabs: { backgroundColor: COLORS.surface, borderRadius: 16, borderWidth: 1, borderColor: COLORS.line, padding: 3, marginBottom: 12 },
  hint: { color: COLORS.subtext, fontSize: 14, marginBottom: 12 },
  dataNote: { color: COLORS.subtext, fontSize: 13, marginTop: 20 },
});
