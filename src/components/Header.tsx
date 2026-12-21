import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { ClientView } from '../types';

interface HeaderProps {
  activeView: ClientView;
  onNavigate: (view: ClientView) => void;
}

const NAV_ITEMS: { id: ClientView; label: string }[] = [
  { id: 'campaign', label: '活動總覽' },
  { id: 'vote', label: '投票實驗室' },
  { id: 'dashboard', label: '數據儀表板' },
  { id: 'ai-studio', label: 'AI 創意工作室' },
];

export function Header({ activeView, onNavigate }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelect = (view: ClientView) => {
    onNavigate(view);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#D4DCE7] bg-[#F4F6FA]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('campaign')}
          className="font-display cursor-pointer text-lg font-bold tracking-tight text-[#0B192C] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0055D4]"
        >
          SEGA CREATE LAB
        </button>

        {/* Zone 2: 4 clean single-line text links */}
        <nav
          aria-label="主導覽列"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4B5D73]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative cursor-pointer py-1 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0055D4] ${
                  isActive
                    ? 'text-[#0055D4] font-semibold'
                    : 'hover:text-[#0B192C]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#0055D4]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('vote')}
            className="hidden sm:inline-flex cursor-pointer items-center justify-center rounded-md bg-[#0055D4] px-4 py-2 text-xs font-semibold text-white arcade-shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-[#003E9E] active:translate-y-0 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B192C]"
          >
            立即投票
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? '關閉導覽選單' : '開啟導覽選單'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md border border-[#D4DCE7] bg-white text-[#0B192C] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[#D4DCE7] bg-white px-4 py-4 md:hidden">
          <nav aria-label="行動裝置導覽列" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`flex min-h-[44px] cursor-pointer items-center justify-between rounded-md px-3 text-left text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#EAF1FD] text-[#0055D4] font-semibold'
                      : 'text-[#0B192C] hover:bg-[#F4F6FA]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && <span className="text-xs font-mono-tabular">目前頁面</span>}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleSelect('vote')}
              className="mt-3 flex min-h-[44px] cursor-pointer items-center justify-center rounded-md bg-[#0055D4] px-4 text-sm font-semibold text-white arcade-shadow-sm"
            >
              立即投票
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
