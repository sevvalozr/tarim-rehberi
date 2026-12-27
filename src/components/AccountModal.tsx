import React, { useState } from 'react';
import type { AuthUser } from '@/hooks/useAuth';
import { Modal } from './Modal';
import { StatusAlert } from './StatusAlert';

interface AccountModalProps {
  user: AuthUser;
  onClose: () => void;
  onDelete: () => Promise<void>;
  onShowPrivacy: () => void;
}

const CONFIRM_WORD = 'SİL';

export const AccountModal: React.FC<AccountModalProps> = ({
  user,
  onClose,
  onDelete,
  onShowPrivacy,
}) => {
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const confirmed = confirmation.trim().toLocaleUpperCase('tr-TR') === CONFIRM_WORD;

  const handleDelete = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await onDelete();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  return (
    <Modal title="Hesabım" onClose={onClose}>
      <dl className="space-y-1 text-sm">
        {user.fullName && (
          <div className="flex gap-2">
            <dt className="font-semibold">Ad Soyad:</dt>
            <dd>{user.fullName}</dd>
          </div>
        )}
        <div className="flex gap-2">
          <dt className="font-semibold">E-posta:</dt>
          <dd className="min-w-0 break-all">{user.email}</dd>
        </div>
      </dl>
      <button
        type="button"
        onClick={onShowPrivacy}
        className="mt-2 min-h-[44px] text-sm font-semibold text-agro-700 underline dark:text-agro-400"
      >
        Kişisel verilerin korunması
      </button>

      <section className="mt-3 rounded-xl border border-rose-300 p-4 dark:border-rose-900">
        <h3 className="text-sm font-bold text-rose-700 dark:text-rose-300">Hesabı kalıcı olarak sil</h3>
        <p className="mt-1 text-sm">
          Hesabınız ve kayıtlı tüm tarlalarınız silinir. Bu işlem geri alınamaz.
        </p>
        <label className="mt-3 block text-sm font-medium">
          Onaylamak için {CONFIRM_WORD} yazın
          <input
            type="text"
            autoComplete="off"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            className="mt-1 min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm dark:border-stone-700 dark:bg-stone-950"
          />
        </label>
        {failed && (
          <StatusAlert
            className="mt-3"
            variant="error"
            title="Hesap silinemedi"
            message="Lütfen bağlantınızı kontrol edip tekrar deneyin."
          />
        )}
        <button
          type="button"
          onClick={handleDelete}
          disabled={!confirmed || busy}
          className="mt-3 min-h-[44px] w-full rounded-xl bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
        >
          {busy ? 'Siliniyor...' : 'Hesabımı Sil'}
        </button>
      </section>
    </Modal>
  );
};
