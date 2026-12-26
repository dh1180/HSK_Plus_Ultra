import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { WindowFrame, modalWindow } from './WindowFrame';
import { COLORS } from '../theme';
import { chinese, PrimaryAction } from './StudyControls';
import { Text } from './Text';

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
  const { width, fontScale } = useWindowDimensions();
  const compact = width / fontScale < 360;
  const tiny = width / fontScale < 302;
  const completed = total - remaining;
  const cancel = () => setConfirmEnd(false);
  const confirm = () => { setConfirmEnd(false); onEnd(); };

  return (
    <View style={styles.plan}>
      <View style={styles.top}>
        <Text style={styles.kicker}>HSK {level}급  ·  학습 중</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="남은 세션 종료 · 답변 기록은 유지"
          onPress={() => setConfirmEnd(true)} style={({ pressed }) => [styles.end, pressed && styles.pressed]}>
          <Text style={styles.endLabel}>학습 종료</Text>
        </Pressable>
      </View>
      <View style={styles.body}>
        <View style={styles.copy}>
          <Text accessibilityRole="header" style={[styles.title, compact && styles.small]}>{remaining}개 남았어요</Text>
          <Text style={styles.count}>{completed} / {total}개 완료</Text>
          {retryCount > 0 && <Text style={styles.count}>다시 학습 {retryCount}개 포함</Text>}
        </View>
        {nextWord && (
          <View accessible accessibilityLabel={'이어서 볼 단어 ' + nextWord} style={[styles.cards, tiny && styles.inline]}>
            <View style={styles.sheet} />
            <View style={styles.next}>
              <Text style={styles.nextLabel} maxFontSizeMultiplier={1.3}>다음 단어</Text>
              <Text {...chinese} style={[styles.word, { fontSize: Math.min(29, 86 / nextWord.length) }]}
                adjustsFontSizeToFit numberOfLines={1} maxFontSizeMultiplier={1.12}>{nextWord}</Text>
            </View>
          </View>
        )}
      </View>
      <View accessibilityRole="progressbar" accessibilityLabel="학습 진도"
        accessibilityValue={{ min: 0, now: completed, max: total }} style={styles.track}>
        <View style={[styles.fill, { width: `${completed / total * 100}%` }]} />
      </View>
      <PrimaryAction label={`HSK ${level}급 이어하기`} accessibilityLabel="중단한 학습 이어하기" onPress={onResume} />
      {confirmEnd && (
        <Modal {...modalWindow} visible transparent animationType="fade" onRequestClose={cancel}>
          <WindowFrame background="rgba(21,23,20,0.5)">
            <View style={styles.scrim}>
              <ScrollView accessibilityViewIsModal style={styles.dialog} contentContainerStyle={styles.panel}>
                <Text accessibilityRole="header" style={styles.question}>HSK {level}급 학습을 종료할까요?</Text>
                <Text style={styles.help}>이미 답한 단어의 기록은 남아요. 남은 {remaining}개는 이어서 볼 수 없어요.</Text>
                <View style={[styles.actions, tiny && styles.stack]}>
                  <Pressable accessibilityRole="button" onPress={cancel} style={styles.secondary}>
                    <Text style={styles.cancel}>취소</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel="세션 종료 확인" onPress={confirm} style={[styles.secondary, styles.danger]}>
                    <Text style={styles.confirm}>학습 종료</Text>
                  </Pressable>
                </View>
              </ScrollView>
            </View>
          </WindowFrame>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  plan: { gap: 13, paddingTop: 11 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: 8, marginVertical: -9 },
  kicker: { fontSize: 15, fontWeight: '700', color: '#554411', paddingVertical: 9 },
  end: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8, marginRight: -6 },
  endLabel: { color: '#584612', fontSize: 14, fontWeight: '600', textDecorationLine: 'underline' },
  pressed: { opacity: 0.65 },
  body: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, paddingBottom: 4 },
  copy: { flexGrow: 1, gap: 5 },
  title: { color: COLORS.ink, fontSize: 29, fontWeight: '800', letterSpacing: -1 },
  small: { fontSize: 22 },
  count: { color: '#50401C', fontSize: 14, fontWeight: '600' },
  cards: { width: 111, marginRight: 5, marginVertical: 5 },
  inline: { width: '100%', maxWidth: 150 },
  sheet: { ...StyleSheet.absoluteFill, borderRadius: 13, backgroundColor: COLORS.ink, transform: [{ rotate: '-6deg' }] },
  next: { backgroundColor: COLORS.surface, borderRadius: 13, padding: 8, minHeight: 72, justifyContent: 'center', alignItems: 'center', transform: [{ rotate: '3deg' }] },
  nextLabel: { color: COLORS.subtext, fontSize: 12, fontWeight: '600' },
  word: { color: COLORS.ink, fontWeight: '800' },
  track: { height: 6, borderRadius: 6, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.7)' },
  fill: { height: '100%', borderRadius: 6, backgroundColor: COLORS.ink },
  scrim: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 18 },
  dialog: { flexGrow: 0, width: '100%', maxWidth: 435, maxHeight: '100%', borderRadius: 23, backgroundColor: COLORS.surface },
  panel: { padding: 22, gap: 14 },
  question: { fontSize: 22, fontWeight: '800', color: COLORS.ink },
  help: { fontSize: 16, color: COLORS.subtext, lineHeight: 24 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 9 },
  stack: { flexDirection: 'column' },
  secondary: { flexGrow: 1, minHeight: 50, padding: 12, borderRadius: 14, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.paper },
  cancel: { color: COLORS.text, fontWeight: '700', fontSize: 16 },
  danger: { backgroundColor: COLORS.danger },
  confirm: { color: COLORS.surface, fontWeight: '700', fontSize: 16 },
});
