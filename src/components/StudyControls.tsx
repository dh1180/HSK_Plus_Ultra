import React, { useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { COLORS, LEVEL_META } from '../theme';
import { HskLevel } from '../types';
import { Icon, IconName } from './Icon';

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

export function LevelMark({ level, size = 36 }: { level: HskLevel; size?: number }) {
  const { soft, accent, sample } = LEVEL_META[level];
  return (
    <View style={{ width: size, height: size }} aria-hidden pointerEvents="none">
      <View style={[styles.sheet, { borderRadius: size * 0.23, backgroundColor: accent }]} />
      <View style={[styles.face, { borderRadius: size * 0.23, backgroundColor: soft }]}>
        <Text {...chinese} allowFontScaling={false} style={{
          fontSize: size * 0.51, color: accent, fontWeight: '800', includeFontPadding: false,
        }}>{sample}</Text>
      </View>
    </View>
  );
}

interface TabProps<T extends string> {
  items: { id: T; label: string; icon?: IconName }[];
  label: string;
  selected: T;
  onChange: (id: T) => void;
  navigation?: boolean;
}

export function Tabs<T extends string>({ items, label, selected, onChange, navigation }: TabProps<T>) {
  const { width, height, fontScale } = useWindowDimensions();
  const refs = useRef<(React.ComponentRef<typeof View> | null)[]>([]);
  const compact = height < 410 || width / fontScale < 290;
  const split = width / fontScale < (navigation ? 156 : 284);
  const twoRows = !navigation && width / fontScale < 372;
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
        const color = active ? COLORS.ink : COLORS.subtext;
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
              styles.tab,
              twoRows && styles.twoRows,
              navigation && !compact && styles.tall,
              active && !navigation && styles.active,
              pressed && styles.pressed,
            ]}
          >
            {icon && !compact && (
              <View style={[styles.navIcon, active && styles.navActive]}>
                <Icon name={icon} color={color} size={21} />
              </View>
            )}
            {navigation && compact && <View style={[styles.indicator, active && styles.navActive]} />}
            <Text style={[styles.tabText, { color }, active && styles.selected]}>
              {split ? title.replace(' ', '\n') : title}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function PrimaryAction({ label, accessibilityLabel, onPress, disabled = false }: {
  label: string;
  accessibilityLabel?: string;
  onPress: () => void;
  disabled?: boolean;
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
        styles.primary, height < 410 && styles.shortButton, disabled && styles.disabled, pressed && styles.pressed,
      ]}
    >
      <Text style={styles.primaryText}>{label}</Text>
      {!disabled && <Icon name="arrow" color={COLORS.ink} />}
    </Pressable>
  );
}

export const hero = StyleSheet.create({
  card: { padding: 20, borderRadius: 24, backgroundColor: COLORS.ink, gap: 14 },
  compact: { padding: 14, gap: 8, borderRadius: 19 },
  kicker: { color: COLORS.mint, fontSize: 14, fontWeight: '700' },
  title: { color: COLORS.surface, fontSize: 26, fontWeight: '800', letterSpacing: -0.6 },
  detail: { color: '#E0ECE7', fontSize: 14, lineHeight: 21 },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 12, rowGap: 5 },
  flex: { flexGrow: 1, flexShrink: 1 },
});

const styles = StyleSheet.create({
  sheet: { position: 'absolute', width: '86%', height: '88%', bottom: '3%', left: '3%', transform: [{ rotate: '-10deg' }], opacity: 0.34 },
  face: { position: 'absolute', width: '88%', height: '90%', right: 0, top: 0, alignItems: 'center', justifyContent: 'center' },
  navIcon: { width: 52, height: 30, borderRadius: 15, justifyContent: 'center', alignItems: 'center' },
  navActive: { backgroundColor: COLORS.yellow },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', width: '100%' },
  tab: { flex: 1, minHeight: 44, paddingVertical: 6, paddingHorizontal: 2, gap: 4, justifyContent: 'center', alignItems: 'center' },
  twoRows: { flexBasis: '50%' as const },
  tall: { minHeight: 66 },
  tabText: { fontWeight: '600', fontSize: 13, textAlign: 'center' },
  selected: { fontWeight: '900' },
  active: { backgroundColor: COLORS.yellowSoft, borderRadius: 12 },
  indicator: { width: 24, height: 3, borderRadius: 2 },
  pressed: { opacity: 0.76 },
  primary: { width: '100%', maxWidth: 560, alignSelf: 'center', flexDirection: 'row', gap: 10, minHeight: 52, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 10, borderRadius: 15, backgroundColor: COLORS.yellow },
  shortButton: { minHeight: 44, paddingVertical: 7 },
  primaryText: { fontSize: 16, fontWeight: '800', color: COLORS.ink, flexShrink: 1, textAlign: 'center' },
  disabled: { backgroundColor: COLORS.line },
});
