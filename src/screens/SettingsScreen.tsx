import React, { useRef, useState } from 'react';
import {
  ActivityIndicator, Linking, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View,
} from 'react-native';
import { WindowFrame, modalWindow } from '../components/WindowFrame';
import appConfig from '../../app.json';
import licenses from '../../assets/fonts/licenses.json';
import { Icon, type IconName } from '../components/Icon';
import { Text } from '../components/Text';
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
  if (action === 'import' && error instanceof SyntaxError) return '단어판다 백업 파일이 아닙니다.';
  if (error instanceof Error && error.name === 'QuotaExceededError') {
    return '저장 공간이 부족합니다. 여유 공간을 확보한 뒤 다시 시도해 주세요.';
  }
  return error instanceof Error && /[가-힣]/u.test(error.message) ? error.message : errorMessages[action];
}

const eligible = VOCABULARY.filter(w => w.meaningStatus !== 'dictionary-draft').length;
const repository = 'https://github.com/dh1180/HSK_Plus_Ultra';
const summary = (data: AppData) =>
  `학습한 단어 ${Object.values(data.progress).filter(isStudied).length}개 · 한 번에 ${data.dailyTarget}개`;

const typefaces = [
  { name: 'Pretendard', credit: '한국어와 병음에 Kil Hyung-jin의 Pretendard를 사용합니다.', license: licenses.pretendard },
  { name: 'HanStudy', credit: '중국어 간체에 사용하는 HanStudy는 Adobe의 Noto Sans SC에서 학습에 필요한 글자를 추려 만든 글꼴입니다.', license: licenses.hanStudy },
] as const;

function FontLicenses({ onClose }: { onClose: () => void }) {
  const { fontScale } = useWindowDimensions();
  const [selected, setSelected] = useState<typeof typefaces[number]>(typefaces[0]);
  return <Modal {...modalWindow} visible onRequestClose={onClose} animationType="fade">
    <WindowFrame>
      <View accessibilityViewIsModal style={styles.licensePage}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.licenseTitle}>글꼴 라이선스</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="글꼴 라이선스 닫기" onPress={onClose}
            style={({ pressed }) => [styles.navButton, pressed && styles.pressed]}>
            <Icon name="close" color={COLORS.ink} size={23} />
          </Pressable>
        </View>
        <View accessibilityRole="tablist" accessibilityLabel="글꼴 선택" style={styles.tabs}>
          {typefaces.map(face => <Pressable
            key={face.name}
            accessibilityRole="tab"
            accessibilityLabel={face.name}
            accessibilityState={{ selected: selected === face }}
            onPress={() => setSelected(face)}
            style={({ pressed }) => [
              styles.tab, { flexBasis: 106 * fontScale }, selected === face && styles.selectedTab, pressed && styles.pressed,
            ]}
          >
            <Text style={styles.tabLabel}>{face.name}</Text>
          </Pressable>)}
        </View>
        <ScrollView key={selected.name} contentContainerStyle={styles.licenseContent}>
          <Text style={styles.body}>{selected.credit}</Text>
          <Text selectable lang="en" accessibilityLanguage="en" style={styles.license}>{selected.license}</Text>
        </ScrollView>
      </View>
    </WindowFrame>
  </Modal>;
}

interface RowProps {
  icon: IconName;
  label: string;
  disabled: boolean;
  loading?: boolean;
  danger?: boolean;
  external?: boolean | 'email';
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
      accessibilityHint={external === 'email' ? '이메일 앱에서 엽니다.' : external ? '외부 브라우저에서 엽니다.' : undefined}
      accessibilityState={{ disabled, busy: loading, expanded: toggle ? expanded : undefined }}
      aria-expanded={toggle ? expanded : undefined}
      disabled={disabled}
      onPress={toggle ? () => setExpanded(value => !value) : onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed, disabled && !loading && styles.disabled]}
    >
      {loading ? <ActivityIndicator accessibilityLabel="처리 중" color={COLORS.ink} /> :
        <Icon name={icon} size={20} color={danger ? COLORS.danger : COLORS.ink} />}
      <Text textBreakStrategy="balanced" style={[styles.rowLabel, danger && styles.danger]}>{label}</Text>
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

