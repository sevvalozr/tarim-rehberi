import React, { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { MAX_BACKUP_BYTES, parseBackup, serializeBackup, type BackupData } from '@/utils/backup';
import { downloadJson } from '@/utils/downloadJson';
import { StatusAlert } from './StatusAlert';

interface BackupPanelProps {
  data: BackupData;
  onRestore: (data: BackupData) => void;
}

const BUTTON =
  'inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800';

export const BackupPanel: React.FC<BackupPanelProps> = ({ data, onRestore }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    setNotice(null);
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new Error('Dosya bir yedek için çok büyük.');
      const restored = parseBackup(await file.text());
      const question = `Yedekte ${restored.book.items.length} tarla var. Bu tarayıcıdaki ${data.book.items.length} tarla ve girdiğiniz maliyetler silinip yerine yedek yüklensin mi?`;
      if (!window.confirm(question)) return;
      onRestore(restored);
      setNotice({ ok: true, text: `${restored.book.items.length} tarla geri yüklendi.` });
    } catch (error) {
      setNotice({ ok: false, text: error instanceof Error ? error.message : 'Dosya okunamadı.' });
    } finally {
      // Aynı dosya yeniden seçilebilsin
      input.value = '';
    }
  };

  return (
    <section
      aria-label="Yedekleme"
      className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900"
    >
      <h2 className="text-base font-bold text-stone-900 dark:text-stone-50">Yedekleme</h2>
      <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
        Verileriniz yalnızca bu tarayıcıda durur. Tüm tarlalarınızı ve girdiğiniz maliyetleri dosya
        olarak saklayın; başka bir telefona veya bilgisayara aynı dosyayla taşıyın.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className={BUTTON}
          onClick={() =>
            downloadJson(
              serializeBackup(data),
              `tarim-rehberi-yedek-${new Date().toISOString().slice(0, 10)}.json`
            )
          }
        >
          <Download className="h-4 w-4" />
          Yedeği İndir
        </button>
        <button type="button" className={BUTTON} onClick={() => inputRef.current?.click()}>
          <Upload className="h-4 w-4" />
          Yedekten Geri Yükle
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="application/json,.json"
          aria-label="Yedek dosyası"
          className="hidden"
          onChange={handleFile}
        />
      </div>
      {notice && (
        <StatusAlert
          className="mt-3"
          variant={notice.ok ? 'success' : 'error'}
          title={notice.ok ? 'Yedek yüklendi' : 'Yedek yüklenemedi'}
          message={notice.text}
        />
      )}
    </section>
  );
};
