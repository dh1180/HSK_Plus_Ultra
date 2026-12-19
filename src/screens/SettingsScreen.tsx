import React, { useRef, useState } from 'react';
import {
  ActivityIndicator, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import appConfig from '../../app.json';
import { Icon, type IconName } from '../components/Icon';
import { VOCABULARY } from '../data/vocabulary';
import { exportFile, importFile } from '../lib/backup-files';
import { AppData, parseBackup, serializeBackup } from '../lib/state';
import { loadRawData } from '../lib/storage';
import { isStudied } from '../lib/study';
import { COLORS } from '../theme';

interface Props {
  data: AppData;
  recovery?: boolean;
  onBack: () => void;
  onReplace: (data: AppData) => Promise<void>;
  onReset: () => Promise<void>;
}

type Task = 'export' | 'import' | 'confirm' | 'link';
type Feedback = { text: string; error: boolean; task: Task };

const errorMessages: Record<Task, string> = {
  export: '백업을 내보내지 못했습니다. 다시 시도해 주세요.',
  import: '백업 파일을 읽지 못했습니다. 파일을 확인하고 다시 시도해 주세요.',
  confirm: '기록을 변경하지 못했습니다. 다시 시도해 주세요.',
  link: '링크를 열지 못했습니다. 연결 상태를 확인해 주세요.',
};

function failureMessage(action: Task, error: unknown) {
  if (action === 'import' && error instanceof SyntaxError) return 'HSK Plus Ultra 백업 파일이 아닙니다.';
  if (error instanceof Error && error.name === 'QuotaExceededError') {
    return '저장 공간이 부족합니다. 여유 공간을 확보한 뒤 다시 시도해 주세요.';
  }
  return error instanceof Error && /[가-힣]/u.test(error.message) ? error.message : errorMessages[action];
}

const eligible = VOCABULARY.filter(w => w.meaningStatus !== 'dictionary-draft').length;
const repository = 'https://github.com/dh1180/HSK_Plus_Ultra';
const summary = (data: AppData) =>
  `학습한 단어 ${Object.values(data.progress).filter(isStudied).length}개 · 한 번에 ${data.dailyTarget}개`;

interface RowProps {
  icon: IconName;
  label: string;
  disabled: boolean;
  loading?: boolean;
  danger?: boolean;
  external?: boolean;
  onPress?: () => void;
  children?: React.ReactNode;
}

function Row({ icon, label, disabled, loading, danger, external, onPress, children }: RowProps) {
  const [expanded, setExpanded] = useState(false);
  const toggle = children != null;
  const trailing = toggle ? (expanded ? 'up' : 'down') : external ? 'external' : 'right';
  return <>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={external ? '외부 브라우저에서 엽니다.' : undefined}
      accessibilityState={{ disabled, busy: loading, expanded: toggle ? expanded : undefined }}
      aria-expanded={toggle ? expanded : undefined}
      disabled={disabled}
      onPress={toggle ? () => setExpanded(value => !value) : onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed, disabled && !loading && styles.disabled]}
    >
      {loading ? <ActivityIndicator accessibilityLabel="처리 중" color={COLORS.success} /> :
        <Icon name={icon} size={21} color={danger ? COLORS.danger : COLORS.success} />}
      <Text style={[styles.rowLabel, danger && styles.danger]}>{label}</Text>
      <Icon name={trailing} color={COLORS.subtext} size={17} />
    </Pressable>
    {expanded && <View style={styles.details}>{children}</View>}
  </>;
}

function Detail({ heading, children }: React.PropsWithChildren<{ heading: string }>) {
  return <View style={styles.detail}>
    <Text accessibilityRole="header" style={styles.detailTitle}>{heading}</Text>
    <Text style={styles.body}>{children}</Text>
  </View>;
}

function Notice({ feedback }: { feedback: Feedback }) {
  return (
    <View style={[styles.note, feedback.error ? styles.errorNote : styles.successNote]}>
      <Icon name={feedback.error ? 'alert' : 'check'} size={18} color={feedback.error ? COLORS.danger : COLORS.success} />
      <Text accessibilityRole="alert" accessibilityLiveRegion="polite"
        style={[styles.body, styles.flex, feedback.error ? styles.danger : styles.success]}>{feedback.text}</Text>
    </View>
  );
}

interface ActionProps {
  label: string;
  onPress: () => void;
  disabled: boolean;
  loading?: boolean;
  variant?: 'cancel' | 'danger' | 'primary';
  icon?: IconName;
}

