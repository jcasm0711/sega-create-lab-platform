import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import {
  CATEGORY_MAP,
  VOTING_CATEGORIES,
  createEmptyVotes,
} from '../src/data/categories.ts';
import type {
  CategoryId,
  CharacterConcept,
  PublicLabState,
  SelectionMap,
  VoteCounts,
} from '../src/types.ts';

export interface SupabaseStatus {
  configured: boolean;
  connected: boolean;
  schemaReady: boolean;
  message: string;
}

const rawUrl = process.env.SUPABASE_URL?.trim() ?? '';
const rawKey = process.env.SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';

function isValidHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const isSupabaseConfigured =
  Boolean(rawUrl && rawKey) &&
  isValidHttpUrl(rawUrl) &&
  !/^MY_/i.test(rawKey) &&
  !/^<.*>$/.test(rawUrl);

// Server-side anonymous/public Supabase client initialized strictly with the
// publishable key (never service_role or secret keys).
// Used ONLY for public read tables/views/RPCs and Supabase Auth token endpoints.
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null;

// Creates a request-scoped Supabase client acting strictly as the signed-in user
// (auth.uid() enforced by PostgreSQL RLS and column-level GRANTs).
export function createUserSupabaseClient(accessToken: string): SupabaseClient | null {
  if (!isSupabaseConfigured || !accessToken) return null;
  return createClient(rawUrl, rawKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

function isMissingObjectError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === '42P01' ||
    error.code === 'PGRST205' ||
    error.code === 'PGRST202' ||
    error.code === '42883' ||
    /does not exist|Could not find the (table|function)/i.test(error.message ?? '')
  );
}

/**
 * Verifies real Supabase reachability and checks the hardened schema's
 * PUBLIC read objects only (voting_categories, voting_options, vote_totals,
 * voting_stats, public_concepts, get_vote_results, get_voting_summary).
 *
 * Intentionally does NOT query public.votes with the anon key because RLS and
 * grants strictly block anon SELECT access on individual votes.
 */
