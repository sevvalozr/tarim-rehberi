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
    <div className="min-h-screen overflow-x-clip bg-soil-50 text-stone-900 dark:bg-stone-950 dark:text-stone-100">
      <div className="flex min-h-screen">
        {/* Masaüstü Sol Menü */}
        <aside className="hidden w-72 shrink-0 flex-col bg-agro-950 p-5 md:sticky md:top-0 md:flex md:h-screen md:overflow-y-auto">
          <div className="flex items-center gap-3 px-2 py-1">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-wheat-400 text-agro-950">
              <Sprout className="h-6 w-6" />
            </div>
            <div>
              <span className="block text-lg font-bold text-white">
                TarımRehberi
              </span>
              <span className="block text-sm text-agro-200">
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
                      ? 'bg-wheat-400 text-agro-950'
                      : 'text-agro-100 hover:bg-agro-900 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge && (
                    <span className="rounded-full bg-agro-800 px-2 py-0.5 text-xs font-semibold text-white">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

        </aside>

        {/* Ana İçerik Alanı */}
        <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-0">
          <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 bg-white/90 px-4 py-3 backdrop-blur dark:border-stone-800 dark:bg-stone-900/90 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-agro-950 text-wheat-400 md:hidden">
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
                  ? 'bg-agro-950 text-wheat-400 dark:bg-wheat-400 dark:text-agro-950'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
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
