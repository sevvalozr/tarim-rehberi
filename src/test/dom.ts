import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';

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
