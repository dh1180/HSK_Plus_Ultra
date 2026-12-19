import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { StudyPanda } from '../components/StudyPanda';
import { chinese, hero, Icon, LevelMark, PrimaryAction, Tabs, useStudyClock } from '../components/StudyControls';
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
    let unseen = 0, lastReviewed = 0;
    for (const word of words) {
      const item = data.progress[word.id];
      if (item && isStudied(item)) {
        lastReviewed = Math.max(lastReviewed, Date.parse(item.lastReviewedAt) || 0);
      } else if (word.meaningStatus !== 'dictionary-draft') {
        unseen++;
      }
    }
    return {
      level, total: words.length, lastReviewed, unseen,
      remaining: getStudySession(data, level)?.remainingIds.length ?? 0,
      ...countLevelStats(words, data.progress, now),
    };
  });
}

export function HomeScreen({
  data, resumeCard, onSelectLevel, onReview, onSettings, onPreview,
  tab, onTabChange, query, onQueryChange,
}: Props) {
  const now = useStudyClock();
  const { width, height, fontScale } = useWindowDimensions();
  const compact = height / fontScale < 470 || width / fontScale < 300;
  const short = height / fontScale < 255;
  const available = Math.min(width, 840) / fontScale;
  const wide = available >= 700 && width > height;
  const columns = available < 315 ? 1 : available >= 700 ? 3 : 2;
  const cards = useMemo(() => getCards(data, now), [data, now]);
  const studied = cards.reduce((total, card) => total + card.studied, 0);
  const due = cards.reduce((total, card) => total + card.due, 0);
  const longTerm = cards.reduce((total, card) => total + card.longTerm, 0);

  // A paused session takes precedence. Otherwise prefer due reviews, then
  // the most recently studied level with new words, then the next available level.
  const review = cards.filter(card => card.due > 0 && !card.remaining).sort((a, b) => b.due - a.due)[0];
  const next = cards.filter(card => card.unseen && !card.remaining).sort((a, b) => b.lastReviewed - a.lastReviewed)[0];
  const button = review
    ? `HSK ${review.level} 복습만 ${Math.min(data.dailyTarget, review.due)}개 시작`
    : next ? `HSK ${next.level} 시작하기` : '단어 찾아 복습하기';
  const start = () => {
    if (review) onReview(review.level);
    else if (next) onSelectLevel(next.level);
    else onTabChange('search');
  };

  const nav = (
    <View style={styles.nav}>
      <View style={styles.navContent}>
        <Tabs<HomeTab>
          navigation
          label="메인 메뉴"
          selected={tab}
          onChange={onTabChange}
          items={[
            { id: 'home', label: '홈', icon: 'home' },
            { id: 'search', label: '단어 검색', icon: 'search' },
            { id: 'stats', label: '학습 현황', icon: 'stats' },
          ]}
        />
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView key={tab} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
        <View style={[styles.page, (compact || width < 365) && styles.smallPage]}>
          <View style={[styles.header, compact && styles.shortHeader]}>
            {tab === 'home' && (
              <View style={styles.logo} aria-hidden>
                <Text {...chinese} allowFontScaling={false} style={styles.logoText}>汉</Text>
              </View>
            )}
            <Text accessibilityRole="header" accessibilityLabel={tab === 'home' ? 'HSK Plus Ultra' : undefined} style={styles.brand}>
              {tab === 'search' ? '단어 검색' : tab === 'stats' ? '학습 현황' : width / fontScale < 285 ? 'HSK' : 'HSK Plus Ultra'}
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel="설정 · 기록 백업" onPress={onSettings} style={({ pressed }) => [styles.settings, pressed && styles.pressed]}>
              <Icon name="settings" size={22} color={COLORS.ink} />
            </Pressable>
          </View>

          {tab === 'home' && (resumeCard || (
            <View style={[hero.card, compact && hero.compact, wide && styles.widePlan]}>
              <View style={styles.plan}>
                <View style={styles.planCopy}>
                  <View style={styles.line}>
                    <Icon name={review ? 'repeat' : 'book'} color={COLORS.mint} size={17} />
                    <Text style={[hero.kicker, styles.shrink]}>{review ? '오늘의 복습' : next ? '오늘의 학습' : '학습 현황'}</Text>
                  </View>
                  <Text accessibilityRole="header" style={[hero.title, (compact || available < 360) && styles.shortTitle]}>
                    {review ? `복습 대기 ${due.toLocaleString()}개` : next ? `새 단어 ${Math.min(next.unseen, data.dailyTarget)}개` : '새 단어 학습 완료'}
                  </Text>
                  {review && due > review.due && <Text style={hero.detail}>{review.level}급부터 복습해요.</Text>}
                  {!review && !next && <Text style={hero.detail}>단어 검색에서 예문을 다시 볼 수 있어요.</Text>}
                </View>
                {available >= 310 && <StudyPanda size={compact || available < 360 ? 92 : wide ? 135 : available >= 600 ? 174 : 120} />}
              </View>
              <View style={wide && styles.wideAction}><PrimaryAction label={button} onPress={start} /></View>
            </View>
          ))}

          {tab === 'search' ? (
            <View style={{ minHeight: Math.max(height - 60, 1) }}>
              <WordList words={VOCABULARY} title="전체 급수" progress={data.progress} query={query}
                onChangeQuery={onQueryChange} preview allLevels onSelect={onPreview}
                note="미리 본 단어는 학습 기록에 남지 않아요." />
            </View>
          ) : (
            <>
              {tab === 'stats' && (
                <View style={[hero.card, compact && hero.compact]}>
                  <View style={styles.overview}>
                    <View style={styles.planCopy}>
                      <Text style={hero.kicker}>학습한 단어</Text>
                      <View style={styles.baseline}>
                        <Text accessibilityRole="header" style={hero.title}>{studied.toLocaleString()}개</Text>
                        <Text style={hero.detail}>/ {VOCABULARY.length.toLocaleString()}개</Text>
                      </View>
                    </View>
                    <ProgressRing fraction={studied / VOCABULARY.length} />
                  </View>
                  <View style={styles.metrics}>
                    <View style={[styles.metric, available < 275 && styles.fullMetric]}>
                      <View style={styles.line}>
                        <Icon name="star" color={COLORS.yellow} size={16} />
                        <Text style={[hero.detail, styles.shrink]}>장기 기억</Text>
                      </View>
                      <Text style={styles.metricNumber}>{longTerm.toLocaleString()}개</Text>
                    </View>
                    <View style={[styles.metric, available < 275 && styles.fullMetric]}>
                      <View style={styles.line}>
                        <Icon name="clock" color={COLORS.mint} size={16} />
                        <Text style={[hero.detail, styles.shrink]}>복습 대기</Text>
                      </View>
                      <Text style={styles.metricNumber}>{due.toLocaleString()}개</Text>
                    </View>
                  </View>
                </View>
              )}
              <View style={styles.section}>
                <Text accessibilityRole="header" style={styles.heading}>{tab === 'home' ? '급수별 학습' : '급수별 현황'}</Text>
                <Text style={styles.caption}>{tab === 'home' ? 'HSK 3.0' : '학습한 단어 / 전체'}</Text>
              </View>
              <View style={styles.grid}>
                {cards.map(card => {
                  const { level, total, studied, remaining, due, longTerm, unseen } = card;
                  const stats = tab === 'stats';
                  const cols = stats ? (wide ? 2 : 1) : columns;
                  const status = remaining ? `이어서 ${remaining}개` : due ? `복습 대기 ${due.toLocaleString()}개` : unseen ? `새 단어 ${unseen.toLocaleString()}개` : '새 단어 완료';
                  const tight = available < 365;
                  const active = remaining > 0;
                  return (
                    <Pressable key={level} accessibilityRole="button" accessibilityLabel={`HSK ${level} 바로가기`}
                      accessibilityHint={`${status}, 학습 ${studied}개, 장기 기억 ${longTerm}개`}
                      onPress={() => onSelectLevel(level)}
                      style={({ pressed }) => [
                        styles.cell, { flexBasis: cols === 1 ? '100%' : cols === 2 ? '48.5%' : '32%' },
                        tight && styles.smallCell, available >= 680 && !wide && !stats && styles.tabletCell, active && styles.current, pressed && styles.pressed,
                      ]}>
                      <View style={styles.cellTitle}>
                        <LevelMark level={level} size={tight ? 28 : available >= 680 && !wide ? 46 : 35} />
                        <Text style={[styles.level, tight && styles.tightLevel]}>HSK {level}</Text>
                        {stats && available >= 290 && <Text style={styles.value}>{studied.toLocaleString()} / {total.toLocaleString()}</Text>}
                        <Icon name="right" color={active ? COLORS.success : COLORS.subtext} size={16} />
                      </View>
                      {stats && available < 290 && <Text style={styles.value}>{studied.toLocaleString()} / {total.toLocaleString()}</Text>}
                      {stats ? (
                        <>
                          <View style={styles.track}>
                            <View style={[styles.fill, { width: `${studied / total * 100}%`, backgroundColor: LEVEL_META[level].accent }]} />
                          </View>
                          <View style={styles.breakdown}>
                            <Text style={styles.caption}>장기 기억 {longTerm.toLocaleString()}개</Text>
                            <Text style={[styles.caption, due > 0 && styles.important]}>복습 대기 {due.toLocaleString()}개</Text>
                          </View>
                        </>
                      ) : (
                        <View style={styles.line}>
                          {(active || due > 0) && <Icon name={active ? 'clock' : 'repeat'} size={15} color={COLORS.success} />}
                          <Text style={[styles.caption, styles.shrink, (active || due > 0) && styles.important]}>{status}</Text>
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}
        </View>
        {short && nav}
      </ScrollView>
      {!short && nav}
    </SafeAreaView>
  );
}

function ProgressRing({ fraction }: { fraction: number }) {
  // Never round an unfinished vocabulary up to 100%.
  const value = fraction > 0 && fraction < 0.001 ? '<0.1' : (Math.floor(fraction * 1000) / 10).toString();
  const length = 2 * Math.PI * 35;
  return (
    <View style={styles.ring} accessible accessibilityLabel={`전체 학습률 ${value}%`}>
      <Svg viewBox="0 0 80 80" width={80} height={80}>
        <Circle cx={40} cy={40} r={35} fill="none" stroke="#42635D" strokeWidth={7} />
        {fraction > 0 && (
          <Circle cx={40} cy={40} r={35} fill="none" stroke={COLORS.yellow} strokeWidth={7}
            strokeDasharray={[length, length]} strokeDashoffset={length * (1 - fraction)} transform="rotate(-90 40 40)" />
        )}
      </Svg>
      <Text maxFontSizeMultiplier={1.2} style={styles.percent}>{value}%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { alignItems: 'center' },
  page: { width: '100%', maxWidth: 840, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32 },
  smallPage: { paddingHorizontal: 13, paddingTop: 5 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14, minHeight: 44 },
  shortHeader: { marginBottom: 5, gap: 8 },
  logo: { width: 35, height: 35, borderRadius: 11, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.yellow, transform: [{ rotate: '-6deg' }] },
  logoText: { fontSize: 21, color: COLORS.ink, fontWeight: '900', includeFontPadding: false },
  brand: { flex: 1, fontSize: 21, letterSpacing: -0.6, fontWeight: '800', color: COLORS.text },
  settings: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center', marginRight: -7 },
  plan: { flexDirection: 'row', alignItems: 'center', flexGrow: 1, gap: 6 },
  planCopy: { flexGrow: 1, flexShrink: 1, gap: 8 },
  shrink: { flexShrink: 1 },
  shortTitle: { fontSize: 21 },
  widePlan: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 28, gap: 32 },
  wideAction: { width: '38%' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  overview: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
  baseline: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 7 },
  ring: { width: 80, height: 80, alignItems: 'center', justifyContent: 'center' },
  percent: { position: 'absolute', color: COLORS.surface, fontSize: 15, fontWeight: '800' },
  metrics: { borderTopWidth: 1, borderTopColor: '#42635D', paddingTop: 14, flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  metric: { flexGrow: 1, flexBasis: '46%', minWidth: 96, gap: 4 },
  fullMetric: { flexBasis: '100%' },
  metricNumber: { fontSize: 19, fontWeight: '800', color: COLORS.surface },
  section: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 25, marginBottom: 12 },
  heading: { color: COLORS.text, fontSize: 19, letterSpacing: -0.4, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 11 },
  cell: { padding: 15, gap: 11, borderRadius: 18, borderWidth: 1, borderColor: COLORS.line, backgroundColor: COLORS.surface },
  smallCell: { padding: 11, gap: 8 },
  tabletCell: { gap: 21, padding: 22 },
  current: { backgroundColor: COLORS.mintSoft, borderColor: '#76B79E' },
  cellTitle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  level: { flex: 1, color: COLORS.text, fontSize: 17, fontWeight: '800' },
  tightLevel: { fontSize: 15 },
  caption: { color: COLORS.subtext, fontSize: 13, lineHeight: 19 },
  important: { color: COLORS.success, fontWeight: '700' },
  value: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  breakdown: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6 },
  track: { height: 6, borderRadius: 5, overflow: 'hidden', backgroundColor: COLORS.line },
  fill: { height: '100%', borderRadius: 5 },
  nav: { width: '100%', alignItems: 'center', borderTopWidth: 1, borderTopColor: COLORS.line, backgroundColor: COLORS.surface },
  navContent: { width: '100%', maxWidth: 840 },
  pressed: { opacity: 0.7 },
});
