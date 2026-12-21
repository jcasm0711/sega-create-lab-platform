import type { ClientView } from '../types';

interface FooterProps {
  onNavigate: (view: ClientView) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-[#D4DCE7] bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
          <div className="max-w-lg space-y-2.5">
            <div className="font-display text-base font-bold tracking-tight text-[#0B192C]">
              SEGA CREATE LAB
            </div>
            <p className="text-xs leading-relaxed text-[#4B5D73]">
              本專案為獨立教育性質之品牌再造概念網站，僅供學習與社群設計研究使用，與 SEGA
              Corporation 無任何隸屬、背書或贊助關係。網站未採用任何 SEGA 官方標誌或受著作權保護之角色；所有視覺素材與本實驗室生成之角色概念均為原創內容。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#4B5D73]">
            <button
              type="button"
              onClick={() => onNavigate('campaign')}
              className="cursor-pointer hover:text-[#0055D4] transition-colors whitespace-nowrap"
            >
              活動總覽
            </button>
            <button
              type="button"
              onClick={() => onNavigate('vote')}
              className="cursor-pointer hover:text-[#0055D4] transition-colors whitespace-nowrap"
            >
              投票實驗室
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="cursor-pointer hover:text-[#0055D4] transition-colors whitespace-nowrap"
            >
              數據儀表板
            </button>
            <button
              type="button"
              onClick={() => onNavigate('ai-studio')}
              className="cursor-pointer hover:text-[#0055D4] transition-colors whitespace-nowrap"
            >
              AI 創意工作室
            </button>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-[#E6ECF4] pt-6 text-xs text-[#4B5D73] sm:flex-row sm:items-center sm:justify-between">
          <span>教育設計原型・僅含原創素材</span>
          <span>已整合 Supabase 資料庫・零預設假票數</span>
        </div>
      </div>
    </footer>
  );
}
