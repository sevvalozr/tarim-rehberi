import { cleanup, configure } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

// Sekmeler ilk açılışta yüklenir; yavaş bilgisayarda varsayılan 1 ve 5 saniye yetmeyebilir.
configure({ asyncUtilTimeout: 10_000 });
vi.setConfig({ testTimeout: 30_000 });

// jsdom <dialog> için showModal desteklemez.
HTMLDialogElement.prototype.showModal = function showModal() {
  this.open = true;
};

// Yeni Node sürümlerinin yerleşik localStorage'ı jsdom'unkini gölgeler; bellek içi depo kullanılır.
const store = new Map<string, string>();
Object.defineProperty(window, 'localStorage', {
  configurable: true,
  value: {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, String(value)),
    removeItem: (key: string) => void store.delete(key),
    clear: () => store.clear(),
  },
});

beforeEach(() => store.clear());
afterEach(cleanup);

// jsdom Blob.text desteklemez.
Blob.prototype.text ??= function text(this: Blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(this);
  });
};
