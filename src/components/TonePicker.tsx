import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { getTone, GROUPS, Tone, TONES, ToneId } from '../data/tones';
import { theme } from '../theme';

type Props = {
  value: ToneId;
  onChange: (tone: ToneId) => void;
  /** Agenda um alarme de teste com o toque escolhido. */
  onTest: () => void;
};

/** A pré-escuta para sozinha depois de alguns segundos. */
const PREVIEW_MS = 8000;

/**
 * Escolha do toque do alarme. Recolhido, mostra o toque atual; aberto, lista os
 * toques por estilo. Tocar num toque o seleciona e toca um trecho para ouvir.
 */
export function TonePicker({ value, onChange, onTest }: Props) {
  const [open, setOpen] = useState(false);
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [playing, setPlaying] = useState<ToneId | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const current = getTone(value);

  const stop = () => {
    clearTimeout(timer.current);
    player.pause();
    setPlaying(null);
  };

  useEffect(() => {
    if (status.didJustFinish) {
      clearTimeout(timer.current);
      setPlaying(null);
    }
  }, [status.didJustFinish]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const choose = (tone: Tone) => {
    onChange(tone.id);
    if (!tone.preview) {
      stop();
      return;
    }
    if (playing === tone.id) {
      stop();
      return;
    }
    clearTimeout(timer.current);
    player.replace(tone.preview);
    player.play();
    setPlaying(tone.id);
    timer.current = setTimeout(stop, PREVIEW_MS);
  };

  const toggle = () => {
    if (open) stop();
    setOpen(!open);
  };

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
        onPress={toggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`Toque do alarme: ${current.label}. ${open ? 'Fechar a lista' : 'Alterar'}`}
        style={({ pressed }) => ({
          minHeight: 64,
          paddingHorizontal: 16,
          paddingVertical: 10,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <View style={{ flex: 1, paddingRight: 12 }}>
          <Text style={{ color: theme.colors.text, fontSize: 18, fontWeight: '800' }}>{current.label}</Text>
          <Text style={{ color: theme.colors.muted, fontSize: 13, marginTop: 2 }}>{current.description}</Text>
        </View>
        <Text style={{ color: theme.colors.primary, fontSize: 15, fontWeight: '700' }}>
          {open ? 'Fechar ▴' : 'Alterar ▾'}
        </Text>
      </Pressable>

      {open && (
        <View style={{ paddingHorizontal: 12, paddingBottom: 12, gap: 6 }}>
          {GROUPS.map((group) => {
            const tones = TONES.filter((t) => t.group === group.id);
            if (tones.length === 0) return null;
            return (
              <View key={group.id} style={{ gap: 6 }}>
                <Text
                  accessibilityRole="header"
                  style={{
                    color: theme.colors.muted,
                    fontSize: 12,
                    fontWeight: '800',
                    letterSpacing: 1,
                    marginTop: 8,
                    textTransform: 'uppercase',
                  }}
                >
                  {group.label}
                </Text>
                {tones.map((tone) => {
                  const selected = tone.id === value;
                  return (
                    <Pressable
                      key={tone.id}
                      onPress={() => choose(tone)}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      accessibilityLabel={`${tone.label}. ${tone.description}`}
                      style={({ pressed }) => ({
                        minHeight: 56,
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 12,
                        borderWidth: selected ? 2 : 1,
                        borderColor: selected ? theme.colors.primary : theme.colors.border,
                        backgroundColor: selected ? theme.colors.soft : theme.colors.surface,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12,
                        opacity: pressed ? 0.85 : 1,
                      })}
                    >
                      <View
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: 11,
                          borderWidth: 2,
                          borderColor: selected ? theme.colors.primary : theme.colors.muted,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {selected && (
                          <View
                            style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: theme.colors.primary }}
                          />
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: theme.colors.text, fontSize: 16, fontWeight: '700' }}>
                          {tone.label}
                        </Text>
                        <Text style={{ color: theme.colors.muted, fontSize: 12, marginTop: 1 }}>
                          {tone.description}
                        </Text>
                      </View>
                      {tone.preview && (
                        <Text style={{ color: theme.colors.primary, fontSize: 13, fontWeight: '700' }}>
                          {playing === tone.id ? '■ Parar' : '▶ Ouvir'}
                        </Text>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            );
          })}
          <Text style={{ color: theme.colors.muted, fontSize: 12, marginTop: 6 }}>
            A pré-escuta usa o volume de mídia; o alarme de verdade usa o volume de alarme do celular.
          </Text>
        </View>
      )}

      <Pressable
        onPress={() => {
          stop();
          onTest();
        }}
        accessibilityRole="button"
        style={({ pressed }) => ({
          minHeight: 52,
          marginHorizontal: 12,
          marginBottom: 12,
          marginTop: open ? 0 : 0,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: theme.colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.8 : 1,
        })}
      >
        <Text style={{ color: theme.colors.primary, fontWeight: '700', fontSize: 15 }}>
          Testar alarme em 10 segundos
        </Text>
      </Pressable>
    </View>
  );
}
