import { SafeAreaView } from 'react-native-safe-area-context';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StudySessionResult } from '../types';
import { COLORS } from '../theme';

interface Props {
  result: StudySessionResult;
  onDone: () => void;
}

export function SummaryScreen({ result, onDone }: Props) {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>✓</Text>
        </View>
        <Text style={styles.title}>이번 학습 완료</Text>
        <Text style={styles.subtitle}>단어 {result.total}개에 총 {result.known + result.relearn}번 응답했어요.</Text>

        <View style={styles.card}>
          <Stat label="학습한 단어" value={result.total} />
          <Stat label="익힘 · 알고 있음 응답" value={result.known} />
          <Stat label="다시 학습 응답" value={result.relearn} />
          <Stat label="새로 장기 기억에 들어간 단어" value={result.longTermAdded} />
        </View>

        <View style={styles.ruleBox}>
          <Text style={styles.ruleTitle}>다음 복습</Text>
          <Text style={styles.ruleText}>
            새 단어에서 ‘오늘 익힘’을 고르면 3일 뒤에 다시 만나요. ‘알고 있음’을 고른 새 단어는 장기 기억으로 분류돼요. 다시 나온 단어를 맞히면 기존 복습 일정이 유지돼요.
          </Text>
        </View>

        <Pressable accessibilityRole="button" onPress={onDone} style={({ pressed }) => [styles.button, pressed && { opacity: 0.85 }]}>
          <Text style={styles.buttonText}>돌아가기</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  page: { flexGrow: 1, width: '100%', maxWidth: 640, alignSelf: 'center', padding: 22 },
  badge: { width: 66, height: 66, borderRadius: 33, backgroundColor: COLORS.yellowSoft, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 30, color: COLORS.ink, fontWeight: '900' },
  title: { textAlign: 'center', marginTop: 18, fontSize: 27, fontWeight: '900', color: COLORS.text },
  subtitle: { textAlign: 'center', marginTop: 7, fontSize: 13, color: COLORS.subtext },
  card: { marginTop: 20, flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' },
  stat: { width: '48%', minHeight: 77, gap: 3, padding: 12, borderRadius: 16, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.line, justifyContent: 'space-between' },
  statLabel: { color: COLORS.text, fontSize: 13, fontWeight: '700' },
  statValue: { color: COLORS.text, fontSize: 23, fontWeight: '900' },
  ruleBox: { marginTop: 16, backgroundColor: COLORS.mintSoft, borderRadius: 18, padding: 16 },
  ruleTitle: { color: COLORS.text, fontWeight: '800', fontSize: 12 },
  ruleText: { color: COLORS.subtext, fontSize: 14, lineHeight: 22, marginTop: 5 },
  button: { marginTop: 22, minHeight: 54, backgroundColor: COLORS.yellow, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: COLORS.text, fontSize: 16, fontWeight: '900' },
});
