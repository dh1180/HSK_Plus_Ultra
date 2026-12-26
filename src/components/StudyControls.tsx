import React, { useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { COLORS } from '../theme';
import { Icon, IconName } from './Icon';
import { Text } from './Text';

export { Icon };
export const chinese = Platform.OS === 'web' ? { lang: 'zh-Hans' } : { accessibilityLanguage: 'zh-Hans' };

export function useStudyClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const timer = setInterval(refresh, 30_000);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
    });
    return () => { clearInterval(timer); subscription.remove(); };
  }, []);
  return now;
}

interface TabProps<T extends string> {
  items: { id: T; label: string; icon?: IconName }[];
  label: string;
  selected: T;
  onChange: (id: T) => void;
  navigation?: boolean;
}

function TabIcon({ name, active }: { name: IconName; active: boolean }) {
  const ink = active ? COLORS.ink : '#727671';
  const paint = active ? COLORS.yellow : 'none';
  return <View aria-hidden pointerEvents="none">
    <Svg viewBox="0 0 26 26" width={25} height={25} stroke={ink} strokeWidth={2}
      strokeLinejoin="round" strokeLinecap="round" fill={paint}>
      {name === 'home' ? (
        <Path d="M3 11 11.35 3.7Q13 2.24 14.65 3.7L23 11V20Q23 23 20 23H16V16Q16 15 15 15H11Q10 15 10 16V23H6Q3 23 3 20Z"/>
      ) : name === 'search' ? <>
        <Circle cx="11.1" cy="11.1" r="8.1" />
        <Path d="M17.2 17.2 23 23" strokeWidth={2.8} />
      </> : <>
        <Path d="M3 22V13Q3 12 4 12H8V22ZM10.5 22V5Q10.5 4 11.5 4H14.5Q15.5 4 15.5 5V22ZM18 22V9H22Q23 9 23 10V22Z" strokeWidth={1.8}/>
        <Path d="M2 22.5H24" />
      </>}
    </Svg>
  </View>;
}

export function Tabs<T extends string>({ items, label, selected, onChange, navigation }: TabProps<T>) {
  const { width, height, fontScale } = useWindowDimensions();
  const refs = useRef<(React.ComponentRef<typeof View> | null)[]>([]);
  const compact = height < 408 || width / fontScale < 235;
  const split = width / fontScale < (navigation ? 156 : 260);
  const twoRows = !navigation && Math.min(width, 840) / fontScale < 318;
  const move = (e: KeyboardEvent, index: number) => {
    const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: items.length - 1 }[e.key];
    if (next === undefined || e.altKey || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    const target = (next + items.length) % items.length;
    refs.current[target]?.focus();
    onChange(items[target]!.id);
  };
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={styles.tabs}>
      {items.map(({ id, label: title, icon }, i) => {
        const active = id === selected;
        return (
          <Pressable
            key={id}
            ref={node => { refs.current[i] = node; }}
            accessibilityRole="tab"
            accessibilityLabel={title}
            accessibilityState={{ selected: active }}
            aria-selected={active}
            tabIndex={Platform.OS === 'web' ? (active ? 0 : -1) : undefined}
            onKeyDown={Platform.OS === 'web' ? e => {
              if (e.nativeEvent instanceof KeyboardEvent) move(e.nativeEvent, i);
            } : undefined}
            onPress={() => onChange(id)}
            style={({ pressed }) => [
              styles.tab, twoRows && styles.twoRows, navigation && !compact && styles.tall,
              pressed && styles.pressed,
            ]}
          >
            {icon && !compact && <TabIcon name={icon} active={active} />}
            <Text maxFontSizeMultiplier={navigation ? 1.5 : 1.75}
              style={[styles.tabText, !navigation && width / fontScale < 365 && { fontSize: 13 }, navigation && styles.navText, active && styles.selected]}>
              {split ? title.replace(' ', '\n') : title}
            </Text>
            {(!navigation || compact) && <View style={[styles.underline, active && styles.active]} />}
          </Pressable>
        );
      })}
    </View>
  );
}

export function PrimaryAction({ label, accessibilityLabel, onPress, disabled = false, paper = false }: {
  label: string;
  accessibilityLabel?: string;
  onPress: () => void;
  disabled?: boolean;
  paper?: boolean;
}) {
  const { height } = useWindowDimensions();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primary, paper && styles.yellow, height < 410 && styles.shortButton,
        disabled && styles.disabled, pressed && styles.down,
      ]}
    >
      <Text style={[styles.primaryText, (disabled || paper) && styles.dark]}>{label}</Text>
      {!disabled && <Icon name="arrow" size={20} color={paper ? COLORS.ink : COLORS.surface} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', flexWrap: 'wrap', width: '100%' },
  tab: { flex: 1, minHeight: 46, paddingVertical: 7, paddingHorizontal: 2, gap: 5, justifyContent: 'center', alignItems: 'center' },
  twoRows: { flexBasis: '50%' },
  tall: { minHeight: 67 },
  tabText: { color: COLORS.subtext, fontWeight: '600', fontSize: 14, textAlign: 'center' },
  navText: { fontSize: 13 },
  selected: { fontWeight: '800', color: COLORS.ink },
  underline: { position: 'absolute', height: 3, left: '8%', right: '8%', bottom: 0, borderRadius: 2 },
  active: { backgroundColor: COLORS.ink },
  pressed: { opacity: 0.65 },
  primary: { flexDirection: 'row', gap: 10, minHeight: 56, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, backgroundColor: COLORS.ink },
  yellow: { backgroundColor: COLORS.yellow },
  shortButton: { minHeight: 48, paddingVertical: 9 },
  primaryText: { fontSize: 18, fontWeight: '800', color: COLORS.surface, flexShrink: 1, textAlign: 'center', letterSpacing: -0.45 },
  dark: { color: COLORS.ink },
  disabled: { backgroundColor: COLORS.line },
  down: { opacity: 0.84 },
});
