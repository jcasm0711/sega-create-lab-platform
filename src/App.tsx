import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import {
  createEmptyVotes,
  getLeadingSelections,
  getOptionMeta,
} from './data/categories';
import type {
  CategoryId,
  CharacterConcept,
  ClientView,
  PublicLabState,
  SelectionMap,
} from './types';
import { playConceptReadyChord, playConfirmChime, playVoteBlip } from './utils/audio';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { LandingView } from './components/LandingView';
import { VotingLabView } from './components/VotingLabView';
import { DashboardView } from './components/DashboardView';
import { AIStudioView } from './components/AIStudioView';

const SOUND_KEY = 'scl_sfx_enabled_v1';

const VALID_VIEWS: ClientView[] = ['campaign', 'vote', 'dashboard', 'ai-studio'];

function getInitialView(): ClientView {
  if (typeof window === 'undefined') return 'campaign';
  const hash = window.location.hash.replace('#', '') as ClientView;
  return VALID_VIEWS.includes(hash) ? hash : 'campaign';
}

function buildEmptyClientState(): PublicLabState {
  return {
    votes: createEmptyVotes(),
    totalUniqueVoters: 0,
    totalVotesCast: 0,
    activity: [],
    concepts: [],
    storageMode: 'supabase',
    storageNote: '正在檢查 Supabase 資料庫連線狀態...',
    schemaReady: false,
    lastUpdated: new Date().toISOString(),
  };
}

type DbStatus = 'connecting' | 'connected' | 'needs-schema' | 'disconnected';

