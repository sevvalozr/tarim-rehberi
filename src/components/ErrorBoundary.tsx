import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

/** Beklenmedik hatada boş sayfa yerine anlaşılır bir ekran gösterir. */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div
        role="alert"
        className="mx-auto my-10 max-w-md rounded-2xl border border-stone-200 bg-white p-6 text-center text-stone-900 shadow-sm dark:border-stone-800 dark:bg-stone-900 dark:text-stone-100"
      >
        <h2 className="text-lg font-bold">Bir sorun oluştu</h2>
        <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
          Bu bölüm açılamadı. İnternet bağlantınızı kontrol edip sayfayı yenileyin. Kayıtlı
          tarlalarınız silinmedi.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 min-h-[44px] rounded-xl bg-agro-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-agro-800"
        >
          Sayfayı Yenile
        </button>
      </div>
    );
  }
}
