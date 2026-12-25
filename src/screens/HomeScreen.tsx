import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '../components/Text';
import { Foothills, Wordmark } from '../components/Jacket';
import { StudyPanda } from '../components/StudyPanda';
import { LevelBook } from '../components/LevelBook';
import { Icon, PrimaryAction, Tabs, useStudyClock } from '../components/StudyControls';
import { ProgressOverview } from '../components/ProgressOverview';
import { WordList } from '../components/WordList';
import { getLevelVocabulary, VOCABULARY } from '../data/vocabulary';
import { AppData, getStudySession } from '../lib/state';
import { countLevelStats, isStudied } from '../lib/study';
import { COLORS, LEVEL_META } from '../theme';
import { HskLevel, VocabularyWord } from '../types';

export type HomeTab = 'home' | 'search' | 'stats';

interface Props {
  data: AppData;
  resumeCard: React.ReactNode;
  onStart: (level: HskLevel) => void;
  onSelectLevel: (level: HskLevel) => void;
  onReview: (level: HskLevel) => void;
  onSettings: () => void;
  onPreview: (word: VocabularyWord) => void;
  tab: HomeTab;
  onTabChange: (tab: HomeTab) => void;
  query: string;
  onQueryChange: (value: string) => void;
}

const levels: HskLevel[] = [1, 2, 3, 4, 5, 6];
const vocabulary = levels.map(level => ({ level, words: getLevelVocabulary(level) }));

function getCards(data: AppData, now: Date) {
  return vocabulary.map(({ level, words }) => {
    let unseen = 0, lastReviewed = 0, firstDue = Infinity;
    for (const word of words) {
      const item = data.progress[word.id];
      if (item && isStudied(item)) {
        if (item.nextReviewAt) firstDue = Math.min(firstDue, Date.parse(item.nextReviewAt));
        lastReviewed = Math.max(lastReviewed, Date.parse(item.lastReviewedAt) || 0);
      } else if (word.meaningStatus !== 'dictionary-draft') {
        unseen++;
      }
    }
    return {
      level, total: words.length, lastReviewed, unseen, firstDue,
      remaining: getStudySession(data, level)?.remainingIds.length ?? 0,
      ...countLevelStats(words, data.progress, now),
    };
  });
}