function Action({ label, onPress, disabled, loading, variant = 'primary', icon }: ActionProps) {
  const color = variant === 'danger' ? COLORS.surface : COLORS.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, busy: loading }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action, variant === 'cancel' && styles.cancel, variant === 'danger' && styles.erase,
        disabled && !loading && styles.disabled, pressed && styles.pressed,
      ]}
    >
      {loading ? <ActivityIndicator color={color} accessibilityLabel="처리 중" /> :
        icon && <Icon name={icon} color={color} size={21} />}
      <Text style={[styles.actionText, { color }]}>{label}</Text>
    </Pressable>
  );
}

export function SettingsScreen({ data, recovery, onBack, onReplace, onReset }: Props) {
  const { width, fontScale } = useWindowDimensions();
  const paddingHorizontal = width < 365 ? 13 : 20;
  const compact = (Math.min(width, 740) - paddingHorizontal * 2) / fontScale < 330;
  const stack = (Math.min(width - paddingHorizontal * 2, 460) - 40) / fontScale < 235;
  const [task, setTask] = useState<Task | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [pending, setPending] = useState<AppData | 'reset' | null>(null);
  const running = useRef(false);
  const busy = task !== null;
  const resetting = pending === 'reset';

  const run = async (action: Task, fn: () => Promise<string | void>) => {
    if (running.current) return;
    running.current = true;
    setTask(action);
    setFeedback(null);
    try {
      const text = await fn();
      if (text) setFeedback({ text, error: false, task: action });
    } catch (error) {
      setFeedback({ text: failureMessage(action, error), error: true, task: action });
    } finally {
      running.current = false;
      setTask(null);
    }
  };

  const exportRecords = () => void run('export', async () => {
    if (recovery) await exportFile(JSON.stringify(await loadRawData(), null, 2), 'hsk-recovery-original.json');
    else await exportFile(serializeBackup(data));
    return '백업 저장 화면을 열었습니다. 선택한 위치에 저장되었는지 확인해 주세요.';
  });
  const importRecords = () => void run('import', async () => {
    const raw = await importFile();
    if (raw !== null) setPending(parseBackup(raw));
  });
  const openLink = (path: string) => void run('link', async () => {
    await Linking.openURL(repository + path);
  });
  const cancel = () => {
    if (!running.current) {
      setPending(null);
      setFeedback(null);
    }
  };
  const confirm = () => void run('confirm', async () => {
    if (pending === null) return;
    if (pending === 'reset') await onReset();
    else await onReplace(pending);
    setPending(null);
    return '기록을 저장했습니다.';
  });

  return <SafeAreaView style={styles.safe}>
    <ScrollView contentContainerStyle={[styles.content, { paddingHorizontal, paddingTop: width < 365 ? 6 : 12 }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="돌아가기"
          accessibilityState={{ disabled: busy }}
          disabled={busy}
          style={({ pressed }) => [styles.back, styles.backButton, pressed && styles.rowPressed]}
          onPress={onBack}
        >
          <Icon name="left" color={COLORS.ink} size={21} />
        </Pressable>
        <Text accessibilityRole="header" accessibilityLabel="설정 및 기록 관리" style={styles.title}>
          {compact ? '설정' : '설정 및 기록 관리'}
        </Text>
        <View style={styles.back} />
      </View>

      <View style={styles.card}>
        <View style={styles.overview}>
          <View style={styles.overviewRow}>
            <View style={[styles.badge, recovery && styles.warningBadge]}>
              <Icon name={recovery ? 'alert' : 'folder'} color={recovery ? COLORS.ink : COLORS.success} size={24} />
            </View>
            <View style={[styles.flex, styles.detail]}>
              <Text accessibilityRole="header" style={styles.heading}>{recovery ? '기록 복구' : '내 학습 기록'}</Text>
              {!recovery && !compact && <Text style={styles.summary}>{summary(data)}</Text>}
            </View>
          </View>
          {recovery ? <Text accessibilityRole="alert" style={styles.body}>
            기록을 읽지 못했습니다. 먼저 원본을 내보내 보관한 뒤, 이전에 저장한 백업을 불러오거나 초기화해 주세요.
          </Text> : compact && <Text style={styles.summary}>{summary(data)}</Text>}
          <Action label={recovery ? '손상된 원본 내보내기' : '기록 백업 내보내기'} icon="download"
            disabled={busy} loading={task === 'export'} onPress={exportRecords} />
        </View>
        <Row icon="upload" label="백업 파일 불러오기" disabled={busy} loading={task === 'import'} onPress={importRecords} />
        <View style={styles.divider} />
        <Row icon="trash" label="학습 기록 초기화" disabled={busy} danger
          onPress={() => { setFeedback(null); setPending('reset'); }} />
      </View>
      {feedback && !pending && feedback.task !== 'link' ? <Notice feedback={feedback} /> :
        <View style={styles.note}>
          <Icon name="info" color={COLORS.subtext} size={18} />
          <Text style={[styles.body, styles.flex]}>
            {recovery ? '손상된 원본은 보관용입니다. 복원할 때는 정상적인 백업 파일을 선택해 주세요.'
              : '기록은 이 기기에 저장됩니다. 앱을 지우거나 기기를 바꾸기 전에 안전한 곳에 백업해 주세요.'}
          </Text>
        </View>}

      <Text accessibilityRole="header" style={styles.sectionTitle}>안내 및 지원</Text>
      <View style={styles.card}>
        <Row icon="shield" label="개인정보 안내" disabled={busy}>
          <Detail heading="계정 없이 이용">
            이름, 이메일, 위치, 연락처를 요청하지 않습니다. 자체 서버로 학습 기록을 전송하지 않으며 광고·추적·분석 SDK를 포함하지 않습니다.
          </Detail>
          <Detail heading="기기에 저장하는 정보">
            단어별 학습 단계와 복습 예정 시각, 응답 횟수, 학습량 설정, 진행 중인 학습을 저장합니다. 백업 파일에는 학습 이력이 포함되므로 신뢰할 수 있는 곳에 보관해 주세요.
          </Detail>
          <Detail heading="초기화와 백업">
            초기화하면 앱 안의 학습 기록과 이전 버전 기록을 지웁니다. 따로 내보낸 파일과 운영체제에서 만든 백업은 직접 관리해야 합니다.
          </Detail>
          <Detail heading="음성과 외부 링크">
            발음은 기기의 음성 합성 기능(TTS)을 사용합니다. 음성 엔진 설정에 따라 네트워크를 사용할 수 있습니다. 오프라인 음성은 기기 설정에서 내려받으세요. 자료 출처와 문의 링크는 외부 브라우저에서 열립니다.
          </Detail>
        </Row>
        <View style={styles.divider} />
        <Row icon="book" label="학습 자료와 이용 안내" disabled={busy}>
          <Detail heading="학습 범위">
            전체 {VOCABULARY.length.toLocaleString()}개 중 {eligible.toLocaleString()}개를 학습할 수 있습니다. 뜻과 예문은 프로젝트에서 작성하거나 AI로 교정했습니다. HSK 공식 인증 자료가 아니며 한국어 뜻과 예문은 공식 번역이 아닙니다. 오류는 아래 문의로 알려 주세요.
          </Detail>
          <Detail heading="발음과 학습 단계">
            발음은 기기마다 다를 수 있습니다. 여러 발음이 있는 한자는 화면의 병음도 함께 확인해 주세요. ‘장기 기억’은 자기 평가에 따른 학습 분류입니다.
          </Detail>
          <Detail heading="어휘와 품사">
            어휘, 급수, 병음, 품사는 중외언어교류협력센터의 공식 HSK 시험 대강(2026년 7월 시행)과 대조했습니다. 초기 전사 자료는 profesorm/hsk30 · CC BY 4.0입니다.
          </Detail>
          <Detail heading="예문과 번역">
            중국어 예문 교정에 no7z/hsk-sentences-audio · CC BY-SA 4.0 자료를 사용했습니다. 해당 예문과 한국어 번역 수정본은 같은 라이선스로 제공합니다. 카드별 출처와 아래 저장소의 전체 기록을 확인할 수 있습니다.
          </Detail>
        </Row>
        <View style={styles.divider} />
        <Row icon="layers" label="자료 출처와 라이선스 보기" disabled={busy} external
          onPress={() => openLink('/blob/main/data/ATTRIBUTION.md')} />
        <View style={styles.divider} />
        <Row icon="help" label="오류 제보 및 문의" disabled={busy} external onPress={() => openLink('/issues')} />
      </View>
      {feedback?.task === 'link' && <Notice feedback={feedback} />}
      <Text style={styles.version}>버전 {appConfig.expo.version} · HSK Plus Ultra</Text>
    </ScrollView>

    {pending !== null && <Modal transparent visible animationType="fade" onRequestClose={cancel}>
      <SafeAreaView style={[styles.overlay, { paddingHorizontal }]}>
        <ScrollView accessibilityViewIsModal style={styles.dialog} contentContainerStyle={styles.dialogContent}>
          <View style={[styles.badge, resetting ? styles.errorNote : styles.warningBadge]}>
            <Icon name={resetting ? 'trash' : 'upload'} color={resetting ? COLORS.danger : COLORS.ink} size={24} />
          </View>
          <Text accessibilityRole="header" style={styles.dialogHeading}>
            {resetting ? '학습 기록을 지울까요?' : '백업으로 교체할까요?'}
          </Text>
          {pending !== 'reset' && <Text style={styles.preview}>{summary(pending)}</Text>}
          <Text style={styles.dialogBody}>
            {resetting
              ? '학습 단계와 진행 중인 학습, 학습량 설정을 모두 지웁니다. 되돌리려면 미리 내보낸 백업이 필요합니다.'
              : '현재 기록을 불러온 백업으로 교체합니다. 지금 기록을 보관하려면 취소하고 먼저 백업해 주세요.'}
          </Text>
          {feedback?.task === 'confirm' && <Notice feedback={feedback} />}
          <View style={[styles.actions, stack && styles.stack]}>
            <View style={!stack && styles.flex}>
              <Action label="취소" variant="cancel" disabled={busy} onPress={cancel} />
            </View>
            <View style={!stack && styles.flex}>
              <Action label={resetting ? '모두 초기화' : '기록 교체'} variant={resetting ? 'danger' : 'primary'}
                disabled={busy} loading={task === 'confirm'} onPress={confirm} />
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  content: { width: '100%', maxWidth: 740, alignSelf: 'center', paddingBottom: 36 },
  flex: { flex: 1, minWidth: 0 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 16 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  backButton: { backgroundColor: COLORS.surface, borderRadius: 16, borderWidth: 1, borderColor: COLORS.line },
  title: { flex: 1, textAlign: 'center', color: COLORS.ink, fontSize: 19, fontWeight: '800', letterSpacing: -0.45 },
  card: { backgroundColor: COLORS.surface, borderRadius: 18, paddingVertical: 4, borderColor: COLORS.line, borderWidth: 1 },
  overview: { paddingHorizontal: 16, paddingTop: 15, paddingBottom: 4, gap: 16 },
  overviewRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  badge: { width: 46, height: 46, borderRadius: 15, backgroundColor: COLORS.mintSoft, alignItems: 'center', justifyContent: 'center' },
  warningBadge: { backgroundColor: COLORS.yellowSoft },
  heading: { fontSize: 18, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.4 },
  summary: { fontSize: 14, fontWeight: '500', color: COLORS.subtext, letterSpacing: -0.15 },
  sectionTitle: { color: COLORS.text, fontSize: 17, fontWeight: '800', marginTop: 22, marginBottom: 10, paddingHorizontal: 3 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingVertical: 14, paddingHorizontal: 14, marginHorizontal: 4, gap: 12, borderRadius: 14 },
  rowLabel: { flex: 1, minWidth: 0, fontSize: 15, fontWeight: '600', color: COLORS.text, letterSpacing: -0.2 },
  rowPressed: { backgroundColor: COLORS.mintSoft },
  divider: { height: 1, marginLeft: 51, marginRight: 18, backgroundColor: COLORS.line },
  details: { paddingHorizontal: 18, paddingBottom: 20, paddingTop: 4, gap: 14 },
  detail: { gap: 5 },
  detailTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  body: { fontSize: 14, lineHeight: 22, color: COLORS.subtext },
  note: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 8, paddingVertical: 8, marginTop: 6, borderRadius: 12, gap: 8 },
  successNote: { backgroundColor: COLORS.mintSoft },
  success: { color: COLORS.success },
  errorNote: { backgroundColor: '#FFF0EE' },
  danger: { color: COLORS.danger },
  version: { textAlign: 'center', color: COLORS.subtext, fontSize: 13, marginTop: 20 },
  overlay: { flex: 1, justifyContent: 'center', paddingVertical: 12, backgroundColor: 'rgba(14,32,27,0.52)' },
  dialog: { flexGrow: 0, maxHeight: '100%', width: '100%', maxWidth: 460, alignSelf: 'center', borderRadius: 22, backgroundColor: COLORS.surface },
  dialogContent: { padding: 20, gap: 14 },
  dialogHeading: { color: COLORS.ink, fontSize: 21, fontWeight: '800', letterSpacing: -0.45 },
  preview: { padding: 12, borderRadius: 12, fontSize: 14, fontWeight: '700', color: COLORS.success, backgroundColor: COLORS.mintSoft },
  dialogBody: { fontSize: 15, lineHeight: 24, color: COLORS.subtext },
  actions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  stack: { flexDirection: 'column' },
  action: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', minHeight: 50, gap: 9, paddingVertical: 12, paddingHorizontal: 12, backgroundColor: COLORS.yellow, borderRadius: 14 },
  actionText: { flexShrink: 1, textAlign: 'center', fontSize: 16, fontWeight: '800', letterSpacing: -0.3 },
  cancel: { backgroundColor: COLORS.mintSoft },
  erase: { backgroundColor: COLORS.danger },
  pressed: { opacity: 0.78 },
  disabled: { opacity: 0.58 },
});
