import { parseCustomEconomics, type CustomEconomics } from './customEconomics';
import { parseFieldBook, type FieldBook } from './fieldBook';

export const MAX_BACKUP_BYTES = 1_000_000;
const APP_ID = 'tarim-rehberi-yedek';
const VERSION = 1;

export interface BackupData {
  book: FieldBook;
  economics: CustomEconomics;
  isDark: boolean;
}

export function serializeBackup(data: BackupData, now = new Date()): string {
  return JSON.stringify(
    { app: APP_ID, version: VERSION, exportedAt: now.toISOString(), ...data },
    null,
    2
  );
}

/** Yedeği doğrular. Dosya geçersizse kullanıcıya gösterilecek Türkçe hatayı fırlatır. */
export function parseBackup(text: string): BackupData {
  let raw: Record<string, unknown> | null = null;
  try {
    raw = JSON.parse(text) as Record<string, unknown> | null;
  } catch {
    // Aşağıda ortak mesajla reddedilir
  }
  if (raw?.app !== APP_ID) throw new Error('Bu dosya bir TarımRehberi yedeği değil.');
  if (raw.version !== VERSION) throw new Error('Bu yedek uygulamanın farklı bir sürümüne ait.');

  const book = parseFieldBook(raw.book);
  if (!book) throw new Error('Yedekte geçerli bir tarla bulunamadı.');
  return { book, economics: parseCustomEconomics(raw.economics), isDark: raw.isDark === true };
}
