import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../theme';

// Native modals have a separate window. Make its bounds match the provider's
// window so the same insets can be used for dialogs without double padding.
export const modalWindow = Platform.OS === 'android'
  ? { statusBarTranslucent: true, navigationBarTranslucent: true }
  : {};

type Props = React.PropsWithChildren<{
  cover?: boolean;
  tabs?: boolean;
  background?: string;
}>;

// Consume the existing provider's insets in the first layout pass. Mounting
// a native SafeAreaView on each route briefly laid out the route at y=0.
export function WindowFrame({ children, cover, tabs, background = COLORS.background }: Props) {
  const { top, bottom, left, right } = useSafeAreaInsets();
  return (
    <View style={[styles.frame, {
      paddingTop: top, paddingBottom: bottom, paddingLeft: left, paddingRight: right,
      backgroundColor: background,
    }]}>
      {cover && <View pointerEvents="none" style={[styles.top, { height: top }]} />}
      {children}
      {tabs && <View pointerEvents="none" style={[styles.bottom, { height: bottom }]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, minHeight: 0 },
  top: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: COLORS.yellow },
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: COLORS.surface },
});
