import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Platform, Pressable, Text, StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { HomeScreen, HomeTab } from './src/screens/HomeScreen';
import { LevelScreen } from './src/screens/LevelScreen';
import { StudyScreen } from './src/screens/StudyScreen';
import { SummaryScreen } from './src/screens/SummaryScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { ResumeCard } from './src/components/ResumeCard';
import { getLevelVocabulary, VOCABULARY } from './src/data/vocabulary';
import { buildStudyQueue } from './src/lib/study';
import { loadAppData, replaceAppData, resetStudyData, saveAppData, StorageConflictError } from './src/lib/storage';
import { answerStudy, AppData, beginStudy, emptyData, emptyResult, endStudySession, getStudySession, selectStudyLevel } from './src/lib/state';
import { COLORS, LEVEL_META } from './src/theme';
import { HskLevel, StudyAnswer, VocabularyWord } from './src/types';

type Mode = 'HOME' | 'LEVEL' | 'STUDY' | 'SUMMARY' | 'PREVIEW' | 'SETTINGS';
const byId = new Map(VOCABULARY.map(w => [w.id, w]));
const levels: HskLevel[] = [1, 2, 3, 4, 5, 6];

function approvedSessions(data: AppData) {
  for (const level of levels) {
    const s = getStudySession(data, level);
    if (s?.originalIds.some(id => !byId.has(id) || byId.get(id)?.meaningStatus === 'dictionary-draft')) {
      data = endStudySession(data, level);
    }
  }
  return data;
}

export default function App() {
  return <SafeAreaProvider><StatusBar barStyle="dark-content" /><ErrorBoundary><StudyApp /></ErrorBoundary></SafeAreaProvider>;
}

