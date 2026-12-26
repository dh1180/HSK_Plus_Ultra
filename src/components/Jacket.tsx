import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import appConfig from '../../app.json';
import { COLORS } from '../theme';
import { Text } from './Text';
import { chinese } from './StudyControls';

export function Wordmark() {
  return (
    <View style={styles.brand} accessibilityRole="header" accessibilityLabel={appConfig.expo.name} accessible>
      <View style={styles.seal} aria-hidden>
        <Text {...chinese} allowFontScaling={false} style={styles.character}>汉</Text>
      </View>
      <Text allowFontScaling={false} style={styles.wordmark}>{appConfig.expo.name}</Text>
    </View>
  );
}

// Two layers of foothills, cut like a paper silhouette. They sit behind the
// bottom of the cover so the headline never competes with a busy pattern.
export const Foothills = React.memo(function Foothills() {
  return (
    <View style={styles.landscape} pointerEvents="none" aria-hidden>
      <Svg width="100%" height="100%" viewBox="0 0 420 196" preserveAspectRatio="none">
        <Path d="M0 82C35 68 55 110 95 101S142 52 193 62 270 135 330 87Q404 26 420 33V196H0Z" fill="#FFD032" />
        <Path d="M0 111C58 110 84 129 141 117S208 84 254 91C320 102 364 80 420 72V196H0Z" fill="#F9C42E" />
        <Path d="M0 143q86 1 147-13t96 4q90 35 177-3v65H0Z" fill="#F8BD23" />
      </Svg>
    </View>
  );
});

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9, flexShrink: 1 },
  seal: { width: 32, height: 32, backgroundColor: '#C93821', borderRadius: 9, justifyContent: 'center', alignItems: 'center', transform: [{ rotate: '-5deg' }] },
  character: { fontWeight: '700', fontSize: 21, color: '#FFF9E3', lineHeight: 29 },
  wordmark: { color: COLORS.ink, fontSize: 24, fontWeight: '800', letterSpacing: -1.05 },
  landscape: { position: 'absolute', height: 175, bottom: 0, width: '100%' },
});
