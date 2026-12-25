import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { Text } from '../components/Text';
import * as Speech from 'expo-speech';
import { ProgressMap, StudyAnswer, VocabularyWord } from '../types';
import { COLORS, LEVEL_META } from '../theme';
import { chinese, Icon } from '../components/StudyControls';
import { needsContext } from '../lib/context';
import { reviewTimingText, STAGE_LABEL, transitionStage } from '../lib/srs';

// The word button reads the full phrase. The grid is purely decorative.
function PracticeGrid({ count, size }: { count: number; size: number }) {
  const span = count * 100;
  return (
    <View style={styles.grid} pointerEvents="none" aria-hidden>
      <Svg width={count * size} height={size} viewBox={`0 0 ${span} 100`}>
        <Rect x="1" y="1" width={span - 2} height="98" rx="3" fill="none" stroke="#E2CFA8" strokeWidth="1.5" />
        {Array.from({ length: count }, (_, index) => (
          <React.Fragment key={index}>
            {index > 0 && <Path d={`M${index * 100} 1v98`} stroke="#E2CFA8" />}
            <Path d={`M${50 + index * 100} 1v98 M${index * 100} 50h100`}
              fill="none" stroke="#E4D4B7" strokeDasharray="4 4" strokeWidth="1.25" />
          </React.Fragment>
        ))}
      </Svg>
    </View>
  );
}

