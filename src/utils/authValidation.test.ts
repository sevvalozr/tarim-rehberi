import { describe, expect, it } from 'vitest';
import { isValidSupabaseConfig } from '@/services/supabaseClient';
import { translateAuthError, validateAuthForm } from './authValidation';

describe('auth doğrulama', () => {
  it('kayıtta kısa şifre, geçersiz e-posta ve boş adı reddeder', () => {
    const { data, errors } = validateAuthForm('signUp', {
      fullName: ' ',
      email: 'yanlis',
      password: '123',
    });
    expect(data).toBeNull();
    expect(Object.keys(errors).sort()).toEqual(['email', 'fullName', 'password']);
  });

  it('girişte ad istemez', () => {
    const result = validateAuthForm('signIn', {
      fullName: '',
      email: ' deneme@example.test ',
      password: 'x',
    });
    expect(result.data?.email).toBe('deneme@example.test');
  });

  it('hataları Türkçeye çevirir', () => {
    expect(translateAuthError({ code: 'invalid_credentials' })).toBe('E-posta veya şifre hatalı.');
    expect(translateAuthError({ status: 429 })).toContain('Çok fazla deneme');
  });

  it('yer tutucu yapılandırmayı geçersiz sayar', () => {
    expect(isValidSupabaseConfig('BURAYA_PROJECT_URL_YAPISTIR', 'BURAYA_ANON_KEY_YAPISTIR')).toBe(false);
    expect(isValidSupabaseConfig('https://abc.supabase.co', 'anahtar')).toBe(true);
  });
});
