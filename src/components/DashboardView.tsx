import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  VOTING_CATEGORIES,
  getCategoryTotal,
} from '../data/categories';
import type { CategoryId, ClientView, PublicLabState, SelectionMap } from '../types';

interface DashboardViewProps {
  labState: PublicLabState;
  dbConnected: boolean;
  leadingSelections: SelectionMap;
  onNavigate: (view: ClientView) => void;
}

export function DashboardView({
  labState,
  dbConnected,
  leadingSelections,
  onNavigate,
}: DashboardViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('type');

  const categorySummaries = useMemo(() => {
    return VOTING_CATEGORIES.map((cat) => {
      const total = getCategoryTotal(labState.votes, cat.id);
      const sorted = [...cat.options]
        .map((opt) => ({
          ...opt,
          votes: labState.votes[cat.id]?.[opt.id] ?? 0,
        }))
        .sort((a, b) => b.votes - a.votes);
      const leader = sorted[0];
      const runnerUp = sorted[1];
      const leaderPct = total > 0 ? (leader.votes / total) * 100 : 0;
      const runnerPct = total > 0 ? (runnerUp.votes / total) * 100 : 0;
      const marginVotes = leader.votes - runnerUp.votes;
      const marginPct = leaderPct - runnerPct;

      return {
        category: cat,
        total,
        sorted,
        leader,
        runnerUp,
        leaderPct,
        runnerPct,
        marginVotes,
        marginPct,
      };
    });
  }, [labState.votes]);

  const closestRace = useMemo(() => {
    return [...categorySummaries].sort((a, b) => a.marginPct - b.marginPct)[0];
  }, [categorySummaries]);

  const avgParticipationPerCategory = useMemo(() => {
    const sum = categorySummaries.reduce((acc, s) => acc + s.total, 0);
    return Math.round(sum / VOTING_CATEGORIES.length);
  }, [categorySummaries]);

  const activeSummary =
    categorySummaries.find((s) => s.category.id === selectedCategory) ??
    categorySummaries[0];

  const handleExportCsv = () => {
    const rows = ['分類,選項,票數,得票率 (%)'];
    for (const summary of categorySummaries) {
      for (const opt of summary.sorted) {
        const share =
          summary.total > 0 ? ((opt.votes / summary.total) * 100).toFixed(1) : '0.0';
        rows.push(
          `"${summary.category.label}","${opt.name}",${opt.votes},${share}`
        );
      }
    }
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sega-create-lab-votes.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const payload = {
      project: 'SEGA CREATE LAB（獨立教育概念專題）',
      exportedAt: new Date().toISOString(),
      storageNote: labState.storageNote,
      totalUniqueVoters: labState.totalUniqueVoters,
      totalVotesCast: labState.totalVotesCast,
      leadingSelections,
      categories: categorySummaries.map((s) => ({
        id: s.category.id,
        label: s.category.label,
        totalVotes: s.total,
        options: s.sorted.map((o) => ({
          id: o.id,
          name: o.name,
          votes: o.votes,
          sharePercent: Number(
            (s.total > 0 ? (o.votes / s.total) * 100 : 0).toFixed(1)
          ),
        })),
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sega-create-lab-votes.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Header Row */}
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[#D4DCE7] pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-[#0055D4]">
            {dbConnected ? '共用資料庫已連線' : '資料庫未連線'}・更新於{' '}
            {new Date(labState.lastUpdated).toLocaleTimeString('zh-TW')}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#0B192C]">
            數據儀表板
          </h1>
          <p className="mt-1 text-xs text-[#4B5D73]">
            {labState.storageNote}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[#D4DCE7] bg-white px-3.5 text-xs font-semibold text-[#0B192C] hover:bg-[#F4F6FA] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>匯出 CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[#0B192C] bg-[#0B192C] px-3.5 text-xs font-semibold text-white hover:bg-[#1E3350] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>匯出 JSON</span>
          </button>
        </div>
      </div>

      {/* 4-Column Summary Strip */}
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-lg border border-[#D4DCE7] bg-white p-5">
          <div className="text-xs text-[#4B5D73]">累積總票數</div>
          <div className="mt-1 font-mono-tabular text-2xl font-semibold text-[#0B192C]">
            {labState.totalVotesCast.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-[#4B5D73]">橫跨全部 8 大特徵</div>
        </div>

        <div className="rounded-lg border border-[#D4DCE7] bg-white p-5">
          <div className="text-xs text-[#4B5D73]">不重複參與人數</div>
          <div className="mt-1 font-mono-tabular text-2xl font-semibold text-[#0B192C]">
            {labState.totalUniqueVoters.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-[#4B5D73]">
            平均每分類 {avgParticipationPerCategory.toLocaleString()} 票
          </div>
        </div>

        <div className="rounded-lg border border-[#D4DCE7] bg-white p-5">
          <div className="text-xs text-[#4B5D73]">戰況最膠著分類</div>
          <div className="mt-1 font-display text-lg font-bold text-[#0055D4] truncate">
            {labState.totalVotesCast > 0 ? closestRace.category.shortLabel : '尚無票數'}
          </div>
          <div className="mt-1 font-mono-tabular text-[11px] text-[#4B5D73]">
            {labState.totalVotesCast > 0
              ? `差距 ${closestRace.marginVotes} 票（${closestRace.marginPct.toFixed(1)}%）`
              : '等待第一張選票'}
          </div>
        </div>

        <div className="rounded-lg border border-[#D4DCE7] bg-white p-5">
          <div className="text-xs text-[#4B5D73]">已存檔 AI 企劃</div>
          <div className="mt-1 font-mono-tabular text-2xl font-semibold text-[#0B192C]">
            {labState.concepts.length}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('ai-studio')}
            className="mt-1 cursor-pointer text-[11px] font-medium text-[#0055D4] hover:underline"
          >
            開啟 AI 創意工作室
          </button>
        </div>
      </div>

      {/* Category Distribution Explorer + Activity */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Interactive Category Breakdown Chart */}
        <div className="rounded-lg border border-[#D4DCE7] bg-white p-5 sm:p-6 lg:col-span-8">
          <div className="mb-5 flex flex-col justify-between gap-3 border-b border-[#E6ECF4] pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0B192C]">
                各分類得票分布
              </h2>
              <p className="text-xs text-[#4B5D73]">
                {activeSummary.category.label}・共 {activeSummary.total.toLocaleString()} 票
              </p>
            </div>

            <select
              aria-label="篩選分類圖表"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as CategoryId)}
              className="h-9 cursor-pointer rounded-md border border-[#D4DCE7] bg-[#F4F6FA] px-3 text-xs font-medium text-[#0B192C] focus:border-[#0055D4] focus:outline-none"
            >
              {VOTING_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.stepNumber}. {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-4">
            {activeSummary.sorted.map((opt, idx) => {
              const pct =
                activeSummary.total > 0
                  ? (opt.votes / activeSummary.total) * 100
                  : 0;
              const topVotes = activeSummary.sorted[0]?.votes ?? 0;
              const isLeader = topVotes > 0 && opt.votes === topVotes;
              const tiedCount = activeSummary.sorted.filter((o) => o.votes === topVotes).length;
              return (
                <div key={opt.id}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono-tabular w-5 text-[#4B5D73]">
                        #{idx + 1}
                      </span>
                      {opt.swatchHex && (
                        <span
                          aria-hidden="true"
                          className="inline-block h-3 w-3 shrink-0 rounded-[2px] border border-[#0B192C]/30"
                          style={{ backgroundColor: opt.swatchHex }}
                        />
                      )}
                      <span
                        className={`truncate ${
                          isLeader
                            ? 'font-bold text-[#0B192C]'
                            : 'font-medium text-[#334155]'
                        }`}
                      >
                        {opt.name}
                      </span>
                      {isLeader && (
                        <span className="text-[11px] font-medium text-[#B45309] shrink-0">
                          {tiedCount > 1 ? '並列' : '領先'}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 font-mono-tabular shrink-0">
                      <span className="text-[#4B5D73]">
                        {opt.votes.toLocaleString()}
                      </span>
                      <span className="w-12 text-right font-semibold text-[#0B192C]">
                        {pct.toFixed(1)}%
                      </span>
                    </div>
                  </div>

                  {/* Stepped Retro Progress Bar */}
                  <div className="h-5 w-full overflow-hidden rounded-[2px] border border-[#E6ECF4] bg-[#F4F6FA] p-[2px]">
                    <div
                      className={`h-full transition-all duration-300 ${
                        isLeader
                          ? 'bg-[#0055D4]'
                          : idx === 1
                          ? 'bg-[#D99000]'
                          : 'bg-[#64748B]'
                      }`}
                      style={{ width: opt.votes > 0 ? `${Math.max(2, pct)}%` : '0%' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Zero-PII Category Leaders & Race Margins */}
        <div className="rounded-lg border border-[#D4DCE7] bg-white p-5 sm:p-6 lg:col-span-4">
          <div className="mb-4 border-b border-[#E6ECF4] pb-3">
            <h2 className="font-display text-lg font-bold text-[#0B192C]">
              各分類領先一覽
            </h2>
            <p className="text-xs text-[#4B5D73]">
              僅顯示匯總統計・不公開任何投票者識別碼
            </p>
          </div>

          <ul className="divide-y divide-[#EEF2F7]">
            {categorySummaries.map((row) => {
              const isSelected = row.category.id === selectedCategory;
              const hasVotes = row.total > 0;
              const isTie = hasVotes && row.leader.votes === row.runnerUp.votes;
              return (
                <li key={row.category.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(row.category.id)}
                    className={`flex w-full cursor-pointer items-baseline justify-between gap-2 rounded-sm px-1.5 py-2.5 text-left text-xs transition-colors ${
                      isSelected ? 'bg-[#F0F6FF]' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#0B192C] truncate">
                        <span className="font-mono-tabular mr-1.5 text-[11px] text-[#4B5D73]">
                          {row.category.stepNumber}
                        </span>
                        {row.category.shortLabel}
                      </div>
                      <div className="mt-0.5 text-[#4B5D73] truncate">
                        {hasVotes
                          ? isTie
                            ? `平手：${row.leader.name}`
                            : row.leader.name
                          : '尚無票數'}
                      </div>
                    </div>
                    <div className="text-right font-mono-tabular shrink-0">
                      <div className="font-semibold text-[#0055D4]">
                        {hasVotes ? `${row.leaderPct.toFixed(0)}%` : '0%'}
                      </div>
                      <div className="text-[11px] text-[#4B5D73]">
                        {hasVotes
                          ? isTie
                            ? '平手'
                            : `+${row.marginVotes}`
                          : '—'}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* All 8 Categories Standings Table */}
      <div className="mt-8 overflow-hidden rounded-lg border border-[#D4DCE7] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6ECF4] px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B192C]">
              全部分類排名總覽
            </h2>
            <p className="text-xs text-[#4B5D73]">
              點選任一列即可在上方圖表檢視該分類的完整選項得票分布。
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('vote')}
            className="cursor-pointer text-xs font-semibold text-[#0055D4] hover:underline whitespace-nowrap"
          >
            前往投票實驗室
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E6ECF4] bg-[#F8FAFC] text-[#4B5D73]">
                <th className="px-5 py-3 font-semibold">分類</th>
                <th className="px-4 py-3 font-semibold">領先選項</th>
                <th className="px-4 py-3 font-semibold">次高選項</th>
                <th className="px-4 py-3 text-right font-semibold">領先得票率</th>
                <th className="px-4 py-3 text-right font-semibold">領先差距</th>
                <th className="px-5 py-3 text-right font-semibold">總票數</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7]">
              {categorySummaries.map((row) => {
                const isSelected = row.category.id === selectedCategory;
                const hasVotes = row.total > 0;
                const isTie = hasVotes && row.leader.votes === row.runnerUp.votes;
                const isClose = hasVotes && !isTie && row.marginPct < 5;
                return (
                  <tr
                    key={row.category.id}
                    onClick={() => setSelectedCategory(row.category.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#F0F6FF]' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <td className="px-5 py-3 font-medium text-[#0B192C]">
                      <span className="font-mono-tabular mr-2 text-[#4B5D73]">
                        {row.category.stepNumber}
                      </span>
                      {row.category.label}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#0B192C]">
                      {hasVotes ? (isTie ? `平手（${row.leader.name}）` : row.leader.name) : '尚無票數'}
                    </td>
                    <td className="px-4 py-3 text-[#4B5D73]">
                      {hasVotes ? row.runnerUp.name : '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-tabular font-semibold text-[#0055D4]">
                      {hasVotes ? `${row.leaderPct.toFixed(1)}%` : '0.0%'}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono-tabular ${
                        isClose || isTie ? 'font-semibold text-[#BE123C]' : 'text-[#4B5D73]'
                      }`}
                    >
                      {hasVotes
                        ? isTie
                          ? '平手 (0)'
                          : `+${row.marginVotes}（${isClose ? '膠著' : `${row.marginPct.toFixed(1)}%`}）`
                        : '—'}
                    </td>
                    <td className="px-5 py-3 text-right font-mono-tabular text-[#0B192C]">
                      {row.total.toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
