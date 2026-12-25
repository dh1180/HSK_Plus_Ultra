import React from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { COLORS, LEVEL_META } from '../theme';
import { HskLevel } from '../types';
import { Text } from './Text';
import { LevelBook } from './LevelBook';
import { Icon } from './Icon';

interface RecordByLevel {
  level: HskLevel;
  total: number;
  studied: number;
  due: number;
  longTerm: number;
  firstDue: number;
}

function rate(count: number, total: number) {
  const ratio = count / total;
  return ratio > 0 && ratio < 0.001 ? '0.1% 미만' : Math.floor(ratio * 1000) / 10 + '%';
}

export function ProgressOverview({ levels, onSelect }: {
  levels: RecordByLevel[];
  onSelect: (level: HskLevel) => void;
}) {
  const { width, fontScale } = useWindowDimensions();
  const compact = width / fontScale < 335;
  const tiny = width / fontScale < 270;
  const sum = (key: 'total' | 'studied' | 'due' | 'longTerm') => levels.reduce((n, item) => n + item[key], 0);
  const studied = sum('studied'), total = sum('total'), due = sum('due'), known = sum('longTerm');
  const first = Math.min(...levels.map(l => l.firstDue));
  const soonest = Number.isFinite(first) ? new Date(first).toLocaleString('ko-KR', {
    month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit',
  }) : '';
  return (
    <>
      <View style={styles.header}>
        <Text style={styles.caption}>전체 {total.toLocaleString()}개 중 학습한 단어</Text>
        <View style={styles.amount}>
          <Text style={styles.total}>{studied.toLocaleString()}개</Text>
          <Text style={styles.percent}>{rate(studied, total)}</Text>
        </View>
        <View style={styles.bar} accessibilityRole="progressbar" accessibilityLabel="전체 학습률"
          accessibilityValue={{ min: 0, now: studied, max: total }}>
          <View style={{ backgroundColor: COLORS.success, width: `${known * 100 / total}%` }} />
          <View style={{ backgroundColor: '#F5BD22', width: `${(studied - known) * 100 / total}%` }} />
        </View>
        <View style={styles.key}>
          {[
            ['장기 기억', known, COLORS.success],
            ['복습 중', studied - known, '#F5BD22'],
            ['새 단어', total - studied, '#D7D8D1'],
          ].map(([label, n, color]) => (
            <View key={label} style={[styles.metric, tiny && styles.flat]}>
              <View style={styles.legend}>
                <View style={[styles.dot, { backgroundColor: String(color) }]} />
                <Text style={styles.meta}>{label}</Text>
              </View>
              <Text style={[styles.figure, compact && styles.small]}>{n!.toLocaleString()}개</Text>
            </View>
          ))}
        </View>
        <View style={styles.next}>
          <Icon name={due || soonest ? 'clock' : 'book'} size={18} color={COLORS.ink} />
          <Text style={styles.hint}>{due ? `지금 복습할 단어가 ${due.toLocaleString()}개 있어요.`
            : soonest ? '다음 복습  ' + soonest : studied ? '예정된 복습이 없어요.' : '학습을 시작하면 진도가 여기에 쌓여요.'}</Text>
        </View>
      </View>
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.title}>급수별 현황</Text>
        <Text style={styles.meta}>학습한 단어 / 전체</Text>
      </View>
      <View style={styles.rows}>
        {levels.map(({ level, total, studied, longTerm, due }, i) => (
          <Pressable key={level} accessibilityRole="button" accessibilityLabel={`HSK ${level} 바로가기`}
            accessibilityHint={`${total}개 중 ${studied}개 학습, 장기 기억 ${longTerm}개, 복습 대기 ${due}개`}
            onPress={() => onSelect(level)}
            style={({ pressed }) => [styles.row, i > 0 && styles.divide, pressed && styles.pressed]}>
            {!tiny && <LevelBook level={level} size={compact ? 32 : 38} />}
            <View style={styles.details}>
              <View style={styles.line}>
                <Text style={styles.label}>HSK {level}급</Text>
                <Text style={styles.number}>{studied.toLocaleString()} / {total.toLocaleString()}</Text>
              </View>
              <View style={styles.track}>
                <View style={{ height: '100%', width: `${studied * 100 / total}%`, backgroundColor: LEVEL_META[level].accent }} />
              </View>
              <View style={styles.line}>
                <Text style={styles.meta}>장기 기억 {longTerm.toLocaleString()}개</Text>
                <Text style={[styles.meta, !!due && styles.waiting]}>복습 대기 {due.toLocaleString()}개</Text>
              </View>
            </View>
            <Icon name="right" size={16} color={COLORS.muted} />
          </Pressable>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: 14, paddingBottom: 20 },
  caption: { fontSize: 15, fontWeight: '600', color: COLORS.subtext },
  amount: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 12, marginTop: 4 },
  total: { fontSize: 37, fontWeight: '800', letterSpacing: -1.2, color: COLORS.ink },
  percent: { fontSize: 18, color: COLORS.success, fontWeight: '700' },
  bar: { height: 14, borderRadius: 7, overflow: 'hidden', backgroundColor: '#E3E4DD', flexDirection: 'row', marginVertical: 17 },
  key: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10 },
  metric: { gap: 5, flex: 1 },
  flat: { flexBasis: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { height: 9, width: 9, borderRadius: 3 },
  figure: { fontSize: 20, fontWeight: '800', color: COLORS.ink },
  small: { fontSize: 17 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: COLORS.yellowSoft, padding: 14, borderRadius: 13, marginTop: 21 },
  hint: { color: COLORS.ink, flex: 1, fontSize: 14, fontWeight: '600', lineHeight: 20 },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, marginTop: 6, marginBottom: 14 },
  rows: { backgroundColor: COLORS.surface, borderRadius: 18, overflow: 'hidden' },
  row: { flexDirection: 'row', gap: 13, alignItems: 'center', paddingHorizontal: 14, paddingVertical: 17 },
  details: { flex: 1, gap: 7 },
  line: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: 6 },
  label: { fontSize: 16, fontWeight: '800', color: COLORS.ink },
  number: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  track: { height: 5, borderRadius: 3, overflow: 'hidden', backgroundColor: COLORS.paper },
  meta: { color: COLORS.subtext, fontSize: 13 },
  waiting: { color: COLORS.danger, fontWeight: '600' },
  pressed: { backgroundColor: COLORS.paper },
  divide: { borderTopWidth: 1, borderTopColor: COLORS.paper },
});
