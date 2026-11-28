import React, { useEffect, useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  ScrollViewInstance,
  Text,
  View,
} from 'react-native';
import { theme } from '../theme';
import { isValidTime } from '../utils/masks';
import { ITEM_H, indexFromOffset, joinTime, pad2, splitTime } from '../utils/wheel';

const VISIBLE = 5; // linhas visíveis; a do meio é a escolhida
const HEIGHT = ITEM_H * VISIBLE;
const PAD = ITEM_H * ((VISIBLE - 1) / 2);
const SETTLE_MS = 140; // tempo parado até considerar a escolha

type WheelProps = {
  label: string;
  count: number;
  value: number;
  onChange: (value: number) => void;
};

function Wheel({ label, count, value, onChange }: WheelProps) {
  const ref = useRef<ScrollViewInstance>(null);
  const committed = useRef(value);
  const latestY = useRef(value * ITEM_H);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const placed = useRef(false);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // Mudança vinda de fora (toque num número ou ajuste de acessibilidade): rola até lá.
  useEffect(() => {
    if (value !== committed.current) {
      committed.current = value;
      ref.current?.scrollTo({ y: value * ITEM_H, animated: true });
    }
  }, [value]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const settle = () => {
    const index = indexFromOffset(latestY.current, count);
    if (index !== committed.current) {
      committed.current = index;
      onChangeRef.current(index);
    }
    if (Math.abs(latestY.current - index * ITEM_H) > 1) {
      ref.current?.scrollTo({ y: index * ITEM_H, animated: true });
    }
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    latestY.current = e.nativeEvent.contentOffset.y;
    clearTimeout(timer.current);
    timer.current = setTimeout(settle, SETTLE_MS);
  };

  return (
    <View
      style={{ flex: 1, alignItems: 'center' }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: pad2(value) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => {
        const step = e.nativeEvent.actionName === 'increment' ? 1 : -1;
        onChange((value + step + count) % count);
      }}
    >
      <Text style={{ color: theme.colors.muted, fontSize: 13, fontWeight: '700', marginBottom: 6 }}>
        {label}
      </Text>
      <View style={{ height: HEIGHT, width: '100%' }}>
        <ScrollView
          ref={ref}
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
          snapToInterval={ITEM_H}
          decelerationRate="fast"
          scrollEventThrottle={16}
          onScroll={onScroll}
          onLayout={() => {
            if (placed.current) return;
            placed.current = true;
            ref.current?.scrollTo({ y: value * ITEM_H, animated: false });
          }}
          contentContainerStyle={{ paddingVertical: PAD }}
        >
          {Array.from({ length: count }, (_, i) => {
            const selected = i === value;
            return (
              <Pressable
                key={i}
                onPress={() => onChange(i)}
                importantForAccessibility="no"
                style={{ height: ITEM_H, alignItems: 'center', justifyContent: 'center' }}
              >
                <Text
                  style={{
                    color: selected ? theme.colors.text : theme.colors.muted,
                    fontSize: selected ? 32 : 22,
                    fontWeight: selected ? '800' : '500',
                  }}
                >
                  {pad2(i)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: PAD,
            height: ITEM_H,
            borderTopWidth: 2,
            borderBottomWidth: 2,
            borderColor: theme.colors.primary,
            backgroundColor: 'rgba(20, 107, 85, 0.07)',
          }}
        />
      </View>
    </View>
  );
}

type Props = {
  /** "HH:mm", 24h. */
  value: string;
  onChange: (time: string) => void;
};

/**
 * Seletor de horas: mostra o horário e, ao tocar, abre dois tambores (hora 00–23 e
 * minuto 00–59). Role até o número desejado ou toque nele. Sempre em 24h.
 */
export function TimeSelect({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const valid = isValidTime(value);
  const [hour, minute] = splitTime(value);

  return (
    <View
      style={{
        borderRadius: 13,
        borderWidth: 1,
        borderColor: open ? theme.colors.primary : theme.colors.border,
        backgroundColor: theme.colors.surface,
        overflow: 'hidden',
      }}
    >
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`Horário do lembrete: ${pad2(hour)} horas e ${pad2(minute)} minutos. ${
          open ? 'Fechar' : 'Alterar'
        }`}
        style={({ pressed }) => ({
          minHeight: 60,
          paddingHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <Text style={{ color: theme.colors.text, fontSize: 28, fontWeight: '800', letterSpacing: 1 }}>
          {valid ? value : '--:--'}
        </Text>
        <Text style={{ color: theme.colors.primary, fontSize: 15, fontWeight: '700' }}>
          {open ? 'Fechar ▴' : 'Alterar ▾'}
        </Text>
      </Pressable>

      {open && (
        <View style={{ paddingHorizontal: 12, paddingBottom: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Wheel label="Hora" count={24} value={hour} onChange={(h) => onChange(joinTime(h, minute))} />
            <Text style={{ color: theme.colors.text, fontSize: 32, fontWeight: '800', marginTop: 20 }}>:</Text>
            <Wheel label="Minuto" count={60} value={minute} onChange={(m) => onChange(joinTime(hour, m))} />
          </View>
          <Pressable
            onPress={() => setOpen(false)}
            accessibilityRole="button"
            style={({ pressed }) => ({
              minHeight: 48,
              marginTop: 10,
              borderRadius: 14,
              backgroundColor: theme.colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <Text style={{ color: theme.colors.white, fontWeight: '700', fontSize: 16 }}>Pronto</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
