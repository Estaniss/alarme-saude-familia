/** Altura de cada linha do seletor de horas. */
export const ITEM_H = 52;

export const pad2 = (n: number) => String(n).padStart(2, '0');

/** Qual linha está no centro, dado o quanto a lista foi rolada. */
export function indexFromOffset(offsetY: number, count: number) {
  return Math.min(count - 1, Math.max(0, Math.round(offsetY / ITEM_H)));
}

/** "HH:mm" -> [hora, minuto]; valor inválido cai em 08:00. */
export function splitTime(value: string): [number, number] {
  const m = /^(\d{2}):(\d{2})$/.exec(value);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return [8, 0];
  return [Number(m[1]), Number(m[2])];
}

export const joinTime = (hour: number, minute: number) => `${pad2(hour)}:${pad2(minute)}`;
