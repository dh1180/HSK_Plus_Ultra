import React from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon, PrimaryAction, useStudyClock } from '../components/StudyControls';
import { StudyPanda } from '../components/StudyPanda';
import { ProgressMap, StudySessionResult } from '../types';
import { COLORS } from '../theme';

interface Props {
  result: StudySessionResult;
  completedIds: string[];
  progress: ProgressMap;
  onDone: () => void;
}

function dateLabel(due: Date, now: Date) {
  if (due <= now) return '지금 복습 가능';
  if (due.toDateString() === now.toDateString()) {
    const time = [due.getHours(), due.getMinutes()].map(n => String(n).padStart(2, '0')).join(':');
    return '오늘 ' + time;
  }
  return `${due.getMonth() + 1}월 ${due.getDate()}일`;
}

export function SummaryScreen({ result, completedIds, progress, onDone }: Props) {
  const { width, height, fontScale } = useWindowDimensions();
  const compact = height < 680 || width / fontScale < 340;
  const now = useStudyClock();
  // Count words, not attempts. A correct retry keeps its original due date.
  const dates = completedIds.flatMap(id => {
    const time = progress[id]?.nextReviewAt;
    return time ? [Date.parse(time)] : [];
  }).sort((a, b) => a - b);
  const schedule = new Map<string, number>();
  for (const time of dates) {
    const label = dateLabel(new Date(time), now);
    schedule.set(label, (schedule.get(label) ?? 0) + 1);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={[styles.page, compact && styles.compact]}>
        <View style={styles.header}>
          <StudyPanda size={compact ? 90 : 136} finished />
          <Text accessibilityRole="header" style={styles.title}>이번 학습 완료</Text>
          <Text style={styles.subtitle}>단어 {result.total}개에 총 {result.known + result.relearn}번 응답했어요.</Text>
        </View>
        <View style={styles.card}>
          <Stat label="학습한 단어" value={result.total} />
          <Stat label="장기 기억으로 이동" value={result.longTermAdded} />
          <View style={styles.divider} />
          <Stat label="알고 있음 응답" unit="회" value={result.known} />
          <Stat label="다시 학습 응답" unit="회" value={result.relearn} />
        </View>
        <View style={styles.schedule}>
          <View style={styles.caption}>
            <Icon name={dates.length ? 'clock' : 'check'} color={COLORS.success} size={19} />
            <Text accessibilityRole="header" style={styles.heading}>다음 복습</Text>
          </View>
          {Array.from(schedule, ([label, count]) => (
            <View key={label} style={styles.row}>
              <Text style={styles.label}>{label}</Text>
              <Text style={styles.value}>{count}개</Text>
            </View>
          ))}
          {!dates.length && <Text style={styles.label}>모두 장기 기억 단계라 예정된 복습이 없어요.</Text>}
        </View>
        <PrimaryAction label="돌아가기" onPress={onDone} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ label, value, unit = '개' }: { label: string; value: number; unit?: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}{unit}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  page: { width: '100%', maxWidth: 600, alignSelf: 'center', padding: 20, paddingBottom: 30, gap: 18 },
  compact: { padding: 13, gap: 12 },
  header: { alignItems: 'center', paddingBottom: 6, gap: 6 },
  title: { textAlign: 'center', fontSize: 26, fontWeight: '800', color: COLORS.text, letterSpacing: -0.5 },
  subtitle: { textAlign: 'center', fontSize: 14, color: COLORS.subtext },
  card: { padding: 18, gap: 12, borderRadius: 18, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.line },
  row: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'space-between' },
  label: { flexShrink: 1, color: COLORS.subtext, fontSize: 15, lineHeight: 22 },
  value: { fontWeight: '800', color: COLORS.ink, fontSize: 17 },
  divider: { height: 1, backgroundColor: COLORS.line },
  schedule: { backgroundColor: COLORS.mintSoft, borderRadius: 18, padding: 18, gap: 10 },
  caption: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heading: { color: COLORS.ink, fontSize: 16, fontWeight: '800', flexShrink: 1 },
});