export default function App() {
  const [activeView, setActiveView] = useState<ClientView>(getInitialView);
  const [labState, setLabState] = useState<PublicLabState>(buildEmptyClientState);
  const [dbStatus, setDbStatus] = useState<DbStatus>('connecting');
  const [dbError, setDbError] = useState<string | null>(null);
  // Authoritative personal votes loaded directly from Supabase Auth session
  const [myVotes, setMyVotes] = useState<Partial<SelectionMap>>({});
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.localStorage.getItem(SOUND_KEY) !== 'false';
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const leadingSelections = useMemo(
    () => getLeadingSelections(labState.votes),
    [labState.votes]
  );

  // Sync URL hash navigation
  const handleNavigate = useCallback((view: ClientView) => {
    setActiveView(view);
    if (typeof window !== 'undefined') {
      window.location.hash = view;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setActiveView(getInitialView());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const applyServerStatus = useCallback(
    (status: { connected?: boolean; schemaReady?: boolean; message?: string }) => {
      if (status.connected && status.schemaReady) {
        setDbStatus('connected');
        setDbError(null);
      } else if (status.connected && !status.schemaReady) {
        setDbStatus('needs-schema');
        setDbError(
          status.message ||
            '已連線至 Supabase 專案，但無法驗證必要的資料檢視表或 RPC 函式。'
        );
      } else {
        setDbStatus('disconnected');
        setDbError(
          status.message ||
            '尚未連線至 Supabase 資料庫，請確認環境設定中的 SUPABASE_URL 與 SUPABASE_PUBLISHABLE_KEY。'
        );
      }
    },
    []
  );

  const syncFromServer = useCallback(async () => {
    setDbStatus((prev) => (prev === 'connected' ? 'connected' : 'connecting'));
    try {
      const stateRes = await fetch('/api/state', { credentials: 'same-origin' });
      const data = (await stateRes.json()) as PublicLabState & {
        databaseConnected?: boolean;
        schemaReady?: boolean;
        connectionMessage?: string;
        error?: string;
        myVotes?: Partial<SelectionMap>;
      };

      if (!stateRes.ok || !data.schemaReady) {
        setLabState((prev) => ({
          ...prev,
          storageNote: data.connectionMessage || data.error || prev.storageNote,
          schemaReady: false,
        }));
        applyServerStatus({
          connected: Boolean(data.databaseConnected),
          schemaReady: false,
          message: data.connectionMessage || data.error,
        });
        return;
      }

      setLabState(data);
      applyServerStatus({
        connected: true,
        schemaReady: true,
        message: data.connectionMessage,
      });

      if (data.myVotes) {
        setMyVotes(data.myVotes);
      } else {
        const voterRes = await fetch('/api/my-votes', {
          credentials: 'same-origin',
        });
        if (voterRes.ok) {
          const voterData = (await voterRes.json()) as {
            selections?: Partial<SelectionMap>;
          };
          setMyVotes(voterData.selections ?? {});
        }
      }
    } catch {
      setDbStatus('disconnected');
      setDbError(
        '目前無法連線至資料庫，暫時無法載入或儲存共同投票結果，請檢查伺服器與 Supabase 設定。'
      );
    }
  }, [applyServerStatus]);

  // Initial fetch + live SSE updates backed by Supabase Realtime
  useEffect(() => {
    void syncFromServer();

    const source = new EventSource('/api/votes/stream');
    source.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data) as {
          type: string;
          data?: PublicLabState;
          status?: { connected?: boolean; schemaReady?: boolean; message?: string };
        };
        if (parsed.type === 'state' && parsed.data?.votes) {
          setLabState(parsed.data);
          applyServerStatus({ connected: true, schemaReady: true });
        } else if (parsed.type === 'status' && parsed.status) {
          applyServerStatus(parsed.status);
        }
      } catch {
        // Ignore malformed SSE keep-alive messages
      }
    };
    source.onerror = () => {
      // Do not downgrade an already verified connection just because SSE briefly reconnects
      setDbStatus((prev) => {
        if (prev === 'connected' || prev === 'needs-schema') return prev;
        return 'disconnected';
      });
    };

    return () => {
      source.close();
    };
  }, [syncFromServer, applyServerStatus]);

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      window.localStorage.setItem(SOUND_KEY, String(next));
      return next;
    });
  };

  const handleVoteCategory = async (categoryId: CategoryId, optionId: string) => {
    if (dbStatus !== 'connected') {
      setFeedbackMessage(
        dbStatus === 'needs-schema'
          ? 'Supabase 資料結構檢查尚未通過，請先確認上方狀態提示後再投票。'
          : '尚未連線至 Supabase 資料庫，請確認連線後再進行投票。'
      );
      return;
    }

    const prevChoice = myVotes[categoryId];
    if (prevChoice === optionId) {
      setFeedbackMessage('你在這個分類中已經投給此選項囉。');
      playVoteBlip(soundEnabled);
      return;
    }

    const optName = getOptionMeta(categoryId, optionId)?.name ?? optionId;
    setIsSubmitting(true);
    setFeedbackMessage(null);

    try {
      const res = await fetch('/api/vote', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categoryId,
          optionId,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (res.status === 503 && data?.schemaMissing) {
          applyServerStatus({
            connected: true,
            schemaReady: false,
            message: data?.error,
          });
        } else if (res.status === 503 && !data?.authDisabled) {
          setFeedbackMessage(data?.error || '無法建立 Supabase Auth 驗證工作階段。');
          return;
        }
        setFeedbackMessage(data?.error || '無法儲存選票，請稍後再試。');
        return;
      }

      if (data.state) {
        setLabState(data.state);
        setDbStatus('connected');
        setDbError(null);
      }
      if (data.selections) {
        setMyVotes(data.selections);
      }

      if (data.duplicate) {
        setFeedbackMessage('已擋下重複投票：你先前已選擇此選項。');
        return;
      }

      playVoteBlip(soundEnabled);
      const totalVoted = Object.keys(data.selections ?? {}).length;
      if (totalVoted === 8 && !prevChoice) {
        playConfirmChime(soundEnabled);
        setFeedbackMessage('已完成全部 8 大分類投票！快前往 AI 創意工作室生成專屬企劃。');
      } else {
        setFeedbackMessage(
          data.switched
            ? `已將你的選票改投給「${optName}」（不會重複計票）。`
            : `已將你的選票儲存至 Supabase：「${optName}」。`
        );
      }
    } catch {
      setDbStatus('disconnected');
      setDbError(
        '資料庫連線中斷，本次投票尚未儲存，請於恢復連線後重試。'
      );
      setFeedbackMessage('無法連線至 Supabase 投票 API。');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConceptCreated = (concept: CharacterConcept) => {
    playConceptReadyChord(soundEnabled);
    setLabState((prev) => ({
      ...prev,
      concepts: [concept, ...prev.concepts.filter((c) => c.id !== concept.id)],
    }));
  };

  const showBanner = dbStatus === 'disconnected' || dbStatus === 'needs-schema';
  const isSchemaBanner = dbStatus === 'needs-schema';

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F6FA] text-[#0B192C]">
      <Header activeView={activeView} onNavigate={handleNavigate} />

      {/* Honest Supabase Connection / Schema Status Banner */}
      {showBanner && (
        <div
          role="alert"
          className={`border-b px-4 py-3 text-xs ${
            isSchemaBanner
              ? 'border-[#D99000]/40 bg-[#FFFBEB] text-[#78350F]'
              : 'border-[#BE123C]/30 bg-[#FFF1F2] text-[#881337]'
          }`}
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                {dbError ??
                  'Supabase 資料庫尚未就緒，在完成資料表與連線驗證前已暫停投票。'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void syncFromServer()}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border bg-white px-3 py-1.5 font-semibold whitespace-nowrap ${
                isSchemaBanner
                  ? 'border-[#D99000]/50 text-[#78350F] hover:bg-[#FEF3C7]'
                  : 'border-[#881337]/30 text-[#881337] hover:bg-[#FFE4E6]'
              }`}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>重新測試連線</span>
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeView === 'campaign' && (
          <LandingView
            labState={labState}
            leadingSelections={leadingSelections}
            onNavigate={handleNavigate}
          />
        )}

        {activeView === 'vote' && (
          <VotingLabView
            labState={labState}
            dbConnected={dbStatus === 'connected'}
            leadingSelections={leadingSelections}
            myVotes={myVotes}
            soundEnabled={soundEnabled}
            onToggleSound={handleToggleSound}
            isSubmitting={isSubmitting}
            feedbackMessage={feedbackMessage}
            onVoteCategory={handleVoteCategory}
            onNavigate={handleNavigate}
          />
        )}

        {activeView === 'dashboard' && (
          <DashboardView
            labState={labState}
            dbConnected={dbStatus === 'connected'}
            leadingSelections={leadingSelections}
            onNavigate={handleNavigate}
          />
        )}

        {activeView === 'ai-studio' && (
          <AIStudioView
            labState={labState}
            leadingSelections={leadingSelections}
            myVotes={myVotes}
            onConceptCreated={handleConceptCreated}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />
    </div>
  );
}
