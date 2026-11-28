import * as SQLite from 'expo-sqlite';
import { Reminder } from '../types';
import { normalizeTone } from './tones';

let dbPromise: Promise<SQLite.SQLiteDatabase> | undefined;
const db = () => (dbPromise ??= SQLite.openDatabaseAsync('health-reminders.db'));

const COLUMNS = `id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL, time TEXT NOT NULL, days TEXT NOT NULL,
  sound TEXT NOT NULL, enabled INTEGER NOT NULL, intervalHours INTEGER`;

export async function initRepository() {
  const database = await db();
  await database.execAsync(`CREATE TABLE IF NOT EXISTS reminders (${COLUMNS});`);

  // Versões de teste tinham colunas do aviso à família (notifyFamily, familyPhone...).
  // Recria a tabela só com o que o app usa hoje, preservando os lembretes.
  const columns = await database.getAllAsync<{ name: string }>('PRAGMA table_info(reminders)');
  if (columns.some((c) => c.name === 'notifyFamily')) {
    await database.withTransactionAsync(async () => {
      await database.execAsync(`
        CREATE TABLE reminders_new (${COLUMNS});
        INSERT INTO reminders_new (id, title, time, days, sound, enabled, intervalHours)
          SELECT id, title, time, days, sound, enabled, intervalHours FROM reminders;
        DROP TABLE reminders;
        ALTER TABLE reminders_new RENAME TO reminders;
      `);
    });
  }
}

type Row = {
  id: string;
  title: string;
  time: string;
  days: string;
  sound: string;
  enabled: number;
  intervalHours: number | null;
};

export async function listReminders(): Promise<Reminder[]> {
  const database = await db();
  const rows = await database.getAllAsync<Row>('SELECT * FROM reminders ORDER BY time ASC');
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    time: row.time,
    days: JSON.parse(row.days),
    sound: normalizeTone(row.sound),
    enabled: Boolean(row.enabled),
    intervalHours: row.intervalHours ?? undefined,
  }));
}

export async function saveReminder(item: Reminder) {
  const database = await db();
  await database.runAsync(
    `INSERT OR REPLACE INTO reminders (id, title, time, days, sound, enabled, intervalHours)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    item.id,
    item.title,
    item.time,
    JSON.stringify(item.days),
    item.sound,
    Number(item.enabled),
    item.intervalHours ?? null,
  );
}

export async function deleteReminder(id: string) {
  await (await db()).runAsync('DELETE FROM reminders WHERE id = ?', id);
}
