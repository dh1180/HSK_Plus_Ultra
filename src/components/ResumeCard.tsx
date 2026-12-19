import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { COLORS } from '../theme';
import { chinese, hero, Icon, PrimaryAction } from './StudyControls';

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
  const compact = height / fontScale < 470 || width / fontScale < 340;
  const stacked = width / fontScale < 270;
  const completed = total - remaining;
  return (
    <View style={[hero.card, compact && hero.compact]}>
      {confirmEnd ? (
        <>
          <Text accessibilityRole="header" style={[hero.title, compact && styles.shortTitle]}>HSK {level} 학습을 종료할까요?</Text>
          <Text style={hero.detail}>답변 기록은 그대로 남아요. 남은 {remaining}개는 이어서 볼 수 없어요.</Text>
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" onPress={() => setConfirmEnd(false)} style={styles.secondary}>
              <Text style={styles.cancel}>취소</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="세션 종료 확인" onPress={onEnd} style={styles.secondary}>
              <Text style={styles.danger}>학습 종료</Text>
            </Pressable>
          </View>
        </>
      ) : (
        <>
          <View style={styles.top}>
            <View style={styles.label}>
              <Icon name="clock" color={COLORS.mint} size={16} />
              <Text style={[hero.kicker, styles.shrink]}>HSK {level} 학습 중</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="남은 세션 종료 · 답변 기록은 유지"
              onPress={() => setConfirmEnd(true)} style={({ pressed }) => [styles.end, pressed && styles.pressed]}>
              <Text style={styles.endLabel}>학습 종료</Text>
            </Pressable>
          </View>
          <View style={[styles.body, stacked && styles.stacked]}>
            <View style={styles.copy}>
              <Text accessibilityRole="header" style={[hero.title, compact && styles.shortTitle]}>{remaining}개 남았어요</Text>
              <Text style={styles.count}>{completed} / {total}개 완료</Text>
              {retryCount > 0 && <Text style={styles.retry}>다시 학습 {retryCount}개 포함</Text>}
            </View>
            {nextWord && (
              <View accessible accessibilityLabel={'이어서 볼 단어 ' + nextWord} style={styles.cards}>
                <View style={styles.under} />
                <View style={styles.next}>
                  <Text style={styles.nextLabel} maxFontSizeMultiplier={1.25}>다음 단어</Text>
                  <Text {...chinese} style={[styles.word, { fontSize: Math.min(24, 80 / nextWord.length) }]}
                    adjustsFontSizeToFit numberOfLines={1} maxFontSizeMultiplier={1.12}>{nextWord}</Text>
                </View>
              </View>
            )}
          </View>
          <View accessibilityRole="progressbar" accessibilityLabel="학습 진도"
            accessibilityValue={{ min: 0, now: completed, max: total }} style={styles.track}>
            <View style={[styles.fill, { width: `${completed / total * 100}%` }]} />
          </View>
          <PrimaryAction label={`HSK ${level} 이어하기`} accessibilityLabel="중단한 학습 이어하기" onPress={onResume} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: 8, marginVertical: -9 },
  label: { flexDirection: 'row', gap: 6, alignItems: 'center', paddingVertical: 9 },
  shrink: { flexShrink: 1 },
  end: { minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8, marginRight: -6 },
  endLabel: { color: '#D4E3DE', fontSize: 13, fontWeight: '600' },
  pressed: { opacity: 0.7 },
  body: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stacked: { flexDirection: 'column', alignItems: 'flex-start' },
  copy: { flexGrow: 1, flexShrink: 1, gap: 6 },
  shortTitle: { fontSize: 20 },
  count: { color: '#E0ECE7', fontSize: 13, lineHeight: 20, fontWeight: '500' },
  retry: { color: COLORS.mint, fontSize: 13, fontWeight: '600' },
  cards: { width: 94, marginRight: 5, marginVertical: 5 },
  under: { ...StyleSheet.absoluteFill, borderRadius: 12, backgroundColor: COLORS.yellow, transform: [{ rotate: '-7deg' }] },
  next: { backgroundColor: COLORS.surface, borderRadius: 12, padding: 6, gap: 1, minHeight: 60, justifyContent: 'center', alignItems: 'center', transform: [{ rotate: '2deg' }] },
  nextLabel: { color: COLORS.success, fontSize: 11, fontWeight: '700' },
  word: { color: COLORS.ink, fontWeight: '800' },
  track: { height: 6, borderRadius: 6, overflow: 'hidden', backgroundColor: '#42635D' },
  fill: { height: '100%', borderRadius: 6, backgroundColor: COLORS.mint },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginVertical: 6 },
  secondary: { flexGrow: 1, minHeight: 48, padding: 10, borderRadius: 14, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.surface },
  cancel: { color: COLORS.text, fontWeight: '700', fontSize: 15 },
  danger: { color: COLORS.danger, fontWeight: '700', fontSize: 15 },
});
