import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { chinese, hero, Icon, PrimaryAction, Tabs, useStudyClock } from '../components/StudyControls';
import { WordList } from '../components/WordList';
import { getLevelVocabulary, VOCABULARY } from '../data/vocabulary';
import { AppData, getStudySession } from '../lib/state';
import { countLevelStats, isStudied } from '../lib/study';
import { COLORS } from '../theme';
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
  const columns = width / fontScale < 315 ? 1 : width / fontScale >= 740 ? 3 : 2;
  const cards = useMemo(() => getCards(data, now), [data, now]);
  const studied = cards.reduce((total, card) => total + card.studied, 0);
  const due = cards.reduce((total, card) => total + card.due, 0);
  const longTerm = cards.reduce((total, card) => total + card.longTerm, 0);

  // A paused session takes precedence. Otherwise prefer due reviews, then
  // the most recently studied level with new words, then the next available level.
  const review = cards.filter(card => card.due > 0 && !card.remaining).sort((a, b) => b.due - a.due)[0];
  const next = cards.filter(card => card.unseen && !card.remaining).sort((a, b) => b.lastReviewed - a.lastReviewed)[0];
  const suggested = review ?? next;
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
              <Text style={styles.settingsText}>설정</Text>
            </Pressable>
          </View>

          {tab === 'home' && (resumeCard || (
            <View style={[hero.card, compact && hero.compact]}>
              <Text style={hero.kicker}>{review ? '오늘의 복습' : next ? '오늘의 학습' : '학습 현황'}</Text>
              <Text accessibilityRole="header" style={[hero.title, compact && styles.shortTitle]}>
                {review ? `복습할 단어 ${due.toLocaleString()}개` : next ? `HSK ${next.level} · 새 단어 ${Math.min(next.unseen, data.dailyTarget)}개` : '새 단어를 모두 봤어요'}
              </Text>
              {!compact && (
                <Text style={hero.detail}>
                  {review ? `복습이 가장 많이 쌓인 ${review.level}급부터 시작해요.`
                    : !suggested ? '단어를 검색해 뜻과 예문을 다시 확인해 보세요.'
                    : suggested.lastReviewed ? '최근 공부한 급수에서 새 단어를 만나 보세요.'
                    : '아래에서 원하는 급수를 고를 수 있어요.'}
                </Text>
              )}
              <PrimaryAction label={button} onPress={start} />
            </View>
          ))}

          {tab === 'search' ? (
            <>
              <Text style={styles.intro}>1~6급 단어를 검색해도 학습 기록은 바뀌지 않아요.</Text>
              <WordList words={VOCABULARY} title="전체 급수" progress={data.progress} query={query}
                onChangeQuery={onQueryChange} preview allLevels onSelect={onPreview} />
            </>
          ) : (
            <>
              {tab === 'stats' && (
                <View style={[hero.card, compact && hero.compact]}>
                  <Text style={hero.kicker}>학습한 단어</Text>
                  <Text accessibilityRole="header" style={hero.title}>{studied.toLocaleString()} / {VOCABULARY.length.toLocaleString()}개</Text>
                  <View style={styles.darkTrack}><View style={[styles.fill, { width: `${studied / VOCABULARY.length * 100}%`, backgroundColor: COLORS.mint }]} /></View>
                  <View style={hero.row}>
                    <Text style={hero.detail}>장기 기억 {longTerm.toLocaleString()}개</Text>
                    <Text style={hero.detail}>복습 대기 {due.toLocaleString()}개</Text>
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
                  const status = remaining ? `이어서 ${remaining}개` : due ? `복습 대기 ${due}개` : unseen ? `새 단어 ${unseen.toLocaleString()}개` : '새 단어 완료';
                  return (
                    <Pressable
                      key={level}
                      accessibilityRole="button"
                      accessibilityLabel={`HSK ${level} 바로가기`}
                      accessibilityHint={`${status}, 학습 ${studied}개, 장기 기억 ${longTerm}개`}
                      onPress={() => onSelectLevel(level)}
                      style={({ pressed }) => [
                        styles.cell, { flexBasis: columns === 1 ? '100%' : columns === 2 ? '48.5%' : '32%' },
                        width < 365 && styles.smallCell,
                        !!remaining && styles.current, pressed && styles.pressed,
                      ]}
                    >
                      <View style={styles.cellTitle}>
                        <Text style={styles.level}>HSK {level}</Text>
                        <Icon name="right" color={remaining ? COLORS.success : COLORS.subtext} />
                      </View>
                      <Text style={[styles.caption, (remaining > 0 || due > 0) && styles.important]}>{status}</Text>
                      {tab === 'stats' && (
                        <>
                          <View style={styles.track}><View style={[styles.fill, { width: `${studied / total * 100}%` }]} /></View>
                          <Text style={styles.value}>{studied.toLocaleString()} / {total.toLocaleString()}개</Text>
                          <Text style={styles.caption}>장기 기억 {longTerm.toLocaleString()}개</Text>
                          {!!remaining && <Text style={styles.caption}>복습 대기 {due.toLocaleString()}개</Text>}
                        </>
                      )}
                    </Pressable>
                  );
                })}
              </View>
              {!!resumeCard && <Text style={styles.note}>다른 급수를 공부해도 급수별로 이어할 수 있어요.</Text>}
            </>
          )}
        </View>
        {short && nav}
      </ScrollView>
      {!short && nav}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { alignItems: 'center' },
  page: { width: '100%', maxWidth: 840, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32 },
  smallPage: { paddingHorizontal: 13, paddingTop: 5 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14, minHeight: 44 },
  shortHeader: { marginBottom: 5, gap: 8 },
  logo: { width: 37, height: 37, borderRadius: 12, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.ink, transform: [{ rotate: '-5deg' }] },
  logoText: { fontSize: 22, color: COLORS.surface, fontWeight: '900' },
  brand: { flex: 1, fontSize: 19, letterSpacing: -0.45, fontWeight: '900', color: COLORS.text },
  settings: { minWidth: 48, minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 6 },
  settingsText: { fontSize: 14, color: COLORS.subtext, fontWeight: '700' },
  shortTitle: { fontSize: 21 },
  intro: { color: COLORS.subtext, fontSize: 14, marginBottom: 14 },
  section: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 24, marginBottom: 12 },
  heading: { color: COLORS.text, fontSize: 19, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  cell: { padding: 16, gap: 7, borderRadius: 17, borderWidth: 1, borderColor: COLORS.line, backgroundColor: COLORS.surface },
  smallCell: { padding: 12 },
  current: { backgroundColor: COLORS.mintSoft, borderColor: '#8BB9AB' },
  cellTitle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  level: { flexShrink: 1, color: COLORS.text, fontSize: 17, fontWeight: '800' },
  caption: { color: COLORS.subtext, fontSize: 13 },
  important: { color: COLORS.success, fontWeight: '700' },
  note: { color: COLORS.subtext, fontSize: 13, marginTop: 16 },
  value: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  track: { height: 5, borderRadius: 5, overflow: 'hidden', backgroundColor: COLORS.line, marginTop: 4 },
  darkTrack: { height: 7, borderRadius: 6, overflow: 'hidden', backgroundColor: '#425956', marginVertical: 4 },
  fill: { height: '100%', backgroundColor: COLORS.success, borderRadius: 5 },
  nav: { width: '100%', alignItems: 'center', borderTopWidth: 1, borderTopColor: COLORS.line, backgroundColor: COLORS.surface },
  navContent: { width: '100%', maxWidth: 840 },
  pressed: { opacity: 0.7 },
});