export async function testSupabaseConnection(): Promise<SupabaseStatus> {
  if (!supabase) {
    return {
      configured: false,
      connected: false,
      schemaReady: false,
      message:
        'Supabase 環境變數（SUPABASE_URL 與 SUPABASE_PUBLISHABLE_KEY）未設定或格式無效。',
    };
  }

  try {
    const [catRes, optRes, totalsRes, statsRes, conceptsRes] = await Promise.all([
      supabase.from('voting_categories').select('id').limit(1),
      supabase.from('voting_options').select('id').limit(1),
      supabase.from('vote_totals').select('category_id, option_id, vote_count').limit(1),
      supabase.from('voting_stats').select('id, total_participants, total_votes').eq('id', 1).maybeSingle(),
      supabase.from('public_concepts').select('id').limit(1),
    ]);

    const checks = [
      { name: 'voting_categories', error: catRes.error },
      { name: 'voting_options', error: optRes.error },
      { name: 'vote_totals', error: totalsRes.error },
      { name: 'voting_stats', error: statsRes.error },
      { name: 'public_concepts', error: conceptsRes.error },
    ];

    const firstMissing = checks.find((c) => isMissingObjectError(c.error));
    if (firstMissing) {
      return {
        configured: true,
        connected: true,
        schemaReady: false,
        message: `已連線至 Supabase 專案，但找不到 public.${firstMissing.name} 或尚未開放 API 存取。`,
      };
    }

    const firstError = checks.find((c) => Boolean(c.error));
    if (firstError?.error) {
      return {
        configured: true,
        connected: true,
        schemaReady: false,
        message: `Supabase 資料表 public.${firstError.name} 檢查失敗：${firstError.error.message}`,
      };
    }

    const [resultsRpc, summaryRpc] = await Promise.all([
      supabase.rpc('get_vote_results'),
      supabase.rpc('get_voting_summary'),
    ]);

    if (resultsRpc.error) {
      return {
        configured: true,
        connected: true,
        schemaReady: false,
        message: `Supabase RPC get_vote_results() 檢查失敗：${resultsRpc.error.message}`,
      };
    }

    if (summaryRpc.error) {
      return {
        configured: true,
        connected: true,
        schemaReady: false,
        message: `Supabase RPC get_voting_summary() 檢查失敗：${summaryRpc.error.message}`,
      };
    }

    return {
      configured: true,
      connected: true,
      schemaReady: true,
      message: '已連線至 Supabase PostgreSQL 資料庫・已通過安全結構驗證。',
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '未知的網路錯誤。';
    return {
      configured: true,
      connected: false,
      schemaReady: false,
      message: `無法連線至 Supabase：${msg}`,
    };
  }
}

export interface AuthSessionResult {
  client: SupabaseClient;
  user: User;
  accessToken: string;
  refreshToken: string | null;
  tokensUpdated: boolean;
}

/**
 * Resolves an existing Supabase Auth session from HttpOnly cookie tokens
 * without creating a new anonymous account. Returns null if not signed in.
 */
export async function resolveExistingAuthSession(
  accessToken?: string | null,
  refreshToken?: string | null
): Promise<AuthSessionResult | null> {
  if (!supabase) return null;

  if (accessToken) {
    const { data, error } = await supabase.auth.getUser(accessToken);
    if (!error && data.user) {
      const client = createUserSupabaseClient(accessToken);
      if (client) {
        return {
          client,
          user: data.user,
          accessToken,
          refreshToken: refreshToken ?? null,
          tokensUpdated: false,
        };
      }
    }
  }

  if (refreshToken) {
    const { data, error } = await supabase.auth.refreshSession({
      refresh_token: refreshToken,
    });
    if (!error && data.session && data.user) {
      const client = createUserSupabaseClient(data.session.access_token);
      if (client) {
        return {
          client,
          user: data.user,
          accessToken: data.session.access_token,
          refreshToken: data.session.refresh_token,
          tokensUpdated: true,
        };
      }
    }
  }

  return null;
}

/**
 * Resolves an existing Auth session or creates an Anonymous Supabase Auth
 * session (so every vote is strictly bound to a verified auth.uid()).
 */
export async function ensureAuthSession(
  accessToken?: string | null,
  refreshToken?: string | null
): Promise<{
  session: AuthSessionResult | null;
  error?: string;
  authDisabled?: boolean;
}> {
  if (!supabase) {
    return {
      session: null,
      error: '尚未設定 Supabase，請確認環境設定中的 SUPABASE_URL 與 SUPABASE_PUBLISHABLE_KEY。',
    };
  }

  const existing = await resolveExistingAuthSession(accessToken, refreshToken);
  if (existing) {
    return { session: existing };
  }

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.session || !data.user) {
    const msg = error?.message ?? '無法建立 Supabase 匿名驗證工作階段。';
    const authDisabled = /anonymous.*disabled|signups not allowed/i.test(msg);
    return {
      session: null,
      authDisabled,
      error: authDisabled
        ? 'Supabase 尚未開啟匿名登入。請至 Supabase Dashboard 的 Authentication → Sign In / Providers 開啟「Allow anonymous sign-ins」。'
        : `身分驗證失敗：${msg}`,
    };
  }

  const client = createUserSupabaseClient(data.session.access_token);
  if (!client) {
    return {
      session: null,
      error: '無法初始化已驗證的 Supabase 用戶端。',
    };
  }

  return {
    session: {
      client,
      user: data.user,
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      tokensUpdated: true,
    },
  };
}

interface VoteResultRpcRow {
  category_id: string;
  option_id: string;
  option_name: string;
  vote_count: number;
  category_total: number;
  percentage: number;
}

interface VotingSummaryRpcRow {
  total_participants: number;
  total_votes: number;
  last_updated: string;
}

interface ConceptRow {
  id: string;
  created_at: string;
  source_mode: 'community' | 'custom';
  creative_direction: string;
  selections: SelectionMap;
  character_name: string;
  title_role: string;
  tagline: string;
  backstory: string;
  appearance_summary: string;
  personality_voice: string;
  dialogue_lines: string[];
  signature_ability_name: string;
  signature_ability_mechanics: string;
  game_title: string;
  genre: string;
  elevator_pitch: string;
  core_gameplay_loop: string[];
  visual_direction: string;
  audio_direction: string;
  stages: { name: string; setting: string; mechanicTwist: string }[];
  educational_hook: string;
  target_audience: string;
}

