import React from 'react';
import { StyleSheet, Text as NativeText, TextProps, TextStyle } from 'react-native';
import { isLoaded } from 'expo-font';

export const fonts = {
  Paper: require('../../assets/fonts/Pretendard-Regular.otf'),
  PaperSemi: require('../../assets/fonts/Pretendard-SemiBold.otf'),
  PaperBold: require('../../assets/fonts/Pretendard-ExtraBold.otf'),
  HanMedium: require('../../assets/fonts/HanStudy-Medium.ttf'),
  HanBold: require('../../assets/fonts/HanStudy-Bold.ttf'),
};

// Use the actual face at normal weight. Synthetic bold can close up the
// counters in small Chinese glyphs, particularly on Android.
export function Text({ style, ...props }: TextProps & { lang?: string }) {
  const face = StyleSheet.flatten(style);
  const weight = Number(face?.fontWeight === 'bold' ? 700 : face?.fontWeight) || 400;
  const han = (props.lang || props.accessibilityLanguage) === 'zh-Hans';
  const family = han ? (weight >= 700 ? 'HanBold' : 'HanMedium')
    : weight >= 750 ? 'PaperBold' : weight >= 500 ? 'PaperSemi' : 'Paper';
  const typography: TextStyle = {
    fontWeight: 'normal', fontFamily: family, includeFontPadding: false,
    letterSpacing: face?.letterSpacing ?? (han ? 0 : -0.25),
  };
  return <NativeText {...props} style={[style, isLoaded(family) && typography]} />;
}