function RecallMark() {
  return (
    <View pointerEvents="none" aria-hidden>
      <Svg width={84} height={63} viewBox="0 0 84 63">
        <Rect x="11" y="13" width="51" height="39" rx="7" fill="#2C3731" transform="rotate(-12 36 32)" />
        <Rect x="19" y="14" width="52" height="39" rx="7" fill={COLORS.yellow} transform="rotate(8 45 33)" />
        <Path d="M41 27c2-7 13-4 11 2-1 4-6 3-6 7m-1 6v.1M68 7l3-5m3 11 6-2" stroke={COLORS.ink}
          strokeLinecap="round" strokeWidth="3.4" fill="none" />
      </Svg>
    </View>
  );
}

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
  onRetrySave?: () => void;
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
  onRetrySave,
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
      } else if (canAnswer && (event.key === '1' || event.key === '2')) {
        event.preventDefault();
        onAnswer(event.key === '1' ? 'RELEARN' : 'KNOWN');
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [cardKey, revealed, canAnswer, onAnswer]);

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
  const caption = isRetry ? '다시 학습 · ' + STAGE_LABEL[currentStage] : reviewTimingText(item);
  const notice = linkErrorCard === cardKey ? '원문을 열 수 없어요. 연결을 확인해 주세요.'
    : speechErrorCard === cardKey ? '중국어 음성 설정을 확인해 주세요.' : '';
  const button = (value: StudyAnswer, text: string, next: string, key: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={text + ' 다음 ' + next}
      disabled={!canAnswer} accessibilityState={{ disabled: !canAnswer }} onPress={() => onAnswer(value)}
      style={({ pressed }) => [styles.action, value === 'KNOWN' ? styles.primary : styles.again,
        !canAnswer && styles.disabled, pressed && styles.pressed]}>
      <View style={styles.actionRow}>
        {width / fontScale >= 310 && <Icon name={value === 'RELEARN' ? 'repeat' : 'check'} color={!canAnswer ? COLORS.subtext : value === 'RELEARN' ? COLORS.danger : COLORS.ink} size={17} />}
        <Text maxFontSizeMultiplier={1.15} numberOfLines={1} adjustsFontSizeToFit
          style={[styles.actionText, width < 355 && styles.narrow, value === 'RELEARN' && styles.red, !canAnswer && styles.inactive]}>{text}</Text>
      </View>
      <Text maxFontSizeMultiplier={1.13} numberOfLines={1} adjustsFontSizeToFit style={styles.next}>
        {Platform.OS === 'web' && width >= 640 ? key + '  ·  ' : ''}{next}
      </Text>
    </Pressable>
  );
  const characters = Array.from(word.word).length;
  const cellSize = Math.floor(Math.min(
    compact ? 60 : Math.min(100, (height - 128) * 0.36 - 90),
    (wide ? Math.min(width, 1060) * 0.39 - 36 : width - 64) / characters,
  ));
  const wordSize = Math.max(10, Math.floor(cellSize * 0.74));
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.safe} contentContainerStyle={styles.viewport} bounces={false}>
        <View style={[styles.shell, { minHeight: wide ? 252 : compact ? 350 : 434 }]}>
          <View style={styles.topBar}>
            <Pressable accessibilityRole="button" accessibilityLabel="학습 닫기" onPress={onClose}
              style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}>
              <Icon name="close" size={22} color={COLORS.ink} />
            </Pressable>
            {onRetrySave || notice ? (
              <View style={styles.studyNotice}>
                <Text accessibilityRole="alert" maxFontSizeMultiplier={1.2} numberOfLines={2} adjustsFontSizeToFit style={styles.studyNoticeText}>
                  {onRetrySave ? '기록을 저장하지 못했어요.' : notice}
                </Text>
                {onRetrySave ? (
                  <Pressable accessibilityRole="button" accessibilityLabel="다시 저장" onPress={onRetrySave} style={styles.retryButton}>
                    <Text maxFontSizeMultiplier={1.2} style={styles.retryLabel}>다시 저장</Text>
                  </Pressable>
                ) : (
                  <Pressable accessibilityRole="button" accessibilityLabel="안내 닫기"
                    onPress={() => { setLinkError(null); setSpeechError(null); }} style={styles.closeButton}>
                    <Icon name="close" size={18} color={COLORS.ink} />
                  </Pressable>
                )}
              </View>
            ) : (
              <>
                <View style={styles.counterWrap}>
                  <Text maxFontSizeMultiplier={1.35} style={styles.counter}>
                    {readOnly ? '단어 미리 보기' : completed + ' / ' + total + ' 완료'}
                  </Text>
                  {!readOnly && <View style={styles.track} accessibilityRole="progressbar" accessibilityLabel="학습 진도"
                    accessibilityValue={{ min: 0, now: completed, max: total }}>
                    <View style={[styles.fill, { width: `${completed / total * 100}%` }]} />
                  </View>}
                </View>
                <View style={styles.closeButton} />
              </>
            )}
          </View>
          <View testID="study-card-frame" style={[styles.card, wide && styles.wide]}>
            <View style={[styles.prompt, wide ? styles.promptWide : styles.promptTall, compact && !wide && styles.shortPrompt]}>
              <View style={styles.audioRow}>
                <Text maxFontSizeMultiplier={1.2} style={[styles.stage, { color: accent, backgroundColor: LEVEL_META[word.level].soft }]}>HSK {word.level}급</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={context ? '중국어 문맥 듣기' : '중국어 단어 듣기'}
                  onPress={() => void speak(context || word.word, 0.78)} style={({ pressed }) => [styles.audio, pressed && styles.pressed]}>
                  <Icon name="speaker" size={18} color={COLORS.success} />
                  {(!wide || width >= 550) && <Text maxFontSizeMultiplier={1.2} style={styles.audioLabel}>{context ? '문장 듣기' : '단어 듣기'}</Text>}
                </Pressable>
              </View>
              <Pressable accessibilityRole={revealed ? 'text' : 'button'} disabled={revealed} style={styles.wordZone} onPress={showMeaning}
                accessibilityLabel={revealed ? word.word + ', ' + word.meaningKo : word.word + ', 뜻 보기'}>
                {cellSize >= 36 && <PracticeGrid count={characters} size={cellSize} />}
                <View style={styles.characters} aria-hidden>
                  {Array.from(word.word, (char, index) => (
                    <Text key={index} {...chinese} allowFontScaling={false} numberOfLines={1}
                      style={[styles.word, { width: cellSize, fontSize: wordSize }]}>{char}</Text>
                  ))}
                </View>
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
                  <Text accessibilityLiveRegion="polite" aria-live="polite" style={styles.meaning}>{word.meaningKo}</Text>
                  {word.exampleZh ? (
                    <View style={[styles.exampleBox, compact && styles.smallExample]}>
                      <View style={styles.detailLine}>
                        <Text style={styles.label}>예문</Text>
                        <Pressable accessibilityRole="button" accessibilityLabel="중국어 예문 듣기"
                          onPress={() => void speak(word.exampleZh!, 0.72)} style={({ pressed }) => [styles.audio, pressed && styles.pressed]}>
                          <Icon name="speaker" size={17} color={COLORS.success} />
                          <Text style={styles.audioLabel}>예문 듣기</Text>
                        </Pressable>
                      </View>
                      <Text {...chinese} style={styles.exampleZh}>{word.exampleZh.split(word.word).map((part, partIndex) => (
                        <React.Fragment key={partIndex}>{partIndex > 0 && <Text {...chinese} style={styles.highlight}>{word.word}</Text>}{part}</React.Fragment>
                      ))}</Text>
                      {word.examplePinyin ? <Text style={styles.note}>{word.examplePinyin}</Text> : null}
                      {word.exampleKo ? <Text style={styles.exampleKo}>{word.exampleKo}</Text> : null}
                    </View>
                  ) : <Text style={styles.note}>예문 검토 중</Text>}
                  <Pressable accessibilityRole="button" accessibilityState={{ expanded: sourceOpen }}
                    accessibilityLabel="검수 정보와 출처" style={[styles.sourceButton, styles.sourceToggle]}
                    onPress={() => setSourceCard(sourceOpen ? null : cardKey)}>
                    <Text style={[styles.note, { flexShrink: 1 }]}>검수 정보와 출처</Text>
                    <Icon name={sourceOpen ? 'up' : 'down'} size={14} />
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
                  <Pressable accessibilityRole="button" accessibilityLabel={context ? context + ', 뜻과 예문 펼치기' : '뜻과 예문 펼치기'} onPress={showMeaning} style={({ pressed }) => [styles.recall, pressed && styles.pressed]}>
                    {!context && !compact && height >= 690 && <RecallMark />}
                    {context ? <Text {...chinese} style={styles.context}>{context}</Text>
                      : <Text style={styles.coverTitle}>뜻을 떠올려 보세요</Text>}
                    <View style={styles.hint}>
                      <Text style={styles.hintText}>뜻 보기</Text>
                      {Platform.OS === 'web' && !compact && width >= 640
                        ? <Text style={styles.shortcut}>Space</Text>
                        : <Icon name="down" size={15} color={COLORS.ink} />}
                    </View>
                  </Pressable>
                </ScrollView>
              )}
            </View>
          </View>

          {locked ? <Pressable accessibilityRole="button" onPress={onClose} style={styles.back}>
            <Text style={styles.actionText}>목록으로 돌아가기</Text>
          </Pressable> : <View style={styles.buttons}>
            {button('RELEARN', '다시 학습', '한 번 더', '1')}
            {button('KNOWN', '알고 있음', knownNext, '2')}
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
  counterWrap: { flex: 1, alignItems: 'center', gap: 5, maxWidth: 620, marginHorizontal: 'auto' },
  counter: { color: COLORS.subtext, fontSize: 14, fontWeight: '700' },
  track: { height: 5, borderRadius: 4, width: '100%', backgroundColor: COLORS.line, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: COLORS.ink, borderRadius: 4 },
  card: { flex: 1, minHeight: 0, overflow: 'hidden', backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.line, borderRadius: 24 },
  wide: { flexDirection: 'row' },
  prompt: { alignItems: 'stretch', backgroundColor: '#FFF9E9', paddingHorizontal: 10 },
  promptWide: { width: '41%' },
  promptTall: { height: '36%', minHeight: 106, maxHeight: 242 },
  shortPrompt: { height: '31%' },
  audioRow: { height: 50, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingLeft: 5 },
  stage: { fontSize: 13, fontWeight: '800', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9, overflow: 'hidden' },
  audio: { minHeight: 44, minWidth: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, gap: 5 },
  audioLabel: { color: COLORS.success, fontWeight: '700', fontSize: 13 },
  grid: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, justifyContent: 'center', alignItems: 'center' },
  wordZone: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  characters: { flexDirection: 'row', alignItems: 'center' },
  word: { color: COLORS.ink, textAlign: 'center', fontWeight: '800' },
  caption: { color: COLORS.subtext, fontSize: 13, fontWeight: '600', paddingVertical: 12, textAlign: 'center' },
  detail: { flex: 1, minHeight: 0, minWidth: 0 },
  detailWide: { borderLeftWidth: 1, borderLeftColor: COLORS.line },
  cover: { flexGrow: 1 },
  recall: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 12, gap: 12 },
  context: { color: COLORS.ink, fontSize: 20, lineHeight: 31, textAlign: 'center' },
  coverTitle: { color: COLORS.ink, textAlign: 'center', fontSize: 19, fontWeight: '800', letterSpacing: -0.55 },
  hint: { minHeight: 50, minWidth: 150, marginTop: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 24, borderRadius: 15, backgroundColor: COLORS.yellow },
  shortcut: { fontSize: 12, color: COLORS.ink, backgroundColor: COLORS.yellowSoft, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 },
  hintText: { fontSize: 16, fontWeight: '800', color: COLORS.ink },
  reveal: { padding: 21, gap: 7 },
  revealCompact: { padding: 12, gap: 4 },
  detailLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 5 },
  label: { color: COLORS.subtext, fontSize: 13, fontWeight: '600' },
  pinyin: { color: COLORS.success, fontSize: 20, fontWeight: '700' },
  meaning: { color: COLORS.ink, fontSize: 24, lineHeight: 32, fontWeight: '800', letterSpacing: -0.6 },
  exampleBox: { backgroundColor: '#F2F6F1', paddingHorizontal: 14, paddingBottom: 15, paddingTop: 2, borderRadius: 16, marginTop: 9, gap: 4 },
  smallExample: { paddingHorizontal: 10, paddingBottom: 10, marginTop: 5 },
  exampleZh: { color: COLORS.ink, fontSize: 20, lineHeight: 30 },
  highlight: { fontWeight: '700', color: COLORS.ink, backgroundColor: '#FFE697' },
  exampleKo: { color: COLORS.text, fontSize: 15, lineHeight: 23 },
  note: { color: COLORS.subtext, fontSize: 14, lineHeight: 21 },
  sourceButton: { minHeight: 44, justifyContent: 'center', marginTop: 4 },
  sourceToggle: { maxWidth: '100%', flexDirection: 'row', gap: 8, alignItems: 'center', alignSelf: 'flex-start' },
  link: { color: COLORS.success, textDecorationLine: 'underline' },
  retryButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 },
  retryLabel: { color: COLORS.success, fontSize: 14, fontWeight: '800' },
  studyNotice: { flex: 1, height: 44, flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.yellowSoft, paddingLeft: 12, borderRadius: 12 },
  studyNoticeText: { flex: 1, color: COLORS.text, fontSize: 13 },
  buttons: { width: '100%', maxWidth: 680, alignSelf: 'center', flexDirection: 'row', paddingVertical: 9, gap: 10 },
  action: { flex: 1, minWidth: 0, height: 58, justifyContent: 'center', alignItems: 'center', borderRadius: 15, gap: 2, borderWidth: 1, borderColor: COLORS.line, backgroundColor: COLORS.surface },
  back: { backgroundColor: COLORS.yellow, borderRadius: 14, marginVertical: 10, height: 52, alignItems: 'center', justifyContent: 'center' },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actionText: { color: COLORS.ink, fontWeight: '800', fontSize: 16 },
  narrow: { fontSize: 14 },
  next: { color: '#44504B', fontSize: 12 },
  primary: { backgroundColor: COLORS.yellow, borderColor: COLORS.yellow },
  again: { backgroundColor: '#FFF9F6', borderColor: '#EACCC2' },
  red: { color: COLORS.danger },
  inactive: { color: COLORS.subtext },
  disabled: { borderColor: COLORS.line, backgroundColor: COLORS.paper },
  pressed: { opacity: 0.75 },
});