function mapConceptRow(row: ConceptRow): CharacterConcept {
  return {
    id: row.id,
    createdAt: row.created_at,
    sourceMode: row.source_mode,
    creativeDirection: row.creative_direction ?? '',
    selections: row.selections,
    characterName: row.character_name,
    titleRole: row.title_role ?? '',
    tagline: row.tagline ?? '',
    backstory: row.backstory ?? '',
    appearanceSummary: row.appearance_summary ?? '',
    personalityVoice: row.personality_voice ?? '',
    dialogueLines: Array.isArray(row.dialogue_lines) ? row.dialogue_lines : [],
    signatureAbilityName: row.signature_ability_name ?? '',
    signatureAbilityMechanics: row.signature_ability_mechanics ?? '',
    gameTitle: row.game_title,
    genre: row.genre ?? '',
    elevatorPitch: row.elevator_pitch ?? '',
    coreGameplayLoop: Array.isArray(row.core_gameplay_loop) ? row.core_gameplay_loop : [],
    visualDirection: row.visual_direction ?? '',
    audioDirection: row.audio_direction ?? '',
    stages: Array.isArray(row.stages) ? row.stages : [],
    educationalHook: row.educational_hook ?? '',
    targetAudience: row.target_audience ?? '',
  };
}

export function buildEmptyPublicState(storageNote: string, schemaReady = false): PublicLabState {
  return {
    votes: createEmptyVotes(),
    totalUniqueVoters: 0,
    totalVotesCast: 0,
    activity: [],
    concepts: [],
    storageMode: 'supabase',
    storageNote,
    schemaReady,
    lastUpdated: new Date().toISOString(),
  };
}

export async function fetchMyVotesFromSupabase(
  userClient: SupabaseClient
): Promise<Partial<SelectionMap>> {
  const { data, error } = await userClient
    .from('votes')
    .select('category_id, option_id');

  if (error || !Array.isArray(data)) {
    return {};
  }

  const myVotes: Partial<SelectionMap> = {};
  for (const row of data) {
    const cat = CATEGORY_MAP[row.category_id as CategoryId];
    if (cat && cat.options.some((o) => o.id === row.option_id)) {
      myVotes[cat.id] = row.option_id;
    }
  }
  return myVotes;
}

/**
 * Fetches zero-PII public voting aggregates & concepts archive via the hardened
 * schema's public RPCs and view (get_vote_results, get_voting_summary, public_concepts).
 * If an authenticated userClient is supplied, also reads ONLY that user's own votes.
 */
