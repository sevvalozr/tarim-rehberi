import React, { useEffect, useRef, useState } from 'react';
import { Sprout } from 'lucide-react';
import { getSupabase, isSupabaseConfigured } from '@/services/supabaseClient';
import {
  translateAuthError,
  validateAuthForm,
  type AuthFormValues,
  type AuthMode,
} from '@/utils/authValidation';
import { FilterPill } from './FilterPill';
import { StatusAlert } from './StatusAlert';

interface AuthModalProps {
  /** Misafir devam etme veya pencereyi kapatma */
  onClose: () => void;
  onShowPrivacy: () => void;
  /** Şifre sıfırlama bağlantısından gelindiyse yeni şifre formu açılır. */
  recovery?: boolean;
}

const TITLES: Record<AuthMode, string> = {
  signIn: 'Giriş Yap',
  signUp: 'Kayıt Ol',
  forgot: 'Şifremi Unuttum',
  reset: 'Yeni Şifre Belirle',
};

const SUBMIT_LABELS: Record<AuthMode, string> = {
  signIn: 'Giriş Yap',
  signUp: 'Kayıt Ol',
  forgot: 'Sıfırlama Bağlantısı Gönder',
  reset: 'Şifreyi Kaydet',
};

const MODE_FIELDS: Record<AuthMode, Array<keyof AuthFormValues>> = {
  signIn: ['email', 'password'],
  signUp: ['fullName', 'email', 'password'],
  forgot: ['email'],
  reset: ['password'],
};

const LINK = 'min-h-[44px] text-sm font-semibold text-agro-700 underline dark:text-agro-400';

const FIELDS: Array<{
  name: keyof AuthFormValues;
  label: string;
  type: string;
  autoComplete: (mode: AuthMode) => string;
}> = [
  { name: 'fullName', label: 'Ad Soyad', type: 'text', autoComplete: () => 'name' },
  { name: 'email', label: 'E-posta', type: 'email', autoComplete: () => 'email' },
  {
    name: 'password',
    label: 'Şifre',
    type: 'password',
    autoComplete: (mode) => (mode === 'signIn' ? 'current-password' : 'new-password'),
  },
];

export const AuthModal: React.FC<AuthModalProps> = ({ onClose, onShowPrivacy, recovery = false }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<AuthMode>(recovery ? 'reset' : 'signIn');
  const [values, setValues] = useState<AuthFormValues>({ fullName: '', email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ variant: 'success' | 'error'; title: string; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const changeMode = (next: AuthMode) => {
    setMode(next);
    setErrors({});
    setNotice(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const result = validateAuthForm(mode, values);
    setErrors(result.errors);
    setNotice(null);
    if (!result.data) return;

    setBusy(true);
    try {
      const { auth } = await getSupabase();
      const { email, password, fullName } = result.data;
      if (mode === 'signUp') {
        const { data, error } = await auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName }, emailRedirectTo: window.location.origin + import.meta.env.BASE_URL },
        });
        if (error) throw error;
        if (!data.session) {
          setNotice({
            variant: 'success',
            title: 'E-postanızı kontrol edin',
            text: 'Doğrulama bağlantısı için e-postanızı kontrol edin. Bu adresle zaten hesabınız varsa giriş yapın.',
          });
        }
      } else if (mode === 'forgot') {
        const { error } = await auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + import.meta.env.BASE_URL,
        });
        if (error) throw error;
        setNotice({
          variant: 'success',
          title: 'E-postanızı kontrol edin',
          text: 'Bu adresle bir hesap varsa şifre sıfırlama bağlantısı gönderildi.',
        });
      } else if (mode === 'reset') {
        const { error } = await auth.updateUser({ password });
        if (error) throw error;
        onClose();
      } else {
        const { error } = await auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (error) {
      setNotice({ variant: 'error', title: 'İşlem başarısız', text: translateAuthError(error) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      aria-labelledby="auth-title"
      className="max-h-[92vh] w-[min(26rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-stone-200 bg-white p-5 text-stone-900 shadow-xl backdrop:bg-stone-950/60 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-100 sm:p-6"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-agro-700 text-white">
          <Sprout className="h-6 w-6" />
        </div>
        <div>
          <h2 id="auth-title" className="text-lg font-bold">
            {TITLES[mode]}
          </h2>
          <p className="text-xs text-stone-600 dark:text-stone-400">
            Tarla profiliniz hesabınızda saklansın.
          </p>
        </div>
      </div>

      {!recovery && <div className="mt-4 flex gap-2">
        <FilterPill label="Giriş Yap" active={mode === 'signIn'} onClick={() => changeMode('signIn')} />
        <FilterPill label="Kayıt Ol" active={mode === 'signUp'} onClick={() => changeMode('signUp')} />
      </div>}

      {!isSupabaseConfigured && (
        <StatusAlert
          className="mt-4"
          variant="info"
          title="Hesap sistemi henüz bağlı değil"
          message="Supabase bilgileri .env dosyasına eklenince giriş açılır. Şimdilik misafir olarak devam edebilirsiniz."
        />
      )}
      {notice && (
        <StatusAlert
          className="mt-4"
          variant={notice.variant}
          title={notice.title}
          message={notice.text}
        />
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3">
        {FIELDS.filter((f) => MODE_FIELDS[mode].includes(f.name)).map((field) => (
          <div key={field.name}>
            <label htmlFor={`auth-${field.name}`} className="text-sm font-medium">
              {field.label}
            </label>
            <input
              id={`auth-${field.name}`}
              type={field.type}
              autoComplete={field.autoComplete(mode)}
              value={values[field.name]}
              onChange={(e) => setValues((prev) => ({ ...prev, [field.name]: e.target.value }))}
              aria-invalid={Boolean(errors[field.name])}
              className={`mt-1 min-h-[44px] w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm dark:bg-stone-950 ${
                errors[field.name] ? 'border-rose-500' : 'border-stone-300 dark:border-stone-700'
              }`}
            />
            {errors[field.name] && <p className="mt-1 text-xs text-rose-600">{errors[field.name]}</p>}
          </div>
        ))}

        {mode === 'signUp' && (
          <p className="text-xs text-stone-600 dark:text-stone-400">
            Kayıt olmadan önce{' '}
            <button type="button" onClick={onShowPrivacy} className={LINK}>
              kişisel verilerin korunması metnini
            </button>{' '}
            okuyabilirsiniz.
          </p>
        )}

        <button
          type="submit"
          disabled={busy || !isSupabaseConfigured}
          className="min-h-[44px] w-full rounded-xl bg-agro-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-agro-800 disabled:opacity-50"
        >
          {busy ? 'Lütfen bekleyin...' : SUBMIT_LABELS[mode]}
        </button>
      </form>

      {mode === 'signIn' && (
        <button type="button" onClick={() => changeMode('forgot')} className={`${LINK} mt-1`}>
          Şifremi unuttum
        </button>
      )}

      <button
        type="button"
        onClick={onClose}
        className="mt-3 min-h-[44px] w-full rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
      >
        {recovery ? 'Vazgeç' : 'Misafir / Demo Olarak Devam Et'}
      </button>
    </dialog>
  );
};
