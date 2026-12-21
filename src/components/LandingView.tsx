import { useState } from 'react';
import { ArrowRight, BarChart3, Sparkles, Vote } from 'lucide-react';
import {
  VOTING_CATEGORIES,
  getCategoryLeaderInfo,
  getCategoryTotal,
  getOptionMeta,
} from '../data/categories';
import type { ClientView, PublicLabState, SelectionMap } from '../types';
import { CharacterPreview } from './CharacterPreview';

const HERO_IMG = '/src/assets/images/hero_arcade_lab_1797846001872.jpg';
const DIORAMA_IMG = '/src/assets/images/campaign_concept_grid_1797846002053.jpg';
const ARTIFACTS_IMG = '/src/assets/images/game_capsule_showcase_1797846002646.jpg';

interface LandingViewProps {
  labState: PublicLabState;
  leadingSelections: SelectionMap;
  onNavigate: (view: ClientView) => void;
}

export function LandingView({ labState, leadingSelections, onNavigate }: LandingViewProps) {
  const [heroErr, setHeroErr] = useState(false);
  const [dioramaErr, setDioramaErr] = useState(false);
  const [artifactsErr, setArtifactsErr] = useState(false);

  const typeLeader = getCategoryLeaderInfo(labState.votes, 'type');
  const abilityLeader = getCategoryLeaderInfo(labState.votes, 'abilities');
  const typeTotal = getCategoryTotal(labState.votes, 'type');
  const leadingType = getOptionMeta('type', typeLeader.topOptionId);
  const leadingAbility = getOptionMeta('abilities', abilityLeader.topOptionId);
  const leadingTypePct =
    typeTotal > 0 ? Math.round((typeLeader.topCount / typeTotal) * 100) : 0;
  const hasCommunityVotes = labState.totalVotesCast > 0;

  return (
    <div className="w-full">
      {/* HERO SPLIT */}
      <section className="border-b border-[#D4DCE7] bg-white pixel-grid-bg">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16 lg:px-8">
          <div className="grid items-stretch gap-10 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="flex flex-col justify-between lg:col-span-6">
              <div className="space-y-5">
                <p className="text-xs font-medium text-[#0055D4]">
                  教育性質品牌再造概念・第 01 季
                </p>

                <h1 className="font-display text-[clamp(2.25rem,4.4vw,3.6rem)] font-bold leading-[1.12] tracking-tight text-[#0B192C]">
                  一個社群，
                  <br />
                  一位原創主角。
                </h1>

                <p className="max-w-xl text-base leading-relaxed text-[#4B5D73]">
                  透過八項角色特徵投票，共同即時塑造同一位原創主角；透明檢視社群參與數據，並運用 AI 將得票最高的設計轉化為完整的遊戲企劃。
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('vote')}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#0055D4] px-5 py-3 text-sm font-semibold text-white arcade-shadow transition-transform hover:-translate-y-0.5 hover:bg-[#003E9E] active:translate-y-0 whitespace-nowrap"
                  >
                    <span>開始投票</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('ai-studio')}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#0B192C] bg-white px-5 py-3 text-sm font-semibold text-[#0B192C] arcade-shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-[#F4F6FA] active:translate-y-0 whitespace-nowrap"
                  >
                    <span>前往 AI 創意工作室</span>
                  </button>
                </div>
              </div>

              {/* Independent Educational Disclaimer */}
              <div className="mt-8 border-t border-[#E6ECF4] pt-4 text-xs leading-relaxed text-[#4B5D73]">
                <span className="font-semibold text-[#0B192C]">獨立教育專題聲明：</span>
                本網站與 SEGA Corporation 無任何隸屬、背書或贊助關係。所有角色、美術素材與遊戲概念皆為原創設計。
              </div>
            </div>

            {/* Right Visual */}
            <div className="lg:col-span-6">
              <div className="pixel-corner-frame h-full overflow-hidden rounded-lg border border-[#D4DCE7] bg-[#0B192C] arcade-shadow">
                {!heroErr ? (
                  <img
                    src={HERO_IMG}
                    alt="明亮的復古現代遊戲創作工作室，擺有藍圖手稿與像素 CRT 螢幕"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroErr(true)}
                    className="h-full min-h-[280px] w-full object-cover object-center"
                  />
                ) : (
                  <div className="flex h-full min-h-[280px] items-center justify-center bg-[#0B192C] p-8 text-center text-white">
                    <div>
                      <p className="font-display text-xl font-bold">共創實驗工作坊</p>
                      <p className="mt-1 text-sm text-slate-300">
                        復古街機角色原型設計空間
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Full-width 4-column proof strip directly below hero split */}
          <div className="mt-10 grid grid-cols-2 gap-6 border-t border-[#D4DCE7] pt-8 md:grid-cols-4">
            <div>
              <div className="font-mono-tabular text-2xl font-semibold text-[#0B192C] sm:text-3xl">
                {labState.totalUniqueVoters.toLocaleString()}
              </div>
              <div className="mt-1 text-xs text-[#4B5D73]">
                參與共創人數
              </div>
            </div>
            <div>
              <div className="font-mono-tabular text-2xl font-semibold text-[#0B192C] sm:text-3xl">
                {labState.totalVotesCast.toLocaleString()}
              </div>
              <div className="mt-1 text-xs text-[#4B5D73]">累積特徵總票數</div>
            </div>
            <div>
              <div className="font-mono-tabular text-2xl font-semibold text-[#0B192C] sm:text-3xl">
                {VOTING_CATEGORIES.length}
              </div>
              <div className="mt-1 text-xs text-[#4B5D73]">共創投票分類</div>
            </div>
            <div>
              <div className="font-mono-tabular text-2xl font-semibold text-[#0055D4] sm:text-3xl">
                {typeLeader.hasVotes ? `${leadingTypePct}%` : '—'}
              </div>
              <div className="mt-1 text-xs text-[#4B5D73]">
                {typeLeader.hasVotes
                  ? typeLeader.tiedIds.length > 1
                    ? `平手領先・${typeLeader.tiedIds.length} 種`
                    : `領先得票率・${leadingType?.name}`
                  : '尚無角色類型票數'}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LIVE SHARED CHARACTER SPOTLIGHT */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <CharacterPreview
              selections={leadingSelections}
              title={hasCommunityVotes ? '目前領先組合' : '起始角色展示台'}
              subtitle={
                hasCommunityVotes
                  ? '隨著社群投票即時更新'
                  : '尚無投票紀錄，歡迎投下第一票塑造主角'
              }
            />
          </div>

          <div className="space-y-6 lg:col-span-7">
            <div className="space-y-3">
              <p className="text-xs font-medium text-[#4B5D73]">
                {hasCommunityVotes
                  ? '共同原型・依即時得票統計更新'
                  : '共同原型・等待第一張社群選票'}
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#0B192C] sm:text-4xl">
                每一張選票，都在重塑同一位主角
              </h2>
              <p className="text-base leading-relaxed text-[#4B5D73]">
                我們不各自產生上千個獨立頭像，而是邀請工作坊的每位成員共同打造唯一一位主角。{' '}
                {typeLeader.hasVotes && abilityLeader.hasVotes ? (
                  <>
                    目前真實社群投票最青睞{' '}
                    <strong className="font-semibold text-[#0B192C]">
                      {typeLeader.tiedIds.length > 1
                        ? `${typeLeader.tiedIds.length} 種平手類型`
                        : leadingType?.name}
                    </strong>
                    ，搭配{' '}
                    <strong className="font-semibold text-[#0B192C]">
                      {abilityLeader.tiedIds.length > 1
                        ? `${abilityLeader.tiedIds.length} 項平手能力`
                        : leadingAbility?.name}
                    </strong>
                    。
                  </>
                ) : (
                  <>
                    目前尚無投票紀錄，不顯示任何假資料或示範票數。歡迎投下第一票，決定主角的開場方向。
                  </>
                )}
              </p>
            </div>

            <div className="grid gap-4 border-t border-[#D4DCE7] pt-6 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onNavigate('vote')}
                className="group cursor-pointer rounded-lg border border-[#D4DCE7] bg-white p-5 text-left transition-colors hover:border-[#0055D4]"
              >
                <div className="flex items-center justify-between">
                  <Vote className="h-5 w-5 text-[#0055D4]" />
                  <span className="text-xs font-medium text-[#0055D4] group-hover:underline">
                    前往投票
                  </span>
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-[#0B192C]">
                  塑造全部 8 大特徵
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#4B5D73]">
                  挑選你喜愛的類型、髮型、髮色、眼神、服裝、配件、能力與性格。
                </p>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="group cursor-pointer rounded-lg border border-[#D4DCE7] bg-white p-5 text-left transition-colors hover:border-[#0055D4]"
              >
                <div className="flex items-center justify-between">
                  <BarChart3 className="h-5 w-5 text-[#0B192C]" />
                  <span className="text-xs font-medium text-[#0055D4] group-hover:underline">
                    檢視統計
                  </span>
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-[#0B192C]">
                  追蹤即時得票比例
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#4B5D73]">
                  瀏覽票數差距、戰況最膠著的分類，以及各分類匯總排名。
                </p>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* CAMPAIGN ARCHITECTURE BENTO */}
      <section className="border-t border-[#D4DCE7] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-2xl">
            <p className="text-xs font-medium text-[#0055D4]">專案架構</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B192C]">
              這座品牌再造實驗室如何運作
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4B5D73]">
              本專案作為結合懷舊工藝與現代社群共創的教育研究：延續街機美學的俐落辨識度，並邀請新一代玩家一同走進設計討論室。
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Wide card 1 */}
            <div className="overflow-hidden rounded-lg border border-[#D4DCE7] bg-[#F4F6FA] lg:col-span-7">
              <div className="aspect-[16/9] w-full overflow-hidden border-b border-[#D4DCE7] bg-[#0B192C]">
                {!dioramaErr ? (
                  <img
                    src={DIORAMA_IMG}
                    alt="等角視角像素風格海港城市遊戲微縮場景"
                    referrerPolicy="no-referrer"
                    onError={() => setDioramaErr(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-[#0055D4] text-sm font-medium text-white">
                    原創世界觀概念圖
                  </div>
                )}
              </div>
              <div className="p-6">
                <h3 className="font-display text-lg font-bold text-[#0B192C]">
                  01. 協作式設計簡報
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4B5D73]">
                  參與者將透過八輪結構化投票，參考經典 16-bit 角色設定表的精神，共同討論剪影辨識度、色彩搭配與招牌移動機制。
                </p>
              </div>
            </div>

            {/* Narrow column stacked */}
            <div className="flex flex-col gap-6 lg:col-span-5">
              <div className="flex-1 rounded-lg border border-[#D4DCE7] bg-[#F4F6FA] p-6">
                <h3 className="font-display text-lg font-bold text-[#0B192C]">
                  02. 即時原型預覽
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4B5D73]">
                  模組化角色展示舞台會即時呈現各分類目前領先的選項，也支援一鍵切換「目前領先」與「我的選票」進行比較。
                </p>
              </div>
              <div className="flex-1 rounded-lg border border-[#D4DCE7] bg-[#F4F6FA] p-6">
                <h3 className="font-display text-lg font-bold text-[#0B192C]">
                  03. 透明投票儀表板
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4B5D73]">
                  每項票數、得票率與領先差距都會在連線裝置間即時同步，並支援匯出 CSV 與 JSON 快照，方便課堂討論與分析。
                </p>
              </div>
            </div>

            {/* Full-width bottom editorial feature */}
            <div className="grid items-center gap-6 overflow-hidden rounded-lg border border-[#D4DCE7] bg-[#0B192C] text-white lg:col-span-12 lg:grid-cols-12">
              <div className="p-7 sm:p-9 lg:col-span-7">
                <div className="flex items-center gap-2 text-xs font-medium text-[#FDE047]">
                  <Sparkles className="h-4 w-4" />
                  <span>04. AI 遊戲概念合成</span>
                </div>
                <h3 className="mt-3 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                  將勝出票選結果，化為完整角色設定集與遊戲提案
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  將社群領先的八項特徵直接送交 Gemini，自動生成原創角色名稱、背景故事、角色台詞、核心遊玩循環、三座特色關卡，以及可直接簡報的視覺與音樂方向。
                </p>
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => onNavigate('ai-studio')}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#FDE047] px-5 py-2.5 text-sm font-semibold text-[#0B192C] transition-transform hover:-translate-y-0.5 whitespace-nowrap"
                  >
                    <span>立即生成企劃</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="h-full min-h-[220px] lg:col-span-5">
                {!artifactsErr ? (
                  <img
                    src={ARTIFACTS_IMG}
                    alt="無品牌復古遊戲卡匣與等角像素網格素描本"
                    referrerPolicy="no-referrer"
                    onError={() => setArtifactsErr(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[220px] items-center justify-center bg-[#1E293B] p-6 text-sm text-slate-300">
                    遊戲概念實體展示
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