export async function fetchLabStateFromSupabase(
  userClient?: SupabaseClient | null
): Promise<{
  status: SupabaseStatus;
  state: PublicLabState;
  myVotes: Partial<SelectionMap>;
}> {
  if (!supabase) {
    const status = await testSupabaseConnection();
    return {
      status,
      state: buildEmptyPublicState(status.message, false),
      myVotes: {},
    };
  }

  const [resultsRes, summaryRes, conceptsRes] = await Promise.all([
    supabase.rpc('get_vote_results'),
    supabase.rpc('get_voting_summary'),
    supabase
      .from('public_concepts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(12),
  ]);

  if (resultsRes.error || summaryRes.error) {
    const primaryErr = resultsRes.error ?? summaryRes.error;
    const status: SupabaseStatus = isMissingObjectError(primaryErr)
      ? {
          configured: true,
          connected: true,
          schemaReady: false,
          message: `已連線至 Supabase，但缺少必要的公開 RPC 函式：${primaryErr?.message ?? '未知錯誤'}`,
        }
      : {
          configured: true,
          connected: false,
          schemaReady: false,
          message: `Supabase 查詢失敗：${primaryErr?.message ?? '未知錯誤'}`,
        };
    return {
      status,
      state: buildEmptyPublicState(status.message, false),
      myVotes: {},
    };
  }

  const votes: VoteCounts = createEmptyVotes();
  const rpcRows = (resultsRes.data ?? []) as VoteResultRpcRow[];
  for (const row of rpcRows) {
    const cat = CATEGORY_MAP[row.category_id as CategoryId];
    if (!cat || !cat.options.some((o) => o.id === row.option_id)) continue;
    votes[cat.id][row.option_id] = Number(row.vote_count ?? 0);
  }

  const summaryRows = (summaryRes.data ?? []) as VotingSummaryRpcRow[];
  const summary = summaryRows[0];
  const totalVotesCast = summary
    ? Number(summary.total_votes ?? 0)
    : Object.values(votes).reduce(
        (sum, bucket) => sum + Object.values(bucket).reduce((a, b) => a + b, 0),
        0
      );
  const totalUniqueVoters = summary ? Number(summary.total_participants ?? 0) : 0;
  const lastUpdated = summary?.last_updated || new Date().toISOString();

  const concepts: CharacterConcept[] =
    !conceptsRes.error && Array.isArray(conceptsRes.data)
      ? (conceptsRes.data as ConceptRow[]).map(mapConceptRow)
      : [];

  const myVotes = userClient ? await fetchMyVotesFromSupabase(userClient) : {};

  const status: SupabaseStatus = {
    configured: true,
    connected: true,
    schemaReady: true,
    message: '已連線至 Supabase PostgreSQL 資料庫・即時同步社群投票結果',
  };

  return {
    status,
    state: {
      votes,
      totalUniqueVoters,
      totalVotesCast,
      activity: [],
      concepts,
      storageMode: 'supabase',
      storageNote: '已連線至 Supabase・即時同步去識別化匯總票數。',
      schemaReady: true,
      lastUpdated,
    },
    myVotes,
  };
}

/**
 * Casts or updates a single vote strictly via the SECURITY INVOKER RPC
 * public.cast_vote(p_category_id, p_option_id), respecting RLS and column-level
 * GRANT UPDATE (option_id).
 */
export async function castVoteInSupabase(params: {
  userClient: SupabaseClient;
  categoryId: CategoryId;
  optionId: string;
}): Promise<{
  ok: boolean;
  error?: string;
  schemaMissing?: boolean;
  changed?: boolean;
  duplicate?: boolean;
  switched?: boolean;
}> {
  const { userClient, categoryId, optionId } = params;

  const { data: existing, error: readError } = await userClient
    .from('votes')
    .select('option_id')
    .eq('category_id', categoryId)
    .maybeSingle();

  if (readError) {
    return {
      ok: false,
      schemaMissing: isMissingObjectError(readError),
      error: readError.message,
    };
  }

  if (existing?.option_id === optionId) {
    return {
      ok: true,
      changed: false,
      duplicate: true,
      switched: false,
    };
  }

  const { error: rpcError } = await userClient.rpc('cast_vote', {
    p_category_id: categoryId,
    p_option_id: optionId,
  });

  if (rpcError) {
    return {
      ok: false,
      schemaMissing: isMissingObjectError(rpcError),
      error: rpcError.message,
    };
  }

  return {
    ok: true,
    changed: true,
    duplicate: false,
    switched: Boolean(existing?.option_id),
  };
}

/**
 * Submits multiple category votes for the same user SEQUENTIALLY in sorted
 * category_id order via public.cast_vote() to avoid intra-user lock conflicts.
 */
export async function castBatchVotesInSupabase(params: {
  userClient: SupabaseClient;
  selections: Partial<SelectionMap>;
}): Promise<{
  ok: boolean;
  updatedCount: number;
  error?: string;
  schemaMissing?: boolean;
}> {
  const { userClient, selections } = params;
  const currentVotes = await fetchMyVotesFromSupabase(userClient);

  const orderedCategories = [...VOTING_CATEGORIES].sort((a, b) =>
    a.id.localeCompare(b.id)
  );

  let updatedCount = 0;
  for (const cat of orderedCategories) {
    const optId = selections[cat.id];
    if (
      typeof optId !== 'string' ||
      !cat.options.some((o) => o.id === optId) ||
      currentVotes[cat.id] === optId
    ) {
      continue;
    }

    const { error } = await userClient.rpc('cast_vote', {
      p_category_id: cat.id,
      p_option_id: optId,
    });

    if (error) {
      return {
        ok: false,
        updatedCount,
        schemaMissing: isMissingObjectError(error),
        error: error.message,
      };
    }
    updatedCount += 1;
  }

  return { ok: true, updatedCount };
}

export async function saveConceptToSupabase(
  userClient: SupabaseClient,
  concept: CharacterConcept
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await userClient.from('concepts').insert({
    id: concept.id,
    created_at: concept.createdAt,
    source_mode: concept.sourceMode,
    creative_direction: concept.creativeDirection,
    selections: concept.selections,
    character_name: concept.characterName,
    title_role: concept.titleRole,
    tagline: concept.tagline,
    backstory: concept.backstory,
    appearance_summary: concept.appearanceSummary,
    personality_voice: concept.personalityVoice,
    dialogue_lines: concept.dialogueLines,
    signature_ability_name: concept.signatureAbilityName,
    signature_ability_mechanics: concept.signatureAbilityMechanics,
    game_title: concept.gameTitle,
    genre: concept.genre,
    elevator_pitch: concept.elevatorPitch,
    core_gameplay_loop: concept.coreGameplayLoop,
    visual_direction: concept.visualDirection,
    audio_direction: concept.audioDirection,
    stages: concept.stages,
    educational_hook: concept.educationalHook,
    target_audience: concept.targetAudience,
  });

  if (error) {
    console.warn('Could not persist generated concept to Supabase:', error.message);
    return { ok: false, error: error.message };
  }
  return { ok: true };
}
