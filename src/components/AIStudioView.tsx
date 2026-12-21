import { useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { VOTING_CATEGORIES, getOptionMeta } from '../data/categories';
import type { CharacterConcept, PublicLabState, SelectionMap } from '../types';
import { CharacterPreview } from './CharacterPreview';

interface AIStudioViewProps {
  labState: PublicLabState;
  leadingSelections: SelectionMap;
  myVotes: Partial<SelectionMap>;
  onConceptCreated: (concept: CharacterConcept) => void;
}

function conceptToMarkdown(c: CharacterConcept): string {
  const traits = VOTING_CATEGORIES.map((cat) => {
    const opt = getOptionMeta(cat.id, c.selections[cat.id]);
    return `- **${cat.label}**：${opt?.name ?? c.selections[cat.id]}`;
  }).join('\n');

  const dialogue = c.dialogueLines.map((l) => `> 「${l}」`).join('\n');
  const loop = c.coreGameplayLoop.map((step, i) => `${i + 1}. ${step}`).join('\n');
  const stages = c.stages
    .map((st, i) => `### 關卡 ${i + 1}：${st.name}\n- **場景設定**：${st.setting}\n- **機關特色**：${st.mechanicTwist}`)
    .join('\n\n');

  return `# ${c.characterName} — ${c.titleRole}
*${c.tagline}*

> 由 SEGA CREATE LAB 生成（獨立教育概念專題，與 SEGA Corporation 無隸屬關係）。

## 勝出／選用特徵
${traits}

## 角色檔案
**背景故事**：${c.backstory}

**外觀設計**：${c.appearanceSummary}

**性格與語氣**：${c.personalityVoice}

### 代表台詞
${dialogue}

## 招牌能力：${c.signatureAbilityName}
${c.signatureAbilityMechanics}

---

# 遊戲企劃：${c.gameTitle}
**遊戲類型**：${c.genre}

${c.elevatorPitch}

## 核心遊玩循環
${loop}

## 視覺方向
${c.visualDirection}

## 音樂與音效方向
${c.audioDirection}

## 三大特色關卡
${stages}

## 教育品牌再造亮點
${c.educationalHook}

**目標族群與平台**：${c.targetAudience}
`;
}

export function AIStudioView({
  labState,
  leadingSelections,
  myVotes,
  onConceptCreated,
}: AIStudioViewProps) {
  const [sourceMode, setSourceMode] = useState<'community' | 'custom'>('community');
  const [creativeDirection, setCreativeDirection] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeConcept, setActiveConcept] = useState<CharacterConcept | null>(
    labState.concepts[0] ?? null
  );
  const [copied, setCopied] = useState(false);

  const selectedLineup: SelectionMap =
    sourceMode === 'custom'
      ? {
          ...leadingSelections,
          ...myVotes,
        }
      : leadingSelections;

  const displayedConcept = activeConcept ?? labState.concepts[0] ?? null;

  const handleGenerate = async () => {
    setErrorMsg(null);
    setIsGenerating(true);
    try {
      const response = await fetch('/api/gemini/generate-concept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceMode,
          selections: selectedLineup,
          creativeDirection: creativeDirection.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.concept) {
        setErrorMsg(
          data?.error || '目前無法生成角色企劃，請稍後再試。'
        );
        return;
      }
      setActiveConcept(data.concept);
      onConceptCreated(data.concept);
    } catch {
      setErrorMsg('連線 AI 企劃生成器時發生網路錯誤，請重新再試。');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyMarkdown = async () => {
    if (!displayedConcept) return;
    try {
      await navigator.clipboard.writeText(conceptToMarkdown(displayedConcept));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setErrorMsg('瀏覽器封鎖了剪貼簿存取權限，請改用下載檔案。');
    }
  };

  const handleDownloadMarkdown = () => {
    if (!displayedConcept) return;
    const blob = new Blob([conceptToMarkdown(displayedConcept)], {
      type: 'text/markdown;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = displayedConcept.gameTitle
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-')
      .replace(/(^-|-$)/g, '');
    a.href = url;
    a.download = `${safeName || 'concept'}-game-bible.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Header */}
      <div className="mb-8 border-b border-[#D4DCE7] pb-6">
        <p className="text-xs font-medium text-[#0055D4]">
          AI 概念合成・原創角色與遊戲設計文件
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#0B192C]">
          AI 創意工作室
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[#4B5D73]">
          整合社群勝出的八項特徵（或你的個人選票組合），自動生成完整原創主角檔案、代表台詞與復古現代風遊戲提案。
        </p>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-12">
        {/* Left Controls Column */}
        <div className="space-y-6 lg:col-span-5">
          <CharacterPreview
            selections={selectedLineup}
            title={
              sourceMode === 'community'
                ? '輸入組合：社群領先票選'
                : '輸入組合：你的選票配置'
            }
            subtitle="直接送入 AI 遊戲企劃總監生成"
            modeToggle={{
              mode: sourceMode === 'community' ? 'community' : 'mine',
              onChange: (m) => setSourceMode(m === 'community' ? 'community' : 'custom'),
              mineLabel: '我的選票',
            }}
          />

          <div className="rounded-lg border border-[#D4DCE7] bg-white p-5">
            <label
              htmlFor="creative-direction"
              className="block font-display text-sm font-bold text-[#0B192C]"
            >
              選填：補充創作方向
            </label>
            <p className="mt-1 text-xs text-[#4B5D73]">
              可在不改變八項特徵的前提下，指定作品氛圍、世界觀或復古致敬靈感。
            </p>
            <textarea
              id="creative-direction"
              rows={3}
              maxLength={320}
              value={creativeDirection}
              onChange={(e) => setCreativeDirection(e.target.value)}
              placeholder="例如：陽光灑落的海岸群島世界觀，融合 90 年代末輕快街機冒險氛圍，新手好上手也適合競速挑戰。"
              className="mt-3 w-full resize-none rounded-md border border-[#D4DCE7] bg-[#F8FAFC] p-3 text-xs leading-relaxed text-[#0B192C] placeholder:text-[#8A99AD] focus:border-[#0055D4] focus:bg-white focus:outline-none"
            />
            <div className="mt-1 text-right font-mono-tabular text-[11px] text-[#4B5D73]">
              {creativeDirection.length}/320
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-md border border-[#BE123C]/30 bg-[#FFF1F2] p-3 text-xs text-[#9F1239]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="button"
              disabled={isGenerating}
              onClick={() => void handleGenerate()}
              className="mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#0055D4] px-5 py-3 text-sm font-semibold text-white arcade-shadow transition-transform hover:-translate-y-0.5 hover:bg-[#003E9E] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>正在生成角色與企劃...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>生成角色檔案與遊戲企劃</span>
                </>
              )}
            </button>
          </div>

          {/* Community Concept Archive */}
          {labState.concepts.length > 0 && (
            <div className="rounded-lg border border-[#D4DCE7] bg-white p-5">
              <h2 className="font-display text-sm font-bold text-[#0B192C]">
                企劃存檔庫（{labState.concepts.length}）
              </h2>
              <ul className="mt-3 divide-y divide-[#EEF2F7]">
                {labState.concepts.map((item) => {
                  const isCurrent = displayedConcept?.id === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => setActiveConcept(item)}
                        className={`flex w-full cursor-pointer items-center justify-between gap-3 py-2.5 text-left transition-colors ${
                          isCurrent ? 'text-[#0055D4]' : 'text-[#0B192C] hover:text-[#0055D4]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold">
                            {item.characterName}・{item.gameTitle}
                          </div>
                          <div className="text-[11px] text-[#4B5D73]">
                            {item.sourceMode === 'community' ? '社群領先組合' : '個人選票組合'}・{' '}
                            {new Date(item.createdAt).toLocaleDateString('zh-TW')}
                          </div>
                        </div>
                        {isCurrent && (
                          <span className="text-[11px] font-medium shrink-0">檢視中</span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* Right Output Column */}
        <div className="lg:col-span-7">
          {!displayedConcept ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-lg border border-dashed border-[#B7C4D6] bg-white p-10 text-center">
              <Sparkles className="h-8 w-8 text-[#0055D4]" />
              <h2 className="mt-4 font-display text-xl font-bold text-[#0B192C]">
                準備好生成共同主角的企劃書了嗎？
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-[#4B5D73]">
                點擊左側「生成角色檔案與遊戲企劃」，即可將八項特徵整合為原創角色設定集、代表台詞與復古現代風遊戲提案。
              </p>
            </div>
          ) : (
            <article className="overflow-hidden rounded-lg border border-[#D4DCE7] bg-white">
              {/* Banner Header */}
              <div className="border-b border-[#E6ECF4] bg-[#0B192C] p-6 text-white sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-[#FDE047]">
                      {displayedConcept.sourceMode === 'community'
                        ? '社群勝出組合'
                        : '個人選票組合'}{' '}
                      ・ {displayedConcept.genre}
                    </p>
                    <h2 className="font-display text-3xl font-bold tracking-tight">
                      {displayedConcept.characterName}
                    </h2>
                    <p className="text-sm font-medium text-slate-200">
                      {displayedConcept.titleRole}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyMarkdown()}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20 whitespace-nowrap"
                    >
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copied ? '已複製' : '複製 MD'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadMarkdown}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#FDE047] px-3 py-1.5 text-xs font-semibold text-[#0B192C] hover:bg-[#FACC15] whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>下載</span>
                    </button>
                  </div>
                </div>

                <p className="mt-4 max-w-2xl text-sm text-slate-200">
                  「{displayedConcept.tagline}」
                </p>
              </div>

              {/* Character Sheet Content */}
              <div className="divide-y divide-[#E6ECF4] p-6 sm:p-8">
                <section className="pb-6">
                  <h3 className="font-display text-lg font-bold text-[#0B192C]">
                    角色檔案
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#334155]">
                    {displayedConcept.backstory}
                  </p>

                  <div className="mt-5 grid gap-5 sm:grid-cols-2">
                    <div>
                      <h4 className="text-xs font-semibold text-[#0B192C]">視覺設定筆記</h4>
                      <p className="mt-1 text-xs leading-relaxed text-[#4B5D73]">
                        {displayedConcept.appearanceSummary}
                      </p>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-[#0B192C]">
                        性格與說話語氣
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-[#4B5D73]">
                        {displayedConcept.personalityVoice}
                      </p>
                    </div>
                  </div>

                  {displayedConcept.dialogueLines.length > 0 && (
                    <div className="mt-5 border-t border-[#EEF2F7] pt-4">
                      <h4 className="text-xs font-semibold text-[#0B192C]">
                        代表台詞範例
                      </h4>
                      <div className="mt-2 grid gap-2 sm:grid-cols-3">
                        {displayedConcept.dialogueLines.map((line, i) => (
                          <blockquote
                            key={i}
                            className="rounded-md bg-[#F4F6FA] p-3 text-xs leading-relaxed text-[#0B192C]"
                          >
                            「{line}」
                          </blockquote>
                        ))}
                      </div>
                    </div>
                  )}
                </section>

                <section className="py-6">
                  <h3 className="font-display text-lg font-bold text-[#0B192C]">
                    招牌能力・{displayedConcept.signatureAbilityName}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#334155]">
                    {displayedConcept.signatureAbilityMechanics}
                  </p>
                </section>

                <section className="py-6">
                  <p className="text-xs font-medium text-[#0055D4]">遊戲企劃提案</p>
                  <h3 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#0B192C]">
                    {displayedConcept.gameTitle}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#334155]">
                    {displayedConcept.elevatorPitch}
                  </p>

                  <div className="mt-5">
                    <h4 className="text-xs font-semibold text-[#0B192C]">核心遊玩循環</h4>
                    <ol className="mt-2 space-y-2 text-xs leading-relaxed text-[#334155]">
                      {displayedConcept.coreGameplayLoop.map((step, idx) => (
                        <li key={idx} className="flex gap-2.5">
                          <span className="font-mono-tabular font-semibold text-[#0055D4]">
                            0{idx + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="mt-6 grid gap-5 sm:grid-cols-2">
                    <div>
                      <h4 className="text-xs font-semibold text-[#0B192C]">視覺方向</h4>
                      <p className="mt-1 text-xs leading-relaxed text-[#4B5D73]">
                        {displayedConcept.visualDirection}
                      </p>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-[#0B192C]">音樂與音效方向</h4>
                      <p className="mt-1 text-xs leading-relaxed text-[#4B5D73]">
                        {displayedConcept.audioDirection}
                      </p>
                    </div>
                  </div>
                </section>

                <section className="py-6">
                  <h3 className="font-display text-lg font-bold text-[#0B192C]">
                    三大特色關卡
                  </h3>
                  <div className="mt-4 grid gap-4 sm:grid-cols-3">
                    {displayedConcept.stages.map((st, idx) => (
                      <div
                        key={idx}
                        className="rounded-md border border-[#E6ECF4] bg-[#F8FAFC] p-4"
                      >
                        <div className="font-mono-tabular text-[11px] font-medium text-[#0055D4]">
                          關卡 0{idx + 1}
                        </div>
                        <h4 className="mt-1 font-display text-sm font-bold text-[#0B192C]">
                          {st.name}
                        </h4>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#4B5D73]">
                          {st.setting}
                        </p>
                        <p className="mt-2 border-t border-[#E6ECF4] pt-2 text-xs text-[#0B192C]">
                          <span className="font-semibold">機關亮點：</span>
                          {st.mechanicTwist}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="pt-6">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <h4 className="text-xs font-semibold text-[#0B192C]">
                        教育品牌再造亮點
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-[#4B5D73]">
                        {displayedConcept.educationalHook}
                      </p>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-[#0B192C]">
                        目標族群與平台
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-[#4B5D73]">
                        {displayedConcept.targetAudience}
                      </p>
                    </div>
                  </div>
                </section>
              </div>
            </article>
          )}
        </div>
      </div>
    </div>
  );
}
