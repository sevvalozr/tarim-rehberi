import { z } from 'zod';
import { sanitizeText } from './validation';

/** forgot: sıfırlama bağlantısı iste, reset: yeni şifre belirle */
export type AuthMode = 'signIn' | 'signUp' | 'forgot' | 'reset';

export interface AuthFormValues {
  fullName: string;
  email: string;
  password: string;
}

const email = z.string().trim().email('Geçerli bir e-posta adresi giriniz.').max(254);

const newPassword = z
  .string()
  .min(8, 'Şifre en az 8 karakter olmalıdır.')
  .max(72, 'Şifre en fazla 72 karakter olabilir.');

const signInSchema = z.object({
  email,
  password: z.string().min(1, 'Şifre zorunludur.'),
});

const signUpSchema = z.object({
  fullName: z
    .string()
    .transform(sanitizeText)
    .pipe(
      z
        .string()
        .min(2, 'Ad Soyad en az 2 karakter olmalıdır.')
        .max(80, 'Ad Soyad en fazla 80 karakter olabilir.')
    ),
  email,
  password: newPassword,
});

const SCHEMAS = {
  signIn: signInSchema,
  signUp: signUpSchema,
  forgot: z.object({ email }),
  reset: z.object({ password: newPassword }),
};

export function validateAuthForm(mode: AuthMode, values: AuthFormValues) {
  const parsed = SCHEMAS[mode].safeParse(values);
  if (parsed.success) {
    return { data: { ...values, ...parsed.data }, errors: {} as Record<string, string> };
  }
  const errors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    errors[String(issue.path[0])] ??= issue.message;
  }
  return { data: null, errors };
}

/** Supabase hata kodlarını/iletilerini anlaşılır Türkçe mesajlara çevirir. */
export function translateAuthError(error: unknown): string {
  const { code = '', message = '', status } = (error ?? {}) as {
    code?: string;
    message?: string;
    status?: number;
  };
  const text = `${code} ${message}`.toLowerCase();

  if (/invalid_credentials|invalid login/.test(text)) return 'E-posta veya şifre hatalı.';
  if (/not_confirmed|not confirmed/.test(text))
    return 'E-posta adresiniz henüz doğrulanmadı. Gelen kutunuzu kontrol edin.';
  if (/already_exists|user_already|already registered/.test(text))
    return 'Bu e-posta ile zaten bir hesap var. Giriş yapmayı deneyin.';
  if (/same_password|different from the old/.test(text))
    return 'Yeni şifre eskisinden farklı olmalıdır.';
  if (/weak_password|password should/.test(text)) return 'Şifre çok zayıf. Daha güçlü bir şifre seçin.';
  if (/email_address_not_authorized|not authorized/.test(text))
    return 'Bu adrese doğrulama e-postası gönderilemiyor. Supabase e-posta ayarlarını kontrol edin.';
  if (status === 429 || /rate.?limit/.test(text))
    return 'Çok fazla deneme yapıldı. Lütfen birkaç dakika sonra tekrar deneyin.';
  if (/fetch|network/.test(text)) return 'Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.';
  return 'İşlem tamamlanamadı. Lütfen tekrar deneyin.';
}
