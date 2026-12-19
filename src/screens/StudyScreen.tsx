import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import * as Speech from 'expo-speech';
import { ProgressMap, StudyAnswer, VocabularyWord } from '../types';
import { COLORS } from '../theme';
import { chinese } from '../components/StudyControls';
import { needsContext } from '../lib/context';
import { reviewTimingText, STAGE_LABEL, transitionStage } from '../lib/srs';

interface Props {
  word: VocabularyWord;
  cardKey: number;
  completed: number;
  total: number;
  accent: string;
  progress: ProgressMap;
  isRetry: boolean;
  readOnly?: boolean;
  onAnswer: (answer: StudyAnswer) => void;
  onClose: () => void;
}

export function StudyScreen({
  word,
  cardKey,
  completed,
  total,
  accent,
  progress,
  isRetry,
  readOnly = false,
  onAnswer,
  onClose,
}: Props) {
  const { width, height, fontScale } = useWindowDimensions();
  const wide = width >= 440 && height / width < 0.88 && (fontScale <= 1.4 || height < 440);
  const compact = height < 580;
  const [revealedCard, setRevealedCard] = useState<number | null>(null);
  const revealed = revealedCard === cardKey;
  const [speechErrorCard, setSpeechError] = useState<number | null>(null);
  const [linkErrorCard, setLinkError] = useState<number | null>(null);
  const speechRequest = useRef(0);
  const item = progress[word.id];
  const currentStage = item?.stage ?? 'NEW';
  const isDraft = word.meaningStatus === 'dictionary-draft';
  const locked = isDraft || readOnly;

  const canLearn = currentStage === 'NEW' && !isRetry;
  const [sourceCard, setSourceCard] = useState<number | null>(null);
  const [detailHeight, setDetailHeight] = useState(0);
  const canAnswer = !locked && revealed && detailHeight > 0;

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const handleKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.defaultPrevented || event.repeat || event.isComposing ||
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (!revealed && event.code === 'Space' && !target?.closest('button, a, [role="button"], [role="link"]')) {
        event.preventDefault();
        setRevealedCard(cardKey);
      } else if (canAnswer && (event.key === '1' || event.key === '2' || (canLearn && event.key === '3'))) {
        event.preventDefault();
        onAnswer(event.key === '1' ? 'RELEARN' : event.key === '3' ? 'LEARNED' : 'KNOWN');
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [cardKey, revealed, canAnswer, canLearn, onAnswer]);

  useEffect(() => {
    return () => {
      speechRequest.current++;
      void Speech.stop().catch(() => undefined);
    };
  }, [cardKey]);

  const knownNext = useMemo(
    () => (isRetry ? STAGE_LABEL[currentStage] : STAGE_LABEL[transitionStage(currentStage, 'KNOWN')]),
    [currentStage, isRetry],
  );

  const speak = async (text: string, rate: number) => {
    const request = ++speechRequest.current;
    setSpeechError(null);
    try {
      await Speech.stop();
      const voices = await Speech.getAvailableVoicesAsync();
      const voice = voices.find(v => /^zh[-_](CN|SG|Hans)/i.test(v.language));
      if (request !== speechRequest.current) return;
      if (!voice) throw new Error('중국어 음성을 사용할 수 없습니다.');
      Speech.speak(text, {
        voice: voice.identifier,
        language: 'zh-CN', rate, pitch: 1.0,
        onError: () => { if (request === speechRequest.current) setSpeechError(cardKey); },
      });
    } catch {
      if (request === speechRequest.current) setSpeechError(cardKey);
    }
  };

  const context = needsContext(word) ? word.exampleZh : undefined;
  const sourceOpen = sourceCard === cardKey;
  const showMeaning = () => setRevealedCard(cardKey);
  const caption = isRetry ? '다시 학습' : reviewTimingText(item);
  const button = (value: StudyAnswer, text: string, next: string, key: string, primary = false) => (
    <Pressable accessibilityRole="button" accessibilityLabel={text + ' 다음 ' + next}
      disabled={!canAnswer} accessibilityState={{ disabled: !canAnswer }} onPress={() => onAnswer(value)}
      style={({ pressed }) => [styles.action, primary && styles.primary,
        value === 'RELEARN' && styles.again, !canAnswer && styles.disabled, pressed && styles.pressed]}>
      <Text maxFontSizeMultiplier={1.15} numberOfLines={1} adjustsFontSizeToFit
        style={[styles.actionText, width < 355 && styles.narrow, value === 'RELEARN' && styles.red]}>{text}</Text>
      <Text maxFontSizeMultiplier={1.13} numberOfLines={1} adjustsFontSizeToFit style={styles.next}>
        {Platform.OS === 'web' && width >= 640 ? key + '  ·  ' : ''}{next}
      </Text>
    </Pressable>
  );
  const wordSize = Math.min(compact ? 44 : 60, (wide ? Math.min(width, 1060) * 0.39 - 28 : width - 54) / word.word.length);
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.safe} contentContainerStyle={styles.viewport} bounces={false}>
        <View style={[styles.shell, { minHeight: wide ? 252 : compact ? 350 : 434 }]}>
          <View style={styles.topBar}>
            <Pressable accessibilityRole="button" accessibilityLabel="학습 닫기" onPress={onClose}
              style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}>
              <Text maxFontSizeMultiplier={1.1} style={styles.close}>×</Text>
            </Pressable>
            <View style={styles.counterWrap}>
              <Text maxFontSizeMultiplier={1.35} style={styles.counter}>
                {readOnly ? '단어 미리 보기' : completed + ' / ' + total + ' 완료'}
              </Text>
              {!readOnly && <View style={styles.track}><View style={[styles.fill, { width: `${completed / total * 100}%` }]} /></View>}
            </View>
            <View style={styles.closeButton} />
          </View>
          <View testID="study-card-frame" style={[styles.card, wide && styles.wide]}>
            <View style={[styles.prompt, wide ? styles.promptWide : styles.promptTall]}>
              <View style={styles.audioRow}>
                <Text maxFontSizeMultiplier={1.2} style={[styles.stage, { color: accent }]}>HSK {word.level}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={context ? '중국어 문맥 듣기' : '중국어 단어 듣기'}
                  onPress={() => void speak(context || word.word, 0.78)} style={({ pressed }) => [styles.audio, pressed && styles.pressed]}>
                  <Text maxFontSizeMultiplier={1.2} style={styles.audioLabel}>{context ? '문장 듣기' : '단어 듣기'}</Text>
                </Pressable>
              </View>
              <Pressable accessibilityRole="button" style={styles.wordZone} onPress={showMeaning}
                accessibilityLabel={revealed ? word.word + ', ' + word.meaningKo : word.word + ', 뜻 보기'}>
                <Text {...chinese} maxFontSizeMultiplier={1.08} style={[styles.word, { fontSize: wordSize }]} adjustsFontSizeToFit numberOfLines={1}>{word.word}</Text>
              </Pressable>
              {!compact && <Text style={styles.caption} maxFontSizeMultiplier={1.2} numberOfLines={1}>
                {readOnly ? '기록에 반영되지 않아요' : caption}
              </Text>}
            </View>

            <View testID="study-detail" onLayout={e => setDetailHeight(e.nativeEvent.layout.height)}
              style={[styles.detail, wide && styles.detailWide]}>
              {revealed ? (
                <ScrollView key={cardKey} style={styles.safe} contentContainerStyle={[styles.reveal, compact && styles.revealCompact]}>
                  <View style={styles.detailLine}>
                    <Text style={styles.label}>정답 확인</Text>
                    {word.partOfSpeech ? <Text style={styles.label}>{word.partOfSpeech}</Text> : null}
                  </View>
                  <Text style={styles.pinyin}>{word.pinyin}</Text>
                  <Text style={styles.meaning}>{word.meaningKo}</Text>
                  {word.exampleZh ? (
                    <View style={styles.exampleBox}>
                      <View style={styles.detailLine}>
                        <Text style={styles.label}>예문</Text>
                        <Pressable accessibilityRole="button" accessibilityLabel="중국어 예문 듣기"
                          onPress={() => void speak(word.exampleZh!, 0.72)} style={({ pressed }) => [styles.audio, pressed && styles.pressed]}>
                          <Text style={styles.audioLabel}>예문 듣기</Text>
                        </Pressable>
                      </View>
                      <Text {...chinese} style={styles.exampleZh}>{word.exampleZh.split(word.word).map((part, partIndex) => (
                        <React.Fragment key={partIndex}>{partIndex > 0 && <Text style={styles.highlight}>{word.word}</Text>}{part}</React.Fragment>
                      ))}</Text>
                      {word.examplePinyin ? <Text style={styles.note}>{word.examplePinyin}</Text> : null}
                      {word.exampleKo ? <Text style={styles.exampleKo}>{word.exampleKo}</Text> : null}
                    </View>
                  ) : <Text style={styles.note}>예문 검토 중</Text>}
                  <Pressable accessibilityRole="button" accessibilityState={{ expanded: sourceOpen }}
                    accessibilityLabel="검수 정보와 출처" style={styles.sourceButton}
                    onPress={() => setSourceCard(sourceOpen ? null : cardKey)}>
                    <Text style={styles.note}>검수 정보와 출처　{sourceOpen ? '−' : '＋'}</Text>
                  </Pressable>
                  {sourceOpen && <View>
                    <Text style={styles.note}>{isDraft ? '자동 매핑 뜻 · 검토 중' : word.meaningStatus === 'editorial'
                      ? 'AI 보조 교정 · 교사 검수 전' : '프로젝트 작성 뜻'}</Text>
                    {!!word.exampleSource && <Text style={styles.note}>{word.exampleSource}</Text>}
                    {word.wordSourceUrl && <Pressable accessibilityRole="link" accessibilityLabel="공식 어휘 원문 보기"
                      onPress={() => { setLinkError(null); void Linking.openURL(word.wordSourceUrl!).catch(() => setLinkError(cardKey)); }}
                      style={styles.sourceButton}>
                      <Text style={[styles.note, styles.link]}>{word.wordSource} · 원문 보기</Text>
                    </Pressable>}
                  </View>}
                </ScrollView>
              ) : (
                <ScrollView style={styles.safe} contentContainerStyle={styles.cover}>
                  <Pressable accessibilityRole="button" accessibilityLabel="뜻과 예문 펼치기" onPress={showMeaning} style={styles.recall}>
                    {context ? <Text {...chinese} style={styles.context}>{context}</Text>
                      : <Text style={styles.coverTitle}>뜻을 떠올려 보세요</Text>}
                    <View style={styles.hint}>
                      <Text style={styles.hintText}>뜻 보기{Platform.OS === 'web' && !compact ? '   ·   Space' : '   ↓'}</Text>
                    </View>
                  </Pressable>
                </ScrollView>
              )}
            </View>
          </View>

          {(linkErrorCard === cardKey || speechErrorCard === cardKey) && (
            <View style={styles.studyNotice}>
              <Text accessibilityRole="alert" style={styles.studyNoticeText}>
                {linkErrorCard === cardKey ? '공식 원문을 열지 못했습니다. 인터넷 연결을 확인해 주세요.' :
                  '음성을 재생하지 못했습니다. 기기의 중국어 음성 설정을 확인해 주세요.'}
              </Text>
              <Pressable accessibilityRole="button" accessibilityLabel="안내 닫기"
                onPress={() => { setLinkError(null); setSpeechError(null); }} style={styles.closeButton}>
                <Text style={styles.close}>×</Text>
              </Pressable>
            </View>
          )}
          {locked ? <Pressable accessibilityRole="button" onPress={onClose} style={styles.back}>
            <Text style={styles.actionText}>목록으로 돌아가기</Text>
          </Pressable> : <View style={styles.buttons}>
            {button('RELEARN', '다시 학습', '한 번 더', '1')}
            {canLearn ? button('LEARNED', '오늘 익힘', '3일 뒤', '3', true) : (
              <View style={styles.reviewSlot}>
                <Text style={styles.label} maxFontSizeMultiplier={1.15}>{isRetry ? '한 번 더' : '복습'}</Text>
                <Text style={styles.label} maxFontSizeMultiplier={1.15}>{STAGE_LABEL[currentStage]}</Text>
              </View>
            )}
            {button('KNOWN', '알고 있음', knownNext, '2', !canLearn)}
          </View>}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, minHeight: 0 },
  viewport: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  shell: { flexGrow: 1, flexBasis: 0, width: '100%', maxWidth: 1060, maxHeight: 810, paddingHorizontal: 12 },
  topBar: { flexDirection: 'row', alignItems: 'center', height: 52 },
  closeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  close: { color: COLORS.ink, fontWeight: '300', fontSize: 29 },
  counterWrap: { flex: 1, alignItems: 'center', gap: 5, maxWidth: 620, marginHorizontal: 'auto' },
  counter: { color: COLORS.subtext, fontSize: 14, fontWeight: '700' },
  track: { height: 4, borderRadius: 4, width: '100%', backgroundColor: COLORS.line, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: COLORS.success },
  card: { flex: 1, minHeight: 0, overflow: 'hidden', backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.line, borderRadius: 24 },
  wide: { flexDirection: 'row' },
  prompt: { alignItems: 'stretch', backgroundColor: COLORS.mintSoft, paddingHorizontal: 10 },
  promptWide: { width: '41%' },
  promptTall: { height: '36%', minHeight: 106, maxHeight: 242 },
  audioRow: { height: 46, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingLeft: 5 },
  stage: { fontSize: 13, fontWeight: '800' },
  audio: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  audioLabel: { color: COLORS.success, fontWeight: '700', fontSize: 13 },
  wordZone: { flex: 1, justifyContent: 'center', alignItems: 'stretch' },
  word: { color: COLORS.ink, textAlign: 'center', fontWeight: '800' },
  caption: { color: COLORS.subtext, fontSize: 13, paddingVertical: 10, textAlign: 'center' },
  detail: { flex: 1, minHeight: 0, minWidth: 0 },
  detailWide: { borderLeftWidth: 1, borderLeftColor: COLORS.line },
  cover: { flexGrow: 1 },
  recall: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 12, gap: 12 },
  context: { color: COLORS.ink, fontSize: 20, textAlign: 'center' },
  coverTitle: { color: COLORS.ink, textAlign: 'center', fontSize: 18, fontWeight: '700' },
  hint: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 20, borderRadius: 22, backgroundColor: COLORS.yellowSoft },
  hintText: { fontSize: 14, fontWeight: '700', color: COLORS.ink },
  reveal: { padding: 20, gap: 6 },
  revealCompact: { padding: 12, gap: 4 },
  detailLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 5 },
  label: { color: COLORS.subtext, fontSize: 12, fontWeight: '600' },
  pinyin: { color: COLORS.success, fontSize: 20, fontWeight: '700' },
  meaning: { color: COLORS.ink, fontSize: 22, fontWeight: '800' },
  exampleBox: { borderTopColor: COLORS.line, borderTopWidth: 1, marginTop: 10, gap: 5 },
  exampleZh: { color: COLORS.ink, fontSize: 20, lineHeight: 30 },
  highlight: { fontWeight: '700', color: COLORS.success, backgroundColor: COLORS.mintSoft },
  exampleKo: { color: COLORS.text, fontSize: 15, lineHeight: 23 },
  note: { color: COLORS.subtext, fontSize: 13, lineHeight: 20 },
  sourceButton: { minHeight: 44, justifyContent: 'center', marginTop: 4 },
  link: { color: COLORS.success, textDecorationLine: 'underline' },
  studyNotice: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.yellowSoft, paddingLeft: 12, borderRadius: 12 },
  studyNoticeText: { flex: 1, color: COLORS.text, fontSize: 13 },
  buttons: { width: '100%', maxWidth: 680, alignSelf: 'center', flexDirection: 'row', paddingVertical: 9, gap: 7 },
  reviewSlot: { flex: 1, minWidth: 0, height: 58, justifyContent: 'center', alignItems: 'center', gap: 2, borderWidth: 1, borderColor: 'transparent' },
  action: { flex: 1, minWidth: 0, height: 58, justifyContent: 'center', alignItems: 'center', borderRadius: 15, gap: 2, borderWidth: 1, borderColor: COLORS.line, backgroundColor: COLORS.surface },
  back: { backgroundColor: COLORS.yellow, borderRadius: 14, marginVertical: 10, height: 52, alignItems: 'center', justifyContent: 'center' },
  actionText: { color: COLORS.ink, fontWeight: '800', fontSize: 16 },
  narrow: { fontSize: 14 },
  next: { color: '#44504B', fontSize: 12 },
  primary: { backgroundColor: COLORS.yellow, borderColor: COLORS.yellow },
  again: { backgroundColor: '#FFF9F6', borderColor: '#EACCC2' },
  red: { color: COLORS.danger },
  disabled: { opacity: 0.54 },
  pressed: { opacity: 0.75 },
});
