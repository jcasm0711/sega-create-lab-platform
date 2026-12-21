import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Crown,
  Eye,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  VOTING_CATEGORIES,
  getCategoryLeaderInfo,
  getCategoryTotal,
  getOptionMeta,
} from '../data/categories';
import type {
  CategoryId,
  ClientView,
  PublicLabState,
  SelectionMap,
} from '../types';
import { CharacterPreview } from './CharacterPreview';
import { OptionThumbnail } from './OptionThumbnail';

interface VotingLabViewProps {
  labState: PublicLabState;
  dbConnected: boolean;
  leadingSelections: SelectionMap;
  myVotes: Partial<SelectionMap>;
  soundEnabled: boolean;
  onToggleSound: () => void;
  isSubmitting: boolean;
  feedbackMessage: string | null;
  onVoteCategory: (categoryId: CategoryId, optionId: string) => Promise<void>;
  onNavigate: (view: ClientView) => void;
}

export function VotingLabView({
  labState,
  dbConnected,
  leadingSelections,
  myVotes,
  soundEnabled,
  onToggleSound,
  isSubmitting,
  feedbackMessage,
  onVoteCategory,
  onNavigate,
}: VotingLabViewProps) {
  const [activeCategory, setActiveCategory] = useState<CategoryId>('type');
  const [previewMode, setPreviewMode] = useState<'community' | 'mine'>('mine');
  // Local draft selections let users preview options on the main stage immediately before voting
  const [draftSelections, setDraftSelections] = useState<Partial<SelectionMap>>(() => ({
    ...myVotes,
  }));

  // Keep draft selections hydrated when server/local saved votes arrive for untouched categories
  useEffect(() => {
    setDraftSelections((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const cat of VOTING_CATEGORIES) {
        if (!next[cat.id] && myVotes[cat.id]) {
          next[cat.id] = myVotes[cat.id];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [myVotes]);

  const votedCount = VOTING_CATEGORIES.filter((c) => Boolean(myVotes[c.id])).length;
  const activeCatIndex = VOTING_CATEGORIES.findIndex((c) => c.id === activeCategory);
  const currentCat = VOTING_CATEGORIES[activeCatIndex] ?? VOTING_CATEGORIES[0];
  const catTotal = getCategoryTotal(labState.votes, currentCat.id);
  const leaderInfo = getCategoryLeaderInfo(labState.votes, currentCat.id);
  const leadingId = leaderInfo.topOptionId;

  // Merged live selections for the main CharacterPreview stage
  const draftPreviewSelections: SelectionMap = {
    ...leadingSelections,
    ...myVotes,
    ...draftSelections,
  };

  const previewSelections: SelectionMap =
    previewMode === 'mine' ? draftPreviewSelections : leadingSelections;

  const currentSelectedOptionId =
    draftSelections[currentCat.id] ?? myVotes[currentCat.id] ?? leadingId;
  const currentVotedOptionId = myVotes[currentCat.id];
  const hasUnsubmittedSelection =
    Boolean(draftSelections[currentCat.id]) &&
    draftSelections[currentCat.id] !== currentVotedOptionId;

  const handleSelectPreview = (categoryId: CategoryId, optionId: string) => {
    setDraftSelections((prev) => ({
      ...prev,
      [categoryId]: optionId,
    }));
    // Immediately switch stage to live draft preview so the user sees the trait update at once
    setPreviewMode('mine');
  };

  const handleCastVote = async (categoryId: CategoryId, optionId: string) => {
    setDraftSelections((prev) => ({
      ...prev,
      [categoryId]: optionId,
    }));
    setPreviewMode('mine');
    await onVoteCategory(categoryId, optionId);
  };

  const handleResetDraftToCommunity = () => {
    setDraftSelections({ ...myVotes });
    setPreviewMode('community');
  };

  const goNextCategory = () => {
    const nextIdx = (activeCatIndex + 1) % VOTING_CATEGORIES.length;
    setActiveCategory(VOTING_CATEGORIES[nextIdx].id);
  };

  const goPrevCategory = () => {
    const prevIdx =
      (activeCatIndex - 1 + VOTING_CATEGORIES.length) % VOTING_CATEGORIES.length;
    setActiveCategory(VOTING_CATEGORIES[prevIdx].id);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Header Row */}
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[#D4DCE7] pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-[#0055D4]">
            社群共創投票・已完成 {votedCount}/8 個分類
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#0B192C]">
            投票實驗室
          </h1>
          <p className="mt-1 text-sm text-[#4B5D73]">
            點擊任一選項卡片即可在角色舞台上即時預覽，確認後按下「投票」即可儲存至共用資料庫（每個分類限投 1 票，可隨時更換）。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? '靜音街機音效' : '開啟街機音效'}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[#D4DCE7] bg-white px-3 text-xs font-medium text-[#0B192C] hover:bg-[#F4F6FA] whitespace-nowrap"
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-[#0055D4]" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-[#4B5D73]" />
            )}
            <span>{soundEnabled ? '音效開啟' : '音效關閉'}</span>
          </button>
        </div>
      </div>

      {/* Category Progress Tabs (horizontal scroll on mobile) */}
      <div
        role="tablist"
        aria-label="投票分類"
        className="mb-8 flex gap-2 overflow-x-auto pb-2"
      >
        {VOTING_CATEGORIES.map((cat) => {
          const isActive = cat.id === activeCategory;
          const userVoted = Boolean(myVotes[cat.id]);
          const hasDraft =
            Boolean(draftSelections[cat.id]) && draftSelections[cat.id] !== myVotes[cat.id];
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveCategory(cat.id)}
              className={`flex min-h-[42px] cursor-pointer items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'border-[#0B192C] bg-[#0B192C] text-white arcade-shadow-sm'
                  : userVoted
                  ? 'border-[#0F7653]/40 bg-[#ECFDF5] text-[#0F7653] hover:border-[#0F7653]'
                  : 'border-[#D4DCE7] bg-white text-[#4B5D73] hover:border-[#0055D4] hover:text-[#0B192C]'
              }`}
            >
              <span className="font-mono-tabular text-[11px] opacity-80">{cat.stepNumber}</span>
              <span>{cat.shortLabel}</span>
              {userVoted && !isActive && <Check className="h-3.5 w-3.5" aria-label="已投票" />}
              {!userVoted && hasDraft && !isActive && (
                <Eye className="h-3.5 w-3.5 text-[#0055D4]" aria-label="預覽草稿中" />
              )}
            </button>
          );
        })}
      </div>

      {/* Main Split: Sticky Preview Left + Visual Option Cards Right */}
      <div className="grid items-start gap-8 lg:grid-cols-12">
        {/* Live Preview Column */}
        <div className="lg:sticky lg:top-24 lg:col-span-5">
          <CharacterPreview
            selections={previewSelections}
            title={
              previewMode === 'community'
                ? '社群目前領先角色'
                : hasUnsubmittedSelection
                ? '即時草稿預覽'
                : '你的選票預覽'
            }
            subtitle={
              previewMode === 'community'
                ? `共 ${labState.totalUniqueVoters.toLocaleString()} 位參與者投票`
                : hasUnsubmittedSelection
                ? `預覽「${getOptionMeta(currentCat.id, currentSelectedOptionId)?.name}」（尚未送出）`
                : votedCount === 8
                ? '已完成全部 8 大分類投票'
                : `已投 ${votedCount} 項・未投分類顯示目前領先選項`
            }
            highlightCategory={currentCat.id}
            modeToggle={{
              mode: previewMode,
              onChange: (next) => {
                if (next === 'community') {
                  handleResetDraftToCommunity();
                } else {
                  setPreviewMode('mine');
                }
              },
              mineLabel: hasUnsubmittedSelection ? '草稿' : '我的選票',
            }}
          />

          {/* Compact Progress & CTA Card beneath preview */}
          <div className="mt-4 flex flex-col gap-3 rounded-lg border border-[#D4DCE7] bg-white p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#4B5D73]">你的投票進度</span>
              <span className="font-mono-tabular font-semibold text-[#0B192C]">
                {votedCount} / 8
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-sm bg-[#E6ECF4]">
              <div
                className="h-full bg-[#0055D4] transition-all duration-300"
                style={{ width: `${(votedCount / 8) * 100}%` }}
              />
            </div>

            {feedbackMessage && (
              <p role="status" className="text-xs font-medium text-[#0F7653]">
                {feedbackMessage}
              </p>
            )}

            <button
              type="button"
              onClick={() => onNavigate('ai-studio')}
              className="mt-1 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#0B192C] bg-[#FDE047] px-4 py-2.5 text-xs font-semibold text-[#0B192C] arcade-shadow-sm transition-transform hover:-translate-y-0.5 whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>生成 AI 角色企劃</span>
            </button>
          </div>
        </div>

        {/* Visual Option Cards Column */}
        <div className="lg:col-span-7">
          <div className="rounded-lg border border-[#D4DCE7] bg-white p-4 sm:p-6">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-[#E6ECF4] pb-4">
              <div>
                <div className="font-mono-tabular text-xs font-medium text-[#0055D4]">
                  分類 {currentCat.stepNumber} / 08
                </div>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#0B192C]">
                  {currentCat.label}
                </h2>
                <p className="mt-1 text-sm text-[#4B5D73]">{currentCat.description}</p>
              </div>
              <div className="text-right">
                <div className="font-mono-tabular text-lg font-semibold text-[#0B192C]">
                  {catTotal.toLocaleString()}
                </div>
                <div className="text-xs text-[#4B5D73]">本分類累積票數</div>
              </div>
            </div>

            {/* Quick Commit Bar when user is previewing an unsubmitted selection */}
            {hasUnsubmittedSelection && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#0055D4]/30 bg-[#F0F6FF] px-4 py-3">
                <div className="min-w-0 text-xs text-[#0B192C]">
                  <span className="font-semibold">目前預覽：</span>
                  {getOptionMeta(currentCat.id, currentSelectedOptionId)?.name}
                  <span className="ml-2 text-[#4B5D73]">尚未送出投票</span>
                </div>
                <button
                  type="button"
                  disabled={isSubmitting || !dbConnected}
                  onClick={() =>
                    void handleCastVote(currentCat.id, currentSelectedOptionId)
                  }
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md bg-[#0055D4] px-4 py-2 text-xs font-semibold text-white arcade-shadow-sm transition-colors hover:bg-[#003E9E] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>
                    {currentVotedOptionId ? '改投這個選項' : '確認送出選票'}
                  </span>
                </button>
              </div>
            )}

            {/* Option Cards with Thumbnails & Option Name directly below each image */}
            <div className="grid grid-cols-1 gap-3 min-[430px]:grid-cols-2 sm:gap-4">
              {currentCat.options.map((opt) => {
                const count = labState.votes[currentCat.id]?.[opt.id] ?? 0;
                const pct = catTotal > 0 ? Math.round((count / catTotal) * 100) : 0;
                const isVoted = myVotes[currentCat.id] === opt.id;
                const isSelected = currentSelectedOptionId === opt.id;
                const isLeading = leaderInfo.hasVotes && leaderInfo.tiedIds.includes(opt.id);
                const isTiedLead = isLeading && leaderInfo.tiedIds.length > 1;
                const isDraftOnly = isSelected && !isVoted;

                return (
                  <div
                    key={opt.id}
                    className={`group flex h-full flex-col rounded-md border p-3 transition-all ${
                      isSelected
                        ? 'border-[#0055D4] bg-[#F0F6FF] arcade-shadow-cobalt'
                        : 'border-[#D4DCE7] bg-white hover:border-[#0B192C]'
                    }`}
                  >
                    {/* Clickable preview area: Thumbnail + Option Name below image */}
                    <button
                      type="button"
                      onClick={() => handleSelectPreview(currentCat.id, opt.id)}
                      aria-pressed={isSelected}
                      className="flex flex-1 cursor-pointer flex-col text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0055D4]"
                    >
                      <OptionThumbnail
                        categoryId={currentCat.id}
                        optionId={opt.id}
                        activeHairColorId={draftPreviewSelections.hairColor}
                        isSelected={isSelected}
                      />

                      {/* Option Name strictly below thumbnail image */}
                      <div className="mt-3 flex items-start justify-between gap-2">
                        <h3 className="font-display text-sm font-bold leading-snug text-[#0B192C]">
                          {opt.name}
                        </h3>
                        {isLeading && (
                          <span
                            title={isTiedLead ? '並列領先' : '目前領先'}
                            className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#B45309] shrink-0"
                          >
                            <Crown className="h-3.5 w-3.5" />
                            {isTiedLead ? '平手' : '領先'}
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-xs leading-relaxed text-[#4B5D73]">
                        {opt.shortDesc}
                      </p>

                      {/* Selection status line (unboxed, clean typography) */}
                      <div className="mt-2 flex items-center gap-2 text-[11px] font-medium">
                        {isVoted ? (
                          <span className="inline-flex items-center gap-1 text-[#0F7653]">
                            <Check className="h-3 w-3" />
                            你的選票
                          </span>
                        ) : isDraftOnly ? (
                          <span className="inline-flex items-center gap-1 text-[#0055D4]">
                            <Eye className="h-3 w-3" />
                            預覽中
                          </span>
                        ) : (
                          <span className="text-[#64748B]">點擊預覽</span>
                        )}
                      </div>
                    </button>

                    {/* Vote Totals + Action Button */}
                    <div className="mt-3 border-t border-[#E6ECF4] pt-3">
                      <div className="mb-1.5 flex items-center justify-between text-[11px] font-mono-tabular">
                        <span className="text-[#4B5D73]">{count.toLocaleString()} 票</span>
                        <span className="font-semibold text-[#0B192C]">{pct}%</span>
                      </div>
                      <div className="mb-3 h-1.5 w-full overflow-hidden rounded-[2px] bg-[#E6ECF4]">
                        <div
                          className={`h-full transition-all duration-300 ${
                            isVoted
                              ? 'bg-[#0F7653]'
                              : isSelected
                              ? 'bg-[#0055D4]'
                              : isLeading
                              ? 'bg-[#D99000]'
                              : 'bg-[#64748B]'
                          }`}
                          style={{ width: count > 0 ? `${Math.max(2, pct)}%` : '0%' }}
                        />
                      </div>

                      <button
                        type="button"
                        disabled={isSubmitting || isVoted || !dbConnected}
                        onClick={() => void handleCastVote(currentCat.id, opt.id)}
                        className={`flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B192C] disabled:cursor-not-allowed disabled:opacity-60 ${
                          isVoted
                            ? 'cursor-default border-[#0F7653]/40 bg-[#ECFDF5] text-[#0F7653]'
                            : isSelected
                            ? 'border-[#003E9E] bg-[#0055D4] text-white hover:bg-[#003E9E]'
                            : 'border-[#0B192C] bg-white text-[#0B192C] hover:bg-[#0B192C] hover:text-white'
                        }`}
                      >
                        {isVoted ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>已投票</span>
                          </>
                        ) : currentVotedOptionId ? (
                          <span>改投此項</span>
                        ) : (
                          <span>投票</span>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer Category Stepper */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E6ECF4] pt-5">
              <button
                type="button"
                onClick={goPrevCategory}
                className="min-h-[40px] cursor-pointer rounded-md border border-[#D4DCE7] bg-white px-4 py-2 text-xs font-semibold text-[#0B192C] hover:bg-[#F4F6FA] whitespace-nowrap"
              >
                上一分類
              </button>

              <span className="text-xs text-[#4B5D73]">
                {leaderInfo.hasVotes ? (
                  <>
                    {leaderInfo.tiedIds.length > 1 ? '並列領先：' : '目前領先：'}
                    <strong className="text-[#0B192C]">
                      {leaderInfo.tiedIds.length > 1
                        ? `${leaderInfo.tiedIds.length} 個選項（${leaderInfo.topCount} 票）`
                        : getOptionMeta(currentCat.id, leadingId)?.name}
                    </strong>
                  </>
                ) : (
                  <span>本分類目前尚無票數</span>
                )}
              </span>

              <button
                type="button"
                onClick={goNextCategory}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-md bg-[#0B192C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E3350] whitespace-nowrap"
              >
                <span>下一分類</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
