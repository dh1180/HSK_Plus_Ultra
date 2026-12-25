import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../theme';
import { Icon } from './Icon';
import { Text } from './Text';

function FailureScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.message}>
          <Icon name="alert" size={36} color={COLORS.red} />
          <Text accessibilityRole="alert" textBreakStrategy="balanced" style={styles.title}>
            화면을 열지 못했습니다
          </Text>
          <Text textBreakStrategy="balanced" style={styles.body}>저장된 학습 기록은 그대로 유지됩니다.</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="앱 다시 불러오기"
            onPress={onRetry}
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          >
            <Icon name="repeat" size={21} color={COLORS.ink} />
            <Text textBreakStrategy="balanced" style={styles.label}>앱 다시 불러오기</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export class ErrorBoundary extends React.Component<React.PropsWithChildren, { failed: boolean; attempt: number }> {
  state = { failed: false, attempt: 0 };
  static getDerivedStateFromError() { return { failed: true }; }

  render() {
    if (this.state.failed) {
      return <FailureScreen onRetry={() => this.setState(s => ({ failed: false, attempt: s.attempt + 1 }))} />;
    }
    return <React.Fragment key={this.state.attempt}>{this.props.children}</React.Fragment>;
  }
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  content: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  message: { width: '100%', maxWidth: 400, alignSelf: 'center', alignItems: 'center', gap: 10 },
  title: { color: COLORS.ink, textAlign: 'center', fontSize: 23, lineHeight: 31, fontWeight: '800', letterSpacing: -0.6, marginTop: 8 },
  body: { color: COLORS.subtext, textAlign: 'center', fontSize: 15, lineHeight: 24 },
  button: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9,
    alignSelf: 'stretch', padding: 12, minHeight: 52, borderRadius: 14, marginTop: 16,
    backgroundColor: COLORS.yellow,
  },
  label: { flexShrink: 1, textAlign: 'center', fontSize: 16, lineHeight: 23, fontWeight: '800', color: COLORS.ink },
  pressed: { opacity: 0.78 },
});