export function HomeScreen({
  data, resumeCard, onStart, onSelectLevel, onReview, onSettings, onPreview,
  tab, onTabChange, query, onQueryChange,
}: Props) {
  const now = useStudyClock();
  const { width, height, fontScale } = useWindowDimensions();
  const available = Math.min(width, 880) / fontScale;
  const tiny = available < 305;
  const narrow = available < 365;
  const short = height / fontScale < 255;
  const wide = available >= 690;
  const tablet = width >= 700;
  const upright = wide && height >= 880;
  const cards = useMemo(() => getCards(data, now), [data, now]);

  // Follow the same priority order as the queue. Starting here skips setup.
  const review = cards.filter(c => c.due && !c.remaining).sort((a, b) => b.due - a.due)[0];
  const next = cards.filter(c => c.unseen && !c.remaining).sort((a, b) => b.lastReviewed - a.lastReviewed)[0];
  const plan = review ?? next;
  const count = Math.min(data.dailyTarget, review ? review.due : next?.unseen ?? 0);
  const firstDue = Math.min(...cards.map(c => c.firstDue));
  const action = review ? `HSK ${review.level} 복습만 ${count}개 시작`
    : next ? `HSK ${next.level} 시작하기` : '단어 찾아보기';
  const start = () => {
    if (review) onReview(review.level);
    else if (next) onStart(next.level);
    else onTabChange('search');
  };
  const nav = (
    <SafeAreaView edges={['bottom']} style={styles.nav}>
      <View style={styles.navContent}>
        <Tabs<HomeTab> navigation label="메인 메뉴" selected={tab} onChange={onTabChange} items={[
          { id: 'home', label: '홈', icon: 'home' },
          { id: 'search', label: '단어 검색', icon: 'search' },
          { id: 'stats', label: '학습 현황', icon: 'stats' },
        ]} />
      </View>
    </SafeAreaView>
  );

  const main = tab === 'home';
  const gutter = width < 360 ? 16 : tablet ? 32 : 22;
  const header = (
    <View style={[styles.header, narrow && styles.tightHeader]}>
      {main ? <Wordmark small={width < 265} /> : (
        <Text accessibilityRole="header" style={styles.heading}>{tab === 'search' ? '단어 검색' : '학습 현황'}</Text>
      )}
      <Pressable accessibilityRole="button" accessibilityLabel="설정 · 기록 백업" onPress={onSettings}
        style={({ pressed }) => [styles.settings, pressed && styles.pressed]}>
        <Icon name="settings" size={23} color={COLORS.ink} />
      </Pressable>
    </View>
  );
  const size = wide ? 212 : tiny ? 0 : Math.round(Math.min(202, width * (narrow ? 0.40 : 0.425)));
  const recommended = (
    <View style={[styles.plan, wide && styles.widePlan]}>
      <View style={styles.planRow}>
        <View style={styles.planCopy}>
          <Text style={styles.kicker}>{plan ? `HSK ${plan.level}급  ·  오늘의 ${review ? '복습' : '학습'}` : 'HSK 1–6급'}</Text>
          <Text accessibilityRole="header" style={[styles.planTitle, narrow && styles.smallTitle, wide && styles.largeTitle]}>
            {plan ? `${review ? '복습 단어' : '새 단어'} ${count}개` : '모두 익혔어요'}
          </Text>
          {review && review.due > count && <Text style={styles.helper}>지금 복습할 단어 {review.due.toLocaleString()}개</Text>}
          {!plan && <Text style={styles.helper}>{Number.isFinite(firstDue)
            ? '다음 복습  ' + new Date(firstDue).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })
            : '단어장에서 다시 볼 단어를 찾아보세요.'}</Text>}
        </View>
        {size > 0 && <View style={styles.art}><StudyPanda size={size} finished={!plan} /></View>}
      </View>
      <View style={wide && styles.quickAction}>
        <PrimaryAction label={review ? '복습 시작하기' : next ? '학습 시작하기' : '단어 찾아보기'}
          accessibilityLabel={action} onPress={start} />
      </View>
    </View>
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.safe, main && styles.top]}>
      <ScrollView key={tab} style={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {main ? (
          <View style={styles.cover}>
            <Foothills />
            <View style={[styles.page, { paddingHorizontal: gutter }]}>
              {header}
              {resumeCard || recommended}
            </View>
          </View>
        ) : null}
        <View style={[styles.body, main && styles.shelf]}>
          <View style={[styles.page, { paddingHorizontal: gutter }]}>
            {!main && header}
            {tab === 'search' ? (
              <View style={{ minHeight: height }}>
                <WordList words={VOCABULARY} title="전체 급수" progress={data.progress} query={query}
                  onChangeQuery={onQueryChange} preview allLevels onSelect={onPreview}
                  note="미리 본 단어는 학습 기록에 남지 않아요." />
              </View>
            ) : tab === 'stats' ? (
              <ProgressOverview levels={cards} onSelect={onSelectLevel} />
            ) : (
              <>
                <View style={styles.section}>
                  <Text accessibilityRole="header" style={styles.shelfTitle}>급수별 단어장</Text>
                  <Text style={styles.meta}>HSK 3.0  ·  {VOCABULARY.length.toLocaleString()}개</Text>
                </View>
                <View style={styles.grid}>
                  {cards.map(({ level, remaining, due, studied, total, unseen }) => {
                    const label = remaining ? `이어서 ${remaining}개` : due ? `복습 ${due.toLocaleString()}개` :
                      unseen ? `${total.toLocaleString()}단어` : '학습 완료';
                    const current = !!remaining;
                    const tight = narrow && !tiny;
                    return (
                      <Pressable key={level} accessibilityRole="button" accessibilityLabel={`HSK ${level} 바로가기`}
                        accessibilityHint={`${label}, ${total}개 중 ${studied}개 학습`}
                        onPress={() => onSelectLevel(level)}
                        style={({ pressed }) => [
                          styles.cell, { flexBasis: tiny ? '100%' : wide ? '32%' : '48.5%' },
                          tight && styles.tightCell, wide && styles.largeCell, upright && styles.upright,
                          current && styles.current, pressed && styles.pressed,
                        ]}>
                        <LevelBook level={level} size={upright ? 92 : wide ? 57 : tight ? 35 : 44} />
                        <View style={upright ? styles.centered : styles.spine}>
                          <Text style={[styles.level, tight && styles.tightLevel]}>HSK {level}급</Text>
                          <Text style={[styles.meta, tight && styles.tightMeta, (current || due > 0) && styles.active]}>
                            {label}
                          </Text>
                          {studied > 0 && (
                            <View style={[styles.track, upright && { width: 95 }]}>
                              <View style={[styles.fill, { width: `${studied / total * 100}%`, backgroundColor: LEVEL_META[level].accent }]} />
                            </View>
                          )}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            )}
          </View>
        </View>
        {short && nav}
      </ScrollView>
      {!short && nav}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  top: { backgroundColor: COLORS.yellow },
  scroll: { flex: 1, backgroundColor: COLORS.background },
  page: { width: '100%', maxWidth: 880, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 68, gap: 10 },
  tightHeader: { minHeight: 58 },
  settings: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -9 },
  heading: { flex: 1, color: COLORS.ink, fontWeight: '800', fontSize: 25, letterSpacing: -0.9 },
  cover: { backgroundColor: COLORS.yellow, paddingBottom: 54, overflow: 'hidden' },
  plan: { gap: 11, paddingTop: 5 },
  widePlan: { flexDirection: 'row', gap: 32, alignItems: 'center', paddingTop: 0 },
  planRow: { flexGrow: 1, flexShrink: 1, flexDirection: 'row', alignItems: 'center', minHeight: 105 },
  planCopy: { flex: 1, gap: 7, paddingVertical: 10 },
  art: { marginRight: -7 },
  kicker: { fontWeight: '600', color: '#51421A', fontSize: 15 },
  planTitle: { color: COLORS.ink, fontSize: 32, fontWeight: '800', letterSpacing: -1.4 },
  smallTitle: { fontSize: 25, letterSpacing: -0.9 },
  largeTitle: { fontSize: 39 },
  helper: { fontSize: 14, color: '#51421A', lineHeight: 20 },
  quickAction: { width: '32%' },
  body: { backgroundColor: COLORS.background, paddingBottom: 30 },
  shelf: { marginTop: -28, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 25 },
  section: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 15 },
  shelfTitle: { color: COLORS.text, fontWeight: '800', fontSize: 20, letterSpacing: -0.7 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  cell: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, gap: 12, minHeight: 97,
    borderWidth: 1, borderColor: '#EDECE5', paddingHorizontal: 13, paddingVertical: 15, borderRadius: 18,
    boxShadow: '0 2px 4px rgba(49, 47, 30, 0.04)' },
  tightCell: { paddingHorizontal: 10, paddingVertical: 12, minHeight: 79, gap: 9 },
  largeCell: { minHeight: 117, paddingHorizontal: 20, gap: 18 },
  current: { borderColor: '#CBA237', backgroundColor: '#FFF9E4' },
  upright: { flexDirection: 'column', justifyContent: 'center', minHeight: 225, gap: 16, paddingVertical: 22 },
  centered: { alignItems: 'center', gap: 5 },
  spine: { flex: 1, gap: 5 },
  level: { fontSize: 17, color: COLORS.ink, letterSpacing: -0.47, fontWeight: '800' },
  tightLevel: { fontSize: 15 },
  meta: { color: COLORS.subtext, fontSize: 13, fontWeight: '500' },
  tightMeta: { fontSize: 12 },
  active: { color: COLORS.success, fontWeight: '700' },
  track: { backgroundColor: '#EAE9E3', height: 4, borderRadius: 3, overflow: 'hidden', marginTop: 2, maxWidth: 100 },
  fill: { height: 4, borderRadius: 3 },
  nav: { width: '100%', borderTopWidth: 1, borderTopColor: COLORS.line, backgroundColor: COLORS.surface },
  navContent: { width: '100%', maxWidth: 760, alignSelf: 'center' },
  pressed: { opacity: 0.7 },
});
