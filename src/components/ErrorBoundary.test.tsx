// @vitest-environment jsdom
import '../test/dom';
import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';

const Broken = (): never => {
  throw new Error('test');
};

it('hata olunca Türkçe ekranı ve yenileme düğmesini gösterir', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  render(
    <ErrorBoundary>
      <Broken />
    </ErrorBoundary>
  );
  expect(screen.getByText('Bir sorun oluştu')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Sayfayı Yenile' })).toBeTruthy();
});