function Notice({ feedback, hint, minHeight }: { feedback?: Feedback | null; hint?: string; minHeight?: number }) {
  return (
    <View style={[styles.note, { minHeight }, feedback && (feedback.error ? styles.errorNote : styles.successNote)]}>
      <Icon name={!feedback ? 'info' : feedback.error ? 'alert' : 'check'} size={18}
        color={!feedback ? COLORS.subtext : feedback.error ? COLORS.danger : COLORS.success} />
      <Text accessibilityRole={feedback ? 'alert' : undefined} accessibilityLiveRegion="polite"
        style={[styles.body, styles.flex, feedback && (feedback.error ? styles.danger : styles.success)]}>
        {feedback?.text ?? hint}
      </Text>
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
      <Text textBreakStrategy="balanced" style={[styles.actionText, { color }]}>{label}</Text>
    </Pressable>
  );
}

export function SettingsScreen({ data, recovery, onBack, onReplace, onReset }: Props) {
  const { width, fontScale } = useWindowDimensions();
  const paddingHorizontal = width < 365 ? 16 : 22;
  const available = width - paddingHorizontal * 2;
  const stack = (Math.min(available, 460) - 40) / fontScale < 235;
  // Reserve the usual hint and confirmation height, allowing longer errors to wrap.
  const noteWidth = (Math.min(available, 640) - 50) / fontScale;
  const noteHeight = 20 + Math.ceil(21 * fontScale) * (noteWidth < 280 ? 3 : noteWidth < 520 ? 2 : 1);
  const [task, setTask] = useState<Task | null>(null);
  const [showLicenses, setShowLicenses] = useState(false);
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
    return pending === 'reset' ? '학습 기록을 초기화했습니다.' : '백업에서 학습 기록을 불러왔습니다.';
  });

  return <View style={styles.safe}>
    <View style={[styles.content, { paddingHorizontal }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="돌아가기"
          accessibilityState={{ disabled: busy }}
          disabled={busy}
          style={({ pressed }) => [styles.navButton, pressed && styles.pressed, busy && styles.disabled]}
          onPress={onBack}
        >
          <Icon name="left" color={COLORS.ink} size={24} />
        </Pressable>
        <Text accessibilityRole="header" accessibilityLabel="설정 및 기록 관리" style={styles.title}>
          설정
        </Text>
        <View style={styles.navButton} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.overview}>
          <Text accessibilityRole="header" style={styles.heading}>{recovery ? '기록 복구' : '내 학습 기록'}</Text>
          {recovery ? <Text accessibilityRole="alert" style={styles.body}>
            기록을 읽지 못했습니다. 원본을 먼저 내보낸 뒤 저장해 둔 백업을 불러오거나 기록을 초기화해 주세요.
          </Text> : <Text textBreakStrategy="balanced" style={styles.summary}>{summary(data)}</Text>}
        </View>
        <Action label={recovery ? '손상된 원본 내보내기' : '기록 백업 내보내기'} icon="download"
          disabled={busy} loading={task === 'export'} onPress={exportRecords} />
        <Row icon="upload" label="백업 파일 불러오기" disabled={busy} loading={task === 'import'} onPress={importRecords} />
        <View style={styles.divider} />
        <Row icon="trash" label="학습 기록 초기화" disabled={busy} danger
          onPress={() => { setFeedback(null); setPending('reset'); }} />
        <Notice minHeight={noteHeight} feedback={!pending && feedback?.task !== 'link' ? feedback : null}
          hint={recovery ? '손상된 원본은 보관용입니다. 복원할 때는 정상적인 백업 파일을 선택해 주세요.'
            : '기록은 이 기기에 저장됩니다. 앱을 지우거나 기기를 바꾸기 전에 백업해 주세요.'} />

        <Text accessibilityRole="header" style={styles.sectionTitle}>안내 및 지원</Text>
        <Row icon="shield" label="개인정보처리방침" disabled={busy}>
          <Detail heading="계정 없이 이용">
            이름, 이메일, 위치, 연락처를 요청하지 않습니다. 학습 기록은 자체 서버로 전송하지 않으며, 광고·추적·분석 SDK를 사용하지 않습니다.
          </Detail>
          <Detail heading="기기에 저장하는 정보">
            단어별 학습 단계, 복습 예정 시각, 응답 횟수, 학습량 설정과 진행 중인 학습을 저장합니다. 백업 파일은 별도로 암호화하지 않으며 공유 후 임시 파일이 기기에 남을 수 있습니다. 안전한 곳에 보관해 주세요.
          </Detail>
          <Detail heading="초기화와 백업">
            초기화하면 이전 버전을 포함해 앱 안의 학습 기록이 지워집니다. 따로 내보낸 파일과 운영체제에서 만든 백업은 직접 관리해 주세요.
          </Detail>
          <Detail heading="음성과 외부 링크">
            발음은 기기의 음성 합성 기능(TTS)으로 재생됩니다. 엔진 설정에 따라 단어나 예문이 음성 제공자에게 전송될 수 있습니다. 오프라인 음성은 기기 설정에서 내려받으세요. 출처와 문의 게시판은 외부 브라우저에서 열립니다.
          </Detail>
          <Detail heading="개인정보 문의">
            MD테크 고객지원 주소는 mdtech26@naver.com입니다. 공개 게시판에 개인정보나 백업 파일을 올리지 마세요.
          </Detail>
          <Row icon="shield" label="개인정보처리방침 전문 보기" disabled={busy} external
            onPress={() => openLink('/blob/a8d791a7594371317098fc17b44c118d101a8a4b/docs/PRIVACY.md')} />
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
        <Row icon="info" label="글꼴 라이선스" disabled={busy} onPress={() => setShowLicenses(true)} />
        <View style={styles.divider} />
        <Row icon="help" label="MD테크 고객지원" disabled={busy}>
          <Detail heading="이메일로 문의하기">
            오류가 발생한 화면과 상황을 알려 주세요. 학습 기록이나 백업 파일은 보내지 마세요.
          </Detail>
          <Row icon="help" label="mdtech26@naver.com" disabled={busy} external="email"
            onPress={() => void run('link', async () => { await Linking.openURL('mailto:mdtech26@naver.com'); })} />
        </Row>
        <View style={styles.divider} />
        <Row icon="help" label="공개 오류 게시판" disabled={busy} external onPress={() => openLink('/issues')} />
        {feedback?.task === 'link' && <Notice feedback={feedback} />}
        <Text style={styles.version}>{appConfig.expo.name} · 버전 {appConfig.expo.version}</Text>
      </ScrollView>
    </View>

    {showLicenses && <FontLicenses onClose={() => setShowLicenses(false)} />}
    {pending !== null && <Modal {...modalWindow} transparent visible animationType="fade" onRequestClose={cancel}>
      <WindowFrame background="rgba(34,38,36,0.5)">
        <View style={[styles.overlay, { paddingHorizontal }]}>
          <ScrollView accessibilityViewIsModal style={styles.dialog} contentContainerStyle={styles.dialogContent}>
            <View style={[styles.badge, resetting ? styles.errorNote : styles.warningBadge]}>
              <Icon name={resetting ? 'trash' : 'upload'} color={resetting ? COLORS.danger : COLORS.ink} size={24} />
            </View>
            <Text accessibilityRole="header" textBreakStrategy="balanced" style={styles.dialogHeading}>
              {resetting ? '학습 기록을 지울까요?' : '백업으로 교체할까요?'}
            </Text>
            {pending !== 'reset' && <Text style={styles.preview}>{summary(pending)}</Text>}
            <Text style={styles.dialogBody}>
              {resetting
                ? '학습 기록과 학습량 설정을 모두 지웁니다. 복원하려면 미리 저장한 백업이 필요합니다.'
                : '현재 기록이 백업 파일의 내용으로 바뀝니다. 지금 기록을 보관하려면 취소하고 먼저 백업해 주세요.'}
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
        </View>
      </WindowFrame>
    </Modal>}
  </View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  content: { flex: 1, width: '100%', maxWidth: 684, alignSelf: 'center' },
  scrollContent: { paddingTop: 18, paddingBottom: 32 },
  flex: { flex: 1, minWidth: 0 },
  header: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, marginHorizontal: -10 },
  navButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, textAlign: 'center', color: COLORS.ink, fontSize: 19, lineHeight: 26, fontWeight: '800' },
  overview: { gap: 6, marginBottom: 18 },
  badge: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  warningBadge: { backgroundColor: COLORS.yellowSoft },
  heading: { fontSize: 24, lineHeight: 31, fontWeight: '800', color: COLORS.ink, letterSpacing: -0.6 },
  summary: { fontSize: 15, lineHeight: 22, fontWeight: '500', color: COLORS.subtext },
  sectionTitle: { color: COLORS.ink, fontSize: 19, lineHeight: 26, fontWeight: '800', marginTop: 30, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingVertical: 13, paddingHorizontal: 3, gap: 12, borderRadius: 8 },
  rowLabel: { flex: 1, minWidth: 0, fontSize: 16, lineHeight: 23, fontWeight: '600', color: COLORS.text },
  rowPressed: { backgroundColor: COLORS.paper },
  divider: { height: 1, marginLeft: 35, backgroundColor: COLORS.line },
  details: { paddingBottom: 20, paddingTop: 4, gap: 16 },
  detail: { gap: 5 },
  detailTitle: { fontSize: 15, lineHeight: 22, fontWeight: '700', color: COLORS.text },
  body: { fontSize: 14, lineHeight: 21, color: COLORS.subtext },
  note: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: COLORS.paper, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, gap: 8 },
  successNote: { backgroundColor: COLORS.mintSoft },
  success: { color: COLORS.success },
  errorNote: { backgroundColor: '#FFF0EE' },
  danger: { color: COLORS.danger },
  version: { textAlign: 'center', color: COLORS.subtext, fontSize: 13, lineHeight: 19, marginTop: 24 },
  licensePage: { flex: 1, width: '100%', maxWidth: 680, alignSelf: 'center', paddingHorizontal: 20 },
  licenseTitle: { flex: 1, fontSize: 20, lineHeight: 28, fontWeight: '800', color: COLORS.ink, marginLeft: 10 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: COLORS.paper, borderRadius: 12, padding: 4, gap: 4 },
  tab: { minHeight: 44, flexGrow: 1, flexShrink: 1, paddingVertical: 8, justifyContent: 'center', borderRadius: 9 },
  selectedTab: { backgroundColor: COLORS.yellow },
  tabLabel: { textAlign: 'center', color: COLORS.ink, fontWeight: '700', fontSize: 15, lineHeight: 21 },
  licenseContent: { paddingVertical: 20, gap: 18 },
  license: { color: COLORS.text, fontSize: 14, lineHeight: 21, letterSpacing: 0 },
  overlay: { flex: 1, justifyContent: 'center', paddingVertical: 12 },
  dialog: { flexGrow: 0, maxHeight: '100%', width: '100%', maxWidth: 460, alignSelf: 'center', borderRadius: 22, backgroundColor: COLORS.surface },
  dialogContent: { padding: 20, gap: 14 },
  dialogHeading: { color: COLORS.ink, fontSize: 21, lineHeight: 28, fontWeight: '800', letterSpacing: -0.45 },
  preview: { padding: 12, borderRadius: 10, fontSize: 14, lineHeight: 21, fontWeight: '700', color: COLORS.ink, backgroundColor: COLORS.paper },
  dialogBody: { fontSize: 15, lineHeight: 24, color: COLORS.subtext },
  actions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  stack: { flexDirection: 'column' },
  action: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', minHeight: 52, gap: 9, paddingVertical: 12, paddingHorizontal: 12, backgroundColor: COLORS.yellow, borderRadius: 14 },
  actionText: { flexShrink: 1, textAlign: 'center', fontSize: 16, lineHeight: 23, fontWeight: '800', letterSpacing: -0.3 },
  cancel: { backgroundColor: COLORS.paper },
  erase: { backgroundColor: COLORS.danger },
  pressed: { opacity: 0.78 },
  disabled: { opacity: 0.58 },
});