function StudyApp() {
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [cardKey, setCardKey] = useState(0);
  const [data, setData] = useState<AppData>(emptyData);
  const current = useRef(data);
  const answerLock = useRef(false);
  const revision = useRef(0);
  const [mode, setMode] = useState<Mode>('HOME');
  const [tab, setTab] = useState<HomeTab>('home');
  const [query, setQuery] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<HskLevel>(1);
  const [preview, setPreview] = useState<VocabularyWord | null>(null);
  const [previewOrigin, setPreviewOrigin] = useState<'HOME' | 'LEVEL'>('LEVEL');
  const [result, setResult] = useState(emptyResult);
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  const adopt = (next: AppData) => {
    current.current = next;
    setData(next);
  };
  useEffect(() => {
    if (Platform.OS === 'web') document.documentElement.lang = 'ko';
    let alive = true;
    setLoadError(false);
    loadAppData().then(stored => {
      if (!alive) return;
      adopt(approvedSessions(stored));
      setReady(true);
    }).catch(() => { if (alive) setLoadError(true); });
    return () => { alive = false; };
  }, [loadAttempt]);

  const persist = (next: AppData) => {
    const version = ++revision.current;
    adopt(next);
    setSaving(true);
    void saveAppData(next).then(written => {
      if (version !== revision.current) return;
      adopt(approvedSessions(written));
      setSaveError(false);
    }).catch(error => {
      if (version !== revision.current) return;
      if (error instanceof StorageConflictError) {
        adopt(approvedSessions(error.latest));
        setMode('HOME');
        setTab('home');
        setPreview(null);
        setSaveError(false);
        setConflict(true);
      } else {
        setSaveError(true);
      }
    }).finally(() => { if (version === revision.current) setSaving(false); });
  };
  useEffect(() => {
    if (Platform.OS !== 'web' || (!saving && !saveError)) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [saving, saveError]);

  const leave = () => {
    setPreview(null);
    if (mode === 'PREVIEW') setMode(previewOrigin);
    else if (mode === 'HOME') setTab('home');
    else setMode(mode === 'SETTINGS' || mode === 'LEVEL' ? 'HOME' : 'LEVEL');
  };
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (mode === 'HOME' && tab === 'home') return false;
      leave();
      return true;
    });
    return () => sub.remove();
  }, [mode, tab, previewOrigin]);
  useEffect(() => { answerLock.current = false; }, [cardKey, mode]);

  const chooseLevel = (level: HskLevel) => {
    setSelectedLevel(level);
    setMode('LEVEL');
  };
  const openStudy = (level: HskLevel) => {
    setSelectedLevel(level);
    setCardKey(k => k + 1);
    setMode('STUDY');
  };
  const resume = (level: HskLevel) => {
    if (!getStudySession(current.current, level)) return;
    if (current.current.session?.level !== level) persist(selectStudyLevel(current.current, level));
    openStudy(level);
  };
  const begin = (words: VocabularyWord[], level: HskLevel) => {
    if (getStudySession(current.current, level)) return resume(level);
    if (!words.length) return;
    persist(beginStudy(current.current, level, words.map(w => w.id)));
    openStudy(level);
  };
  const start = (level: HskLevel, reviewOnly = false) => {
    const { progress, dailyTarget } = current.current;
    begin(buildStudyQueue(getLevelVocabulary(level), progress, dailyTarget, new Date(), { reviewOnly }).words, level);
  };
  const showPreview = (word: VocabularyWord, from: 'HOME' | 'LEVEL') => {
    setPreviewOrigin(from);
    setPreview(word);
    setCardKey(k => k + 1);
    setMode('PREVIEW');
  };
  const manual = (word: VocabularyWord) => {
    if (word.meaningStatus === 'dictionary-draft' || getStudySession(current.current, word.level)) {
      showPreview(word, 'LEVEL');
    } else {
      begin([word], word.level);
    }
  };
  const answer = (value: StudyAnswer) => {
    const s = current.current.session;
    if (answerLock.current || !s || s.level !== selectedLevel || mode !== 'STUDY') return;
    const word = byId.get(s.remainingIds[0]!);
    if (!word || word.meaningStatus === 'dictionary-draft') return;
    answerLock.current = true;
    const next = answerStudy(current.current, value);
    persist(next.data);
    setCardKey(k => k + 1);
    if (!getStudySession(next.data, s.level)) {
      setResult(next.result);
      setCompletedIds(s.originalIds);
      setMode('SUMMARY');
    }
  };

  const restored = (next: AppData) => {
    revision.current++;
    adopt(next);
    setSaving(false);
    setSaveError(false);
    setConflict(false);
    setLoadError(false);
    setReady(true);
  };
  const replace = async (input: AppData) => {
    const next = approvedSessions(input);
    await replaceAppData(next);
    restored(next);
  };
  const reset = async () => {
    await resetStudyData();
    restored(emptyData());
  };
  if (mode === 'SETTINGS') return <SettingsScreen data={data} recovery={!ready} onBack={leave} onReplace={replace} onReset={reset} />;
  if (!ready) return <SafeAreaView style={styles.loading}>{loadError ? <>
    <Text accessibilityRole="alert" style={styles.message}>학습 기록을 불러오지 못했습니다. 기존 기록은 보존됩니다.</Text>
    <Pressable accessibilityRole="button" style={styles.button} onPress={() => setLoadAttempt(n => n + 1)}><Text>다시 불러오기</Text></Pressable>
    <Pressable accessibilityRole="button" style={styles.button} onPress={() => setMode('SETTINGS')}><Text>기록 복구 및 백업</Text></Pressable>
  </> : <ActivityIndicator size="large" color={COLORS.success} accessibilityLabel="학습 기록 불러오는 중" />}</SafeAreaView>;

  const home = mode === 'HOME' || (mode === 'PREVIEW' && previewOrigin === 'HOME');
  const s = home ? data.session ?? Object.values(data.pausedSessions ?? {})[0] : getStudySession(data, selectedLevel);
  const resumeCard = s && <ResumeCard key={s.level} level={s.level} nextWord={byId.get(s.remainingIds[0]!)?.word}
    total={s.originalIds.length} remaining={s.remainingIds.length} retryCount={s.retryIds.length}
    onResume={() => resume(s.level)} onEnd={() => persist(endStudySession(current.current, s.level))} />;
  const word = mode === 'PREVIEW' ? preview : s && byId.get(s.remainingIds[0]!);
  return <View style={styles.app}>
    {home ? <View style={mode === 'HOME' ? styles.app : styles.hidden}>
      <HomeScreen data={data} resumeCard={resumeCard} onSelectLevel={chooseLevel} onReview={level => start(level, true)}
        onPreview={w => showPreview(w, 'HOME')} onSettings={() => setMode('SETTINGS')}
        tab={tab} onTabChange={setTab} query={query} onQueryChange={setQuery} />
    </View> : <View style={mode === 'LEVEL' ? styles.app : styles.hidden}>
      <LevelScreen key={selectedLevel} level={selectedLevel} progress={data.progress} dailyTarget={data.dailyTarget}
        resumeCard={resumeCard} onChangeTarget={dailyTarget => persist({ ...current.current, dailyTarget })}
        onBack={leave} onStartStudy={() => start(selectedLevel)} onStartReview={() => start(selectedLevel, true)}
        onReviewWord={manual} />
    </View>}
    {(mode === 'STUDY' || mode === 'PREVIEW') && word && <StudyScreen cardKey={cardKey} word={word}
      completed={mode === 'PREVIEW' ? 0 : s!.originalIds.length - s!.remainingIds.length}
      total={mode === 'PREVIEW' ? 1 : s!.originalIds.length} accent={LEVEL_META[word.level].accent} progress={data.progress}
      isRetry={mode === 'STUDY' && !!s?.retryIds.includes(word.id)} readOnly={mode === 'PREVIEW'} onAnswer={answer} onClose={leave}
      onRetrySave={saveError ? () => persist(current.current) : undefined} />}
    {mode === 'SUMMARY' && <SummaryScreen result={result} completedIds={completedIds} progress={data.progress} onDone={leave} />}
    {(saveError || conflict) && mode !== 'STUDY' && mode !== 'PREVIEW' && <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.notice}>
      <Text accessibilityRole="alert" style={styles.warning}>{saveError
        ? '저장하지 못했어요. 앱을 닫기 전에 다시 저장해 주세요.'
        : '다른 탭의 최신 기록을 불러왔어요. 마지막 동작을 다시 시도해 주세요.'}</Text>
      <Pressable accessibilityRole="button" style={styles.button} onPress={() => saveError ? persist(current.current) : setConflict(false)}>
        <Text style={styles.action}>{saveError ? '다시 저장' : '확인'}</Text>
      </Pressable>
    </SafeAreaView>}
  </View>;
}

const styles = StyleSheet.create({
  app: { flex: 1, minHeight: 0, backgroundColor: COLORS.background },
  hidden: { display: 'none' },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 16, backgroundColor: COLORS.background },
  notice: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF2E5', paddingHorizontal: 12, gap: 12 },
  warning: { flex: 1, color: '#813518', fontSize: 13, paddingVertical: 8 },
  message: { color: COLORS.text, textAlign: 'center', padding: 6 },
  button: { minHeight: 44, padding: 12, marginVertical: 4, borderRadius: 12, backgroundColor: COLORS.surface },
  action: { color: COLORS.ink, fontWeight: '700' },
});
