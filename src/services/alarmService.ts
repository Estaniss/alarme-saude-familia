import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getTone, ToneId } from '../data/tones';
import { Reminder } from '../types';
import { parseTime, upcomingOccurrences } from '../utils/occurrences';

/** Canal antigo, de um som só. É apagado na primeira abertura depois da atualização. */
const LEGACY_CHANNEL = 'medication-alarms';

/**
 * No Android o som pertence ao canal e não pode ser trocado depois de criado,
 * então existe um canal por toque (criado só quando o toque é usado).
 */
export const channelFor = (tone: ToneId) => `alarme-${tone}`;

export const CATEGORY_ALARM = 'MEDICATION_ALARM';
export const ACTION_CONFIRM = 'CONFIRM';
export const ACTION_SNOOZE = 'SNOOZE';
export const SNOOZE_MINUTES = 10;

const MINUTE = 60_000;
const T = Notifications.SchedulableTriggerInputTypes;

// ---------------------------------------------------------------------------
// Dados que viajam dentro de cada notificação
// ---------------------------------------------------------------------------

export type NotificationData = {
  reminderId: string;
  /** Alarme adiado: agendado uma vez só e preservado quando os agendamentos são renovados. */
  snoozed?: boolean;
};

export function parseNotificationData(raw: unknown): NotificationData | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Record<string, unknown>;
  if (typeof d.reminderId !== 'string') return null;
  return { reminderId: d.reminderId, snoozed: d.snoozed === true };
}

// ---------------------------------------------------------------------------
// Fila: evita que duas reagendagens simultâneas dupliquem notificações
// ---------------------------------------------------------------------------

let chain: Promise<unknown> = Promise.resolve();
function serial<R>(task: () => Promise<R>): Promise<R> {
  const run = chain.then(task, task);
  chain = run.catch(() => undefined);
  return run;
}

// ---------------------------------------------------------------------------
// Preparação: categorias de ação, canais e permissões
// ---------------------------------------------------------------------------

export async function prepareNotifications() {
  if (Platform.OS === 'android') {
    await Notifications.deleteNotificationChannelAsync(LEGACY_CHANNEL).catch(() => undefined);
  }
  await Notifications.setNotificationCategoryAsync(CATEGORY_ALARM, [
    { identifier: ACTION_CONFIRM, buttonTitle: 'Tomei', options: { opensAppToForeground: true } },
    { identifier: ACTION_SNOOZE, buttonTitle: `Adiar ${SNOOZE_MINUTES} min`, options: { opensAppToForeground: true } },
  ]);
  const current = await Notifications.getPermissionsAsync();
  if (!current.granted) await Notifications.requestPermissionsAsync();
}

const readyChannels = new Set<ToneId>();

async function ensureChannel(toneId: ToneId) {
  if (Platform.OS !== 'android' || readyChannels.has(toneId)) return;
  const tone = getTone(toneId);
  await Notifications.setNotificationChannelAsync(channelFor(tone.id), {
    name: `Lembretes: ${tone.label}`,
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 600, 300, 600, 300, 600],
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    // Usa o volume de ALARME (não o de notificação), que costuma estar audível.
    audioAttributes: {
      usage: Notifications.AndroidAudioUsage.ALARM,
      contentType: Notifications.AndroidAudioContentType.SONIFICATION,
    },
    ...(tone.file ? { sound: tone.file } : {}),
  });
  readyChannels.add(toneId);
}

export async function hasExactAlarmPermission() {
  if (Platform.OS !== 'android') return true;
  const result = await Notifications.getExactAlarmPermissionsAsync();
  return result.granted;
}

export async function requestExactAlarmPermission() {
  if (Platform.OS === 'android') await Notifications.requestExactAlarmPermissionsAsync();
}

async function deliveryOption() {
  return Platform.OS === 'android' && (await hasExactAlarmPermission())
    ? ({ delivery: 'alarmClock' } as const)
    : ({} as const);
}

// ---------------------------------------------------------------------------
// Conteúdo
// ---------------------------------------------------------------------------

function alarmContent(reminder: Reminder, extra: { snoozed?: boolean } = {}) {
  return {
    title: extra.snoozed ? 'Lembrete adiado' : 'Hora do seu cuidado',
    body: reminder.title,
    sound: true,
    categoryIdentifier: CATEGORY_ALARM,
    data: { reminderId: reminder.id, ...extra },
  } satisfies Notifications.NotificationContentInput;
}

// ---------------------------------------------------------------------------
// Agendar / cancelar (funções internas, sem fila)
// ---------------------------------------------------------------------------

