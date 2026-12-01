import type { ToneId } from './data/tones';

export type Reminder = {
  id: string;
  title: string;
  time: string; // HH:mm local, 24h
  days: number[]; // 0=domingo ... 6=sábado; [] = todos os dias
  intervalHours?: number; // 1–24; quando definido, ignora os dias
  sound: ToneId;
  enabled: boolean;
};
