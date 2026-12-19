import React, { useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { COLORS } from '../theme';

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

type IconName = 'home' | 'search' | 'stats' | 'right' | 'left' | 'arrow';

export function Icon({ name, color = COLORS.subtext }: { name: IconName; color?: string }) {
  const stroke = { borderColor: color };
  const fill = { backgroundColor: color };
  return (
    <View style={styles.icon} aria-hidden>
      {name === 'search' ? (
        <><View style={[styles.lens, stroke]} /><View style={[styles.handle, fill]} /></>
      ) : name === 'home' ? (
        <><View style={[styles.roof, stroke]} /><View style={[styles.house, stroke]} /><View style={[styles.door, fill]} /></>
      ) : name === 'stats' ? (
        <View style={[styles.chart, stroke]}>
          {[7, 14, 10].map(height => <View key={height} style={[styles.column, { height }, fill]} />)}
        </View>
      ) : (
        <>
          {name === 'arrow' && <View style={[styles.shaft, fill]} />}
          <View style={[styles.chevron, stroke, name === 'left' && styles.left, name === 'arrow' && styles.arrow]} />
        </>
      )}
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
        const color = active ? COLORS.success : COLORS.subtext;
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
            {icon && !compact && <Icon name={icon} color={color} />}
            {navigation && active && compact && <View style={styles.indicator} />}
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
  card: { padding: 22, borderRadius: 24, backgroundColor: COLORS.ink, gap: 12 },
  compact: { padding: 14, gap: 8, borderRadius: 19 },
  kicker: { color: COLORS.mint, fontSize: 14, fontWeight: '700' },
  title: { color: COLORS.surface, fontSize: 27, fontWeight: '900', letterSpacing: -0.65 },
  detail: { color: '#E0ECE7', fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 12, rowGap: 5 },
  flex: { flexGrow: 1, flexShrink: 1 },
});

const styles = StyleSheet.create({
  icon: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  lens: { position: 'absolute', left: 1, top: 1, height: 15, width: 15, borderRadius: 8, borderWidth: 2 },
  handle: { position: 'absolute', right: 0, bottom: 3, height: 2, width: 8, borderRadius: 1, transform: [{ rotate: '45deg' }] },
  roof: { position: 'absolute', top: 4, width: 14, height: 14, borderTopWidth: 2, borderLeftWidth: 2, transform: [{ rotate: '45deg' }] },
  house: { position: 'absolute', bottom: 1, width: 15, height: 11, borderWidth: 2, borderTopWidth: 0, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 },
  door: { position: 'absolute', bottom: 2, height: 6, width: 3, borderRadius: 1 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, borderBottomWidth: 2, paddingHorizontal: 2, paddingBottom: 2 },
  column: { width: 2, borderRadius: 1 },
  chevron: { width: 9, height: 9, borderTopWidth: 2, borderRightWidth: 2, transform: [{ rotate: '45deg' }] },
  left: { transform: [{ rotate: '225deg' }] },
  shaft: { position: 'absolute', width: 15, height: 2, left: 2 },
  arrow: { width: 10, height: 10, marginLeft: 5 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', width: '100%' },
  tab: { flex: 1, minHeight: 44, paddingVertical: 6, paddingHorizontal: 2, gap: 4, justifyContent: 'center', alignItems: 'center' },
  twoRows: { flexBasis: '50%' as const },
  tall: { minHeight: 64 },
  tabText: { fontWeight: '600', fontSize: 13, textAlign: 'center' },
  selected: { fontWeight: '900' },
  active: { backgroundColor: COLORS.mintSoft, borderRadius: 12 },
  indicator: { width: 24, height: 3, borderRadius: 2, backgroundColor: COLORS.success },
  pressed: { opacity: 0.76 },
  primary: { width: '100%', maxWidth: 460, alignSelf: 'center', flexDirection: 'row', gap: 10, minHeight: 54, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 10, borderRadius: 15, backgroundColor: COLORS.yellow },
  shortButton: { minHeight: 44, paddingVertical: 7 },
  primaryText: { fontSize: 16, fontWeight: '800', color: COLORS.ink, flexShrink: 1, textAlign: 'center' },
  disabled: { backgroundColor: COLORS.line },
});