async function cancelWhere(match: (d: NotificationData) => boolean) {
  const pending = await Notifications.getAllScheduledNotificationsAsync();
  for (const request of pending) {
    const d = parseNotificationData(request.content.data);
    if (d && match(d)) {
      await Notifications.cancelScheduledNotificationAsync(request.identifier).catch(() => undefined);
    }
  }
}

async function scheduleAll(reminder: Reminder) {
  await ensureChannel(reminder.sound);
  const channelId = channelFor(reminder.sound);
  const delivery = await deliveryOption();
  const [hour, minute] = parseTime(reminder.time);

  if (reminder.intervalHours && reminder.intervalHours > 0) {
    // Intervalo em horas: uma notificação por ocorrência dentro da janela de 7 dias.
    for (const when of upcomingOccurrences(reminder)) {
      await Notifications.scheduleNotificationAsync({
        content: alarmContent(reminder),
        trigger: { type: T.DATE, date: when, channelId, ...delivery },
      });
    }
  } else if (reminder.days.length === 0) {
    // Todos os dias: o próprio Android repete, mesmo sem abrir o app.
    await Notifications.scheduleNotificationAsync({
      content: alarmContent(reminder),
      trigger: { type: T.DAILY, hour, minute, channelId, ...delivery },
    });
  } else {
    // Dias escolhidos: um gatilho semanal por dia (weekday do Expo: 1 = domingo).
    for (const day of reminder.days) {
      await Notifications.scheduleNotificationAsync({
        content: alarmContent(reminder),
        trigger: { type: T.WEEKLY, weekday: day + 1, hour, minute, channelId, ...delivery },
      });
    }
  }
}

async function dismissPresented(reminderId: string) {
  const shown = await Notifications.getPresentedNotificationsAsync();
  for (const n of shown) {
    if (parseNotificationData(n.request.content.data)?.reminderId === reminderId) {
      await Notifications.dismissNotificationAsync(n.request.identifier).catch(() => undefined);
    }
  }
}

// ---------------------------------------------------------------------------
// API pública
// ---------------------------------------------------------------------------

/** (Re)agenda um lembrete. Desativar apaga tudo, inclusive um adiamento pendente. */
export function scheduleReminder(reminder: Reminder): Promise<Reminder> {
  return serial(async () => {
    await cancelWhere((d) => d.reminderId === reminder.id && !(reminder.enabled && d.snoozed));
    if (reminder.enabled) await scheduleAll(reminder);
    return reminder;
  });
}

/**
 * Renova os agendamentos de todos os lembretes (ao abrir ou voltar ao app).
 * Preserva alarmes adiados; remove os de lembretes que não existem mais.
 */
export function refreshSchedules(reminders: Reminder[]) {
  return serial(async () => {
    const known = new Set(reminders.map((r) => r.id));
    await cancelWhere((d) => !known.has(d.reminderId) || !d.snoozed);
    for (const reminder of reminders) {
      if (reminder.enabled) await scheduleAll(reminder);
    }
  });
}

export function cancelReminderNotifications(reminder: Reminder) {
  return serial(() => cancelWhere((d) => d.reminderId === reminder.id));
}

/** A pessoa confirmou: tira a notificação da barra e descarta um adiamento pendente. */
export function confirmReminder(reminderId: string) {
  return serial(async () => {
    await cancelWhere((d) => d.reminderId === reminderId && !!d.snoozed);
    await dismissPresented(reminderId);
  });
}

/** Adia: tira a notificação atual e agenda um novo alarme (só um adiamento por lembrete). */
export function snoozeReminder(reminder: Reminder, minutes = SNOOZE_MINUTES) {
  return serial(async () => {
    await cancelWhere((d) => d.reminderId === reminder.id && !!d.snoozed);
    await dismissPresented(reminder.id);
    await ensureChannel(reminder.sound);
    const delivery = await deliveryOption();
    await Notifications.scheduleNotificationAsync({
      content: alarmContent(reminder, { snoozed: true }),
      trigger: {
        type: T.DATE,
        date: new Date(Date.now() + minutes * MINUTE),
        channelId: channelFor(reminder.sound),
        ...delivery,
      },
    });
  });
}

/**
 * Alarme de teste: toca em alguns segundos com o toque escolhido, para a pessoa
 * conferir som e volume sem esperar. Não tem dados de lembrete, então a
 * renovação dos agendamentos não o apaga.
 */
export async function scheduleTestAlarm(sound: ToneId, title: string, seconds = 10) {
  await ensureChannel(sound);
  const delivery = await deliveryOption();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Teste do alarme',
      body: title.trim() || 'É assim que o seu lembrete vai tocar.',
      sound: true,
    },
    trigger: {
      type: T.DATE,
      date: new Date(Date.now() + seconds * 1000),
      channelId: channelFor(sound),
      ...delivery,
    },
  });
}
