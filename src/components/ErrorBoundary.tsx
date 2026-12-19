import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../theme';
import { Icon } from './Icon';

function FailureScreen({ onRetry }: { onRetry: () => void }) {
  const { width } = useWindowDimensions();
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={[styles.content, { paddingHorizontal: width < 365 ? 13 : 20 }]}>
        <View style={styles.card}>
          <View style={styles.badge}>
            <Icon name="alert" size={26} color={COLORS.ink} />
          </View>
          <Text accessibilityRole="alert" style={styles.title}>화면을 표시하지 못했습니다.</Text>
          <Text style={styles.body}>저장된 기록을 지우지 않고 다시 불러옵니다.</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="앱 다시 불러오기"
            onPress={onRetry}
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          >
            <Icon name="repeat" size={21} color={COLORS.ink} />
            <Text style={styles.label}>앱 다시 불러오기</Text>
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
  content: { flexGrow: 1, justifyContent: 'center', paddingVertical: 20 },
  card: {
    width: '100%', maxWidth: 460, alignSelf: 'center', padding: 20, gap: 12, borderRadius: 18,
    borderWidth: 1, borderColor: COLORS.line, backgroundColor: COLORS.surface,
  },
  badge: {
    width: 50, height: 50, alignSelf: 'center', borderRadius: 16, backgroundColor: COLORS.yellowSoft,
    alignItems: 'center', justifyContent: 'center', marginBottom: 4,
  },
  title: { color: COLORS.ink, textAlign: 'center', fontSize: 20, fontWeight: '800', letterSpacing: -0.45 },
  body: { color: COLORS.subtext, textAlign: 'center', fontSize: 15, lineHeight: 24 },
  button: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9,
    paddingHorizontal: 12, paddingVertical: 12, minHeight: 50, borderRadius: 14, marginTop: 8,
    backgroundColor: COLORS.yellow,
  },
  label: { flexShrink: 1, textAlign: 'center', fontSize: 16, fontWeight: '800', color: COLORS.ink },
  pressed: { opacity: 0.78 },
});
