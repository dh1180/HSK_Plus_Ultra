import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { COLORS } from '../theme';
import { chinese, hero, PrimaryAction } from './StudyControls';

interface Props {
  level: number;
  total: number;
  remaining: number;
  retryCount: number;
  nextWord?: string;
  onResume: () => void;
  onEnd: () => void;
}

export function ResumeCard({ level, total, remaining, retryCount, nextWord, onResume, onEnd }: Props) {
  const [confirmEnd, setConfirmEnd] = useState(false);
  const { height, width, fontScale } = useWindowDimensions();
  const compact = height / fontScale < 470 || width / fontScale < 300;
  const completed = total - remaining;
  const resume = (
    <PrimaryAction
      label={`HSK ${level} 이어하기`}
      accessibilityLabel="중단한 학습 이어하기"
      onPress={onResume}
    />
  );

  return (
    <View style={[hero.card, compact && hero.compact]}>
      {confirmEnd ? (
        <>
          <Text accessibilityRole="header" style={hero.title}>HSK {level} 학습을 종료할까요?</Text>
          <Text style={hero.detail}>답변 기록은 유지됩니다. 남은 {remaining}개의 이어하기만 사라집니다.</Text>
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" onPress={() => setConfirmEnd(false)} style={styles.secondary}>
              <Text style={styles.cancel}>취소</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={onEnd} style={styles.secondary}>
              <Text style={styles.danger}>세션 종료 확인</Text>
            </Pressable>
          </View>
        </>
      ) : (
        <>
          <View style={styles.top}>
            <Text style={[hero.kicker, hero.flex]}>{compact ? `HSK ${level}` : `HSK ${level} · 이어서 학습`}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="남은 세션 종료 · 답변 기록은 유지"
              onPress={() => setConfirmEnd(true)}
              style={({ pressed }) => [styles.end, pressed && styles.pressed]}
            >
              <Text style={styles.endLabel}>학습 종료</Text>
            </Pressable>
          </View>
          <Text accessibilityRole="header" style={[hero.title, compact && styles.shortTitle]}>{remaining}개 남았어요</Text>
          {compact && resume}
          {nextWord && (
            <View style={hero.row}>
              <Text style={hero.detail}>이어서 볼 단어</Text>
              <Text {...chinese} style={styles.word}>{nextWord}</Text>
            </View>
          )}
          <View style={styles.progress}>
            <Text style={styles.count}>{completed} / {total}개 완료 · {remaining}개 남음{retryCount > 0 ? ` · 다시 학습 ${retryCount}개 포함` : ''}</Text>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${completed / total * 100}%` }]} />
            </View>
          </View>
          {!compact && resume}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: -9 },
  end: { minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8, marginRight: -6 },
  endLabel: { color: '#D4E3DE', fontSize: 13, fontWeight: '600' },
  pressed: { opacity: 0.7 },
  word: { flexShrink: 1, fontSize: 21, fontWeight: '700', color: COLORS.surface },
  shortTitle: { fontSize: 21 },
  progress: { gap: 8, marginVertical: 4 },
  count: { color: '#EBF4EF', fontSize: 13, fontWeight: '600' },
  track: { height: 6, borderRadius: 6, overflow: 'hidden', backgroundColor: '#425956' },
  fill: { height: '100%', borderRadius: 6, backgroundColor: COLORS.mint },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  secondary: { flexGrow: 1, minHeight: 46, padding: 10, borderRadius: 12, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.surface },
  cancel: { color: COLORS.text, fontWeight: '700', fontSize: 15 },
  danger: { color: COLORS.danger, fontWeight: '700', fontSize: 15 },
});
