export type ToneId =
  | 'sino'
  | 'suave'
  | 'gota'
  | 'harpa'
  | 'piano'
  | 'marimba'
  | 'passaros'
  | 'despertador'
  | 'relogio'
  | 'digital'
  | 'triplo'
  | 'urgente'
  | 'sistema';

export type ToneGroup = 'suaves' | 'classicos' | 'insistentes' | 'sistema';

export type Tone = {
  id: ToneId;
  group: ToneGroup;
  label: string;
  description: string;
  /** Nome do arquivo em res/raw (declarado em "sounds" no app.json). null = som do sistema. */
  file: string | null;
  /** Fonte para a pré-escuta dentro do app. null = sem pré-escuta. */
  preview: number | null;
};

export const DEFAULT_TONE: ToneId = 'sino';

export const GROUPS: { id: ToneGroup; label: string }[] = [
  { id: 'suaves', label: 'Suaves' },
  { id: 'classicos', label: 'Clássicos' },
  { id: 'insistentes', label: 'Insistentes' },
  { id: 'sistema', label: 'Do celular' },
];

export const TONES: Tone[] = [
  {
    id: 'sino',
    group: 'suaves',
    label: 'Sino',
    description: 'Badalada clara, fácil de reconhecer',
    file: 'tom_sino.mp3',
    preview: require('../../assets/sounds/tom_sino.mp3'),
  },
  {
    id: 'suave',
    group: 'suaves',
    label: 'Suave',
    description: 'Três notas calmas, sem susto',
    file: 'tom_suave.mp3',
    preview: require('../../assets/sounds/tom_suave.mp3'),
  },
  {
    id: 'gota',
    group: 'suaves',
    label: 'Gota',
    description: 'Duas notas curtas e delicadas',
    file: 'tom_gota.mp3',
    preview: require('../../assets/sounds/tom_gota.mp3'),
  },
  {
    id: 'harpa',
    group: 'suaves',
    label: 'Harpa',
    description: 'Notas subindo e descendo, como uma harpa',
    file: 'tom_harpa.mp3',
    preview: require('../../assets/sounds/tom_harpa.mp3'),
  },
  {
    id: 'piano',
    group: 'suaves',
    label: 'Piano',
    description: 'Melodia curta de quatro notas',
    file: 'tom_piano.mp3',
    preview: require('../../assets/sounds/tom_piano.mp3'),
  },
  {
    id: 'marimba',
    group: 'suaves',
    label: 'Marimba',
    description: 'Batidas de madeira, alegres',
    file: 'tom_marimba.mp3',
    preview: require('../../assets/sounds/tom_marimba.mp3'),
  },
  {
    id: 'passaros',
    group: 'suaves',
    label: 'Pássaros',
    description: 'Gorjeios, para acordar devagar',
    file: 'tom_passaros.mp3',
    preview: require('../../assets/sounds/tom_passaros.mp3'),
  },
  {
    id: 'despertador',
    group: 'classicos',
    label: 'Despertador',
    description: 'Bips rápidos, como um relógio digital',
    file: 'tom_despertador.mp3',
    preview: require('../../assets/sounds/tom_despertador.mp3'),
  },
  {
    id: 'relogio',
    group: 'classicos',
    label: 'Relógio antigo',
    description: 'Campainha de martelo, como a dos relógios de corda',
    file: 'tom_relogio.mp3',
    preview: require('../../assets/sounds/tom_relogio.mp3'),
  },
  {
    id: 'digital',
    group: 'classicos',
    label: 'Digital',
    description: 'Quatro notas subindo',
    file: 'tom_digital.mp3',
    preview: require('../../assets/sounds/tom_digital.mp3'),
  },
  {
    id: 'triplo',
    group: 'insistentes',
    label: 'Bip triplo',
    description: 'Três bips seguidos, difícil de ignorar',
    file: 'tom_triplo.mp3',
    preview: require('../../assets/sounds/tom_triplo.mp3'),
  },
  {
    id: 'urgente',
    group: 'insistentes',
    label: 'Urgente',
    description: 'Mais alto e insistente, para quem tem sono pesado',
    file: 'tom_urgente.mp3',
    preview: require('../../assets/sounds/tom_urgente.mp3'),
  },
  {
    id: 'sistema',
    group: 'sistema',
    label: 'Padrão do celular',
    description: 'Usa o som de notificação do aparelho',
    file: null,
    preview: null,
  },
];

export function getTone(id: ToneId): Tone {
  return TONES.find((t) => t.id === id) ?? (TONES.find((t) => t.id === DEFAULT_TONE) as Tone);
}

/** Converte valores antigos do banco ('default', 'gentle') e qualquer valor desconhecido. */
export function normalizeTone(value: unknown): ToneId {
  if (value === 'gentle') return 'suave';
  return TONES.some((t) => t.id === value) ? (value as ToneId) : DEFAULT_TONE;
}
