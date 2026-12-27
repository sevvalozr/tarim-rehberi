import React from 'react';
import { Sprout, Sun, Moon } from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
  shortLabel?: string;
  icon: React.ReactNode;
  badge?: string;
}

interface DashboardLayoutProps {
  navItems: NavItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  headerSubtitle?: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  navItems,
  activeTab,
  onTabChange,
  isDark,
  onToggleTheme,
  headerSubtitle = 'Mikro-İklim & Toprak Uyumlu Karar Destek Sistemi',
  headerActions,
  children,
}) => {
  return (
    <div className="min-h-screen overflow-x-hidden bg-soil-50 text-stone-900 dark:bg-stone-950 dark:text-stone-100">
      <div className="flex min-h-screen">
        {/* Masaüstü Sol Menü */}
        <aside className="hidden w-72 shrink-0 flex-col border-r border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900 md:flex">
          <div className="flex items-center gap-3 px-2 py-1">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-agro-600 text-white shadow-sm">
              <Sprout className="h-6 w-6" />
            </div>
            <div>
              <span className="block text-base font-bold tracking-tight text-stone-900 dark:text-white">
                TarımRehberi
              </span>
              <span className="block text-xs font-medium text-agro-700 dark:text-agro-400">
                Akıllı Ürün Deseni
              </span>
            </div>
          </div>

          <nav aria-label="Ana menü" className="mt-8 flex flex-1 flex-col gap-1.5">
            {navItems.map((item) => {
              const isActive = item.id === activeTab;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-agro-50 text-agro-800 dark:bg-agro-900/40 dark:text-agro-300'
                      : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge && (
                    <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-6 rounded-2xl border border-stone-200 bg-soil-50 p-4 dark:border-stone-800 dark:bg-stone-950/60">
            <p className="text-xs font-semibold uppercase tracking-wide text-agro-700 dark:text-agro-400">
              Faz 7 • Tam Entegre DSS
            </p>
            <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
              İklim riski, münavebe, takvim, finans, kalıcı depolama ve raporlama aktif.
            </p>
          </div>
        </aside>

        {/* Ana İçerik Alanı */}
        <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-0">
          <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 bg-white/90 px-4 py-3 backdrop-blur dark:border-stone-800 dark:bg-stone-900/90 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-agro-600 text-white md:hidden">
                <Sprout className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-base font-bold text-stone-900 dark:text-white sm:text-lg">
                  Akıllı Ürün Deseni ve Ekim Takvimi
                </h1>
                <p className="truncate text-xs text-stone-500 dark:text-stone-400">
                  {headerSubtitle}
                </p>
              </div>
            </div>

            <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-2">
              {headerActions}
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={isDark ? 'Açık temaya geç' : 'Koyu temaya geç'}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 transition-colors hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
              >
                {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </button>
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </main>
        </div>
      </div>

      {/* Mobil Alt Navigasyon (360px-430px tüm sekmelere yatay kaydırmasız erişim) */}
      <nav
        aria-label="Mobil alt menü"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-1 overflow-x-auto border-t border-stone-200 bg-white/95 px-2 py-1 backdrop-blur dark:border-stone-800 dark:bg-stone-900/95 md:hidden"
      >
        {navItems.map((item) => {
          const isActive = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-[48px] min-w-[68px] flex-1 shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-1.5 text-[11px] font-medium transition-colors ${
                isActive
                  ? 'bg-agro-50 text-agro-700 dark:bg-agro-900/40 dark:text-agro-400'
                  : 'text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
              }`}
            >
              {item.icon}
              <span className="truncate">{item.shortLabel ?? item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
