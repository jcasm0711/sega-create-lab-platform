import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  CATEGORY_MAP,
  VOTING_CATEGORIES,
  getLeadingSelections,
  getOptionMeta,
} from './src/data/categories.ts';
import type { CategoryId, CharacterConcept, PublicLabState, SelectionMap } from './src/types.ts';
import {
  buildEmptyPublicState,
  castBatchVotesInSupabase,
  castVoteInSupabase,
  ensureAuthSession,
  fetchLabStateFromSupabase,
  fetchMyVotesFromSupabase,
  resolveExistingAuthSession,
  saveConceptToSupabase,
  supabase,
  testSupabaseConnection,
  type AuthSessionResult,
} from './server/supabase.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ACCESS_TOKEN_COOKIE = 'scl_sb_at';
const REFRESH_TOKEN_COOKIE = 'scl_sb_rt';

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const sseClients = new Set<Response>();
let realtimeSubscribed = false;
let broadcastTimer: ReturnType<typeof setTimeout> | null = null;

function broadcastPacket(payload: Record<string, unknown>) {
  const serialized = `data: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(serialized);
    } catch {
      sseClients.delete(client);
    }
  }
}

async function broadcastFreshSupabaseState() {
  const result = await fetchLabStateFromSupabase();
  if (result.status.connected && result.status.schemaReady) {
    broadcastPacket({ type: 'state', data: result.state, status: result.status });
  } else {
    broadcastPacket({ type: 'status', status: result.status });
  }
}

function scheduleBroadcast() {
  if (broadcastTimer) clearTimeout(broadcastTimer);
  broadcastTimer = setTimeout(() => {
    broadcastTimer = null;
    void broadcastFreshSupabaseState();
  }, 150);
}

// Subscribe strictly to zero-PII aggregate tables published by supabase_realtime
function startSupabaseRealtimeBridge() {
  if (!supabase || realtimeSubscribed) return;
  realtimeSubscribed = true;

  supabase
    .channel('scl-live-aggregates')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'vote_totals' }, () => {
      scheduleBroadcast();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'voting_stats' }, () => {
      scheduleBroadcast();
    })
    .subscribe((status) => {
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        realtimeSubscribed = false;
      }
    });
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const map: Record<string, string> = {};
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        map[key] = decodeURIComponent(val);
      } catch {
        map[key] = val;
      }
    }
  }
  return map;
}

function isHttpsRequest(req: Request): boolean {
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string') return proto.split(',')[0].trim() === 'https';
  return req.secure;
}

function setAuthCookies(
  req: Request,
  res: Response,
  session: AuthSessionResult
) {
  if (!session.tokensUpdated) return;
  const attrs = isHttpsRequest(req)
    ? 'Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=2592000'
    : 'Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000';

  const cookies = [`${ACCESS_TOKEN_COOKIE}=${encodeURIComponent(session.accessToken)}; ${attrs}`];
  if (session.refreshToken) {
    cookies.push(`${REFRESH_TOKEN_COOKIE}=${encodeURIComponent(session.refreshToken)}; ${attrs}`);
  }
  res.setHeader('Set-Cookie', cookies);
}

function readAuthCookies(req: Request): {
  accessToken: string | null;
  refreshToken: string | null;
} {
  const cookies = parseCookies(req.headers.cookie);
  return {
    accessToken: cookies[ACCESS_TOKEN_COOKIE] ?? null,
    refreshToken: cookies[REFRESH_TOKEN_COOKIE] ?? null,
  };
}

function verifySameOrigin(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin) return true; // Same-origin curl/server calls omit Origin
  try {
    const originHost = new URL(origin).host;
    const forwardedHost = req.headers['x-forwarded-host'];
    const expectedHost =
      (typeof forwardedHost === 'string' ? forwardedHost.split(',')[0].trim() : '') ||
      req.headers.host ||
      '';
    return !expectedHost || originHost === expectedHost;
  } catch {
    return false;
  }
}

function isValidSelection(categoryId: string, optionId: string): categoryId is CategoryId {
  const cat = CATEGORY_MAP[categoryId as CategoryId];
  if (!cat) return false;
  return cat.options.some((opt) => opt.id === optionId);
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Live health check verifying REAL Supabase reachability + hardened public schema objects
app.get('/api/health', async (_req: Request, res: Response) => {
  const status = await testSupabaseConnection();
  const ready = status.connected && status.schemaReady;
  if (ready) {
    startSupabaseRealtimeBridge();
  }
  res.status(ready ? 200 : 503).json({
    ok: ready,
    storageMode: 'supabase',
    supabaseConfigured: status.configured,
    databaseConnected: status.connected,
    schemaReady: status.schemaReady,
    message: status.message,
    aiConfigured: Boolean(ai),
  });
});

// Fetch authoritative public zero-PII voting state + caller's own votes (if signed in)
app.get('/api/state', async (req: Request, res: Response) => {
  const { accessToken, refreshToken } = readAuthCookies(req);
  const authSession = await resolveExistingAuthSession(accessToken, refreshToken);
  if (authSession) {
    setAuthCookies(req, res, authSession);
  }

  const { status, state, myVotes } = await fetchLabStateFromSupabase(authSession?.client);

  if (status.connected && status.schemaReady) {
    startSupabaseRealtimeBridge();
    res.json({
      ...state,
      databaseConnected: true,
      schemaReady: true,
      connectionMessage: status.message,
      authenticated: Boolean(authSession),
      myVotes,
    });
    return;
  }

  res.status(503).json({
    ...buildEmptyPublicState(status.message, false),
    databaseConnected: status.connected,
    schemaReady: false,
    connectionMessage: status.message,
    error: status.message,
    authenticated: Boolean(authSession),
    myVotes: {},
  });
});

// Read strictly the caller's own votes (never allows reading another user's votes)
app.get('/api/my-votes', async (req: Request, res: Response) => {
  const { accessToken, refreshToken } = readAuthCookies(req);
  const authSession = await resolveExistingAuthSession(accessToken, refreshToken);
  if (!authSession) {
    res.json({ authenticated: false, selections: {} });
    return;
  }
  setAuthCookies(req, res, authSession);
  const selections = await fetchMyVotesFromSupabase(authSession.client);
  res.json({ authenticated: true, selections });
});

// SSE real-time stream backed by Supabase aggregate reads + Realtime listener
app.get('/api/votes/stream', async (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const initial = await fetchLabStateFromSupabase();
  if (initial.status.connected && initial.status.schemaReady) {
    startSupabaseRealtimeBridge();
    res.write(`data: ${JSON.stringify({ type: 'state', data: initial.state, status: initial.status })}\n\n`);
  } else {
    res.write(`data: ${JSON.stringify({ type: 'status', status: initial.status })}\n\n`);
  }
  sseClients.add(res);

  const keepAlive = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(keepAlive);
      sseClients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    sseClients.delete(res);
  });
});

// Cast or switch a single vote via Supabase Auth (auth.uid()) + cast_vote() RPC
app.post('/api/vote', async (req: Request, res: Response) => {
  if (!verifySameOrigin(req)) {
    res.status(403).json({ error: '不允許跨來源的投票請求。' });
    return;
  }

  const { categoryId, optionId } = req.body ?? {};
  if (
    typeof categoryId !== 'string' ||
    typeof optionId !== 'string' ||
    !isValidSelection(categoryId, optionId)
  ) {
    res.status(400).json({ error: '無效的分類或選項。' });
    return;
  }

  const { accessToken, refreshToken } = readAuthCookies(req);
  const authResult = await ensureAuthSession(accessToken, refreshToken);
  if (!authResult.session) {
    res.status(authResult.authDisabled ? 403 : 503).json({
      error: authResult.error || '無法建立 Supabase Auth 驗證工作階段。',
      authDisabled: Boolean(authResult.authDisabled),
    });
    return;
  }

  setAuthCookies(req, res, authResult.session);

  const outcome = await castVoteInSupabase({
    userClient: authResult.session.client,
    categoryId,
    optionId,
  });

  if (!outcome.ok) {
    res.status(outcome.schemaMissing ? 503 : 400).json({
      error: outcome.error || '無法將選票儲存至 Supabase。',
      schemaMissing: Boolean(outcome.schemaMissing),
    });
    return;
  }

  const fresh = await fetchLabStateFromSupabase(authResult.session.client);
  if (outcome.changed && fresh.status.connected && fresh.status.schemaReady) {
    broadcastPacket({ type: 'state', data: fresh.state, status: fresh.status });
  }

  res.json({
    ok: true,
    changed: Boolean(outcome.changed),
    duplicate: Boolean(outcome.duplicate),
    switched: Boolean(outcome.switched),
    selections: fresh.myVotes,
    state: fresh.state,
  });
});

// Submit multiple votes sequentially (ordered by category_id) via cast_vote() RPC
app.post('/api/vote-all', async (req: Request, res: Response) => {
  if (!verifySameOrigin(req)) {
    res.status(403).json({ error: '不允許跨來源的投票請求。' });
    return;
  }

  const selections = req.body?.selections;
  if (!selections || typeof selections !== 'object') {
    res.status(400).json({ error: '請提供有效的選票配置。' });
    return;
  }

  const { accessToken, refreshToken } = readAuthCookies(req);
  const authResult = await ensureAuthSession(accessToken, refreshToken);
  if (!authResult.session) {
    res.status(authResult.authDisabled ? 403 : 503).json({
      error: authResult.error || '無法建立 Supabase Auth 驗證工作階段。',
      authDisabled: Boolean(authResult.authDisabled),
    });
    return;
  }

  setAuthCookies(req, res, authResult.session);

  const outcome = await castBatchVotesInSupabase({
    userClient: authResult.session.client,
    selections,
  });

  if (!outcome.ok) {
    res.status(outcome.schemaMissing ? 503 : 400).json({
      error: outcome.error || '無法更新 Supabase 中的選票資料。',
      schemaMissing: Boolean(outcome.schemaMissing),
    });
    return;
  }

  const fresh = await fetchLabStateFromSupabase(authResult.session.client);
  if (outcome.updatedCount > 0 && fresh.status.connected && fresh.status.schemaReady) {
    broadcastPacket({ type: 'state', data: fresh.state, status: fresh.status });
  }

  res.json({
    ok: true,
    updatedCount: outcome.updatedCount,
    selections: fresh.myVotes,
    state: fresh.state,
  });
});

// Server-side Gemini concept synthesis using Interactions API (gemini-helium)
app.post('/api/gemini/generate-concept', async (req: Request, res: Response) => {
  if (!verifySameOrigin(req)) {
    res.status(403).json({ error: '不允許跨來源的請求。' });
    return;
  }
  if (!ai) {
    res.status(503).json({
      error:
        '伺服器尚未設定 Gemini API 金鑰，請確認環境設定中的 GEMINI_API_KEY。',
    });
    return;
  }

  const sourceMode = req.body?.sourceMode === 'custom' ? 'custom' : 'community';
  const creativeDirection =
    typeof req.body?.creativeDirection === 'string'
      ? req.body.creativeDirection.trim().slice(0, 320)
      : '';

  const fresh = await fetchLabStateFromSupabase();
  const currentState: PublicLabState = fresh.state;
  const leading = getLeadingSelections(currentState.votes);
  const incoming = req.body?.selections;
  const resolvedSelections: SelectionMap = { ...leading };

  if (sourceMode === 'custom' && incoming && typeof incoming === 'object') {
    for (const cat of VOTING_CATEGORIES) {
      const candidate = incoming[cat.id];
      if (typeof candidate === 'string' && isValidSelection(cat.id, candidate)) {
        resolvedSelections[cat.id] = candidate;
      }
    }
  }

  const traitSummaryLines = VOTING_CATEGORIES.map((cat) => {
    const opt = getOptionMeta(cat.id, resolvedSelections[cat.id]);
    const votes = currentState.votes[cat.id]?.[resolvedSelections[cat.id]] ?? 0;
    const total = Object.values(currentState.votes[cat.id] ?? {}).reduce((a, b) => a + b, 0);
    const pct = total > 0 ? Math.round((votes / total) * 100) : 0;
    const shareText = total > 0 ? `[真實得票率 ${pct}%，共 ${total} 票]` : '[尚無投票紀錄，採用起始特徵]';
    return `- ${cat.label}：${opt?.name}（${opt?.aiHint}）${shareText}`;
  });

  const prompt = [
    `請為一個獨立教育性質的品牌再造工作坊，創作一套 100% 原創、結構完整的角色檔案與復古現代風遊戲企劃。`,
    `請務必全部使用自然流暢的「繁體中文（台灣常用詞彙）」撰寫所有欄位，嚴禁使用簡體中文或中國大陸用語。`,
    `不得提及任何受著作權保護的既有角色、系列作品或官方商標。`,
    ``,
    `社群勝出／選定的八項角色特徵：`,
    ...traitSummaryLines,
    creativeDirection ? `\n使用者補充的創作方向：${creativeDirection}` : '',
    ``,
    `請緊密結合上述八項特徵，打造富有想像力、節奏明快且充滿樂趣的原創角色與遊戲企劃，呈現經典街機精神在現代重生的活力。`,
  ]
    .filter(Boolean)
    .join('\n');

  const conceptSchema = {
    type: 'object',
    properties: {
      characterName: { type: 'string', description: '簡短好記、100% 原創的主角中文名稱（繁體中文）。' },
      titleRole: { type: 'string', description: '4 到 10 字的角色稱號或定位，例如「港灣天空快遞員」（繁體中文）。' },
      tagline: { type: 'string', description: '一句有記憶點的角色標語（繁體中文）。' },
      backstory: { type: 'string', description: '2 到 3 句生動的背景故事，交代起源與動機（繁體中文）。' },
      appearanceSummary: {
        type: 'string',
        description: '2 句鮮明的視覺設計筆記，整合髮型、髮色、眼神、服裝與配件（繁體中文）。',
      },
      personalityVoice: { type: 'string', description: '描述角色在過場劇情、選單與遊玩時的表現與語氣（繁體中文）。' },
      dialogueLines: {
        type: 'array',
        items: { type: 'string' },
        description: '剛好 3 句簡短有力、符合角色個性的繁體中文代表台詞。',
      },
      signatureAbilityName: { type: 'string', description: '原創的招牌能力中文名稱（繁體中文）。' },
      signatureAbilityMechanics: {
        type: 'string',
        description: '2 句具體的玩法機制說明，解釋玩家如何觸發與串聯連段（繁體中文）。',
      },
      gameTitle: { type: 'string', description: '原創且朗朗上口的遊戲中文標題（繁體中文）。' },
      genre: { type: 'string', description: '具體的遊戲類型組合，例如「高速動能動作平台」（繁體中文）。' },
      elevatorPitch: { type: 'string', description: '2 句吸引人的遊戲核心提案簡介（繁體中文）。' },
      coreGameplayLoop: {
        type: 'array',
        items: { type: 'string' },
        description: '3 到 4 個簡潔步驟，摘要核心遊玩循環（繁體中文）。',
      },
      visualDirection: { type: 'string', description: '美術風格、配色與復古現代工藝細節（繁體中文）。' },
      audioDirection: { type: 'string', description: '音樂類型、音效設計與復古聽覺提示（繁體中文）。' },
      stages: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string', description: '關卡中文名稱（繁體中文）。' },
            setting: { type: 'string', description: '場景氛圍與視覺特色（繁體中文）。' },
            mechanicTwist: { type: 'string', description: '該關卡專屬的機關變化亮點（繁體中文）。' },
          },
          required: ['name', 'setting', 'mechanicTwist'],
        },
        description: '剛好 3 座令人印象深刻的原創關卡（繁體中文）。',
      },
      educationalHook: {
        type: 'string',
        description: '2 句說明此共創角色如何連結經典街機傳承與現代多元包容族群（繁體中文）。',
      },
      targetAudience: { type: 'string', description: '目標玩家族群與建議平台形式（繁體中文）。' },
    },
    required: [
      'characterName',
      'titleRole',
      'tagline',
      'backstory',
      'appearanceSummary',
      'personalityVoice',
      'dialogueLines',
      'signatureAbilityName',
      'signatureAbilityMechanics',
      'gameTitle',
      'genre',
      'elevatorPitch',
      'coreGameplayLoop',
      'visualDirection',
      'audioDirection',
      'stages',
      'educationalHook',
      'targetAudience',
    ],
  };

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        '你是一位資深的日系街機遊戲總監兼角色設計師，正在指導獨立教育性質的品牌再造工作坊學生。請一律使用自然道地的「繁體中文（台灣常用詞彙）」撰寫生動、具體、原創且正向的內容，不使用簡體中文或中國大陸用語，也不要引用任何受著作權保護的既有 IP。',
      input: prompt,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: conceptSchema,
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'AI 回傳內容為空，請再試一次。' });
      return;
    }

    const parsed = JSON.parse(rawText);
    const concept: CharacterConcept = {
      id: `concept-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
      sourceMode,
      creativeDirection,
      selections: resolvedSelections,
      characterName: String(parsed.characterName || '未命名主角'),
      titleRole: String(parsed.titleRole || ''),
      tagline: String(parsed.tagline || ''),
      backstory: String(parsed.backstory || ''),
      appearanceSummary: String(parsed.appearanceSummary || ''),
      personalityVoice: String(parsed.personalityVoice || ''),
      dialogueLines: Array.isArray(parsed.dialogueLines)
        ? parsed.dialogueLines.map(String).slice(0, 4)
        : [],
      signatureAbilityName: String(parsed.signatureAbilityName || ''),
      signatureAbilityMechanics: String(parsed.signatureAbilityMechanics || ''),
      gameTitle: String(parsed.gameTitle || ''),
      genre: String(parsed.genre || ''),
      elevatorPitch: String(parsed.elevatorPitch || ''),
      coreGameplayLoop: Array.isArray(parsed.coreGameplayLoop)
        ? parsed.coreGameplayLoop.map(String).slice(0, 5)
        : [],
      visualDirection: String(parsed.visualDirection || ''),
      audioDirection: String(parsed.audioDirection || ''),
      stages: Array.isArray(parsed.stages)
        ? parsed.stages.slice(0, 3).map((st: { name?: string; setting?: string; mechanicTwist?: string }) => ({
            name: String(st?.name || ''),
            setting: String(st?.setting || ''),
            mechanicTwist: String(st?.mechanicTwist || ''),
          }))
        : [],
      educationalHook: String(parsed.educationalHook || ''),
      targetAudience: String(parsed.targetAudience || ''),
    };

    let savedToArchive = false;
    if (fresh.status.connected && fresh.status.schemaReady) {
      const { accessToken, refreshToken } = readAuthCookies(req);
      const authResult = await ensureAuthSession(accessToken, refreshToken);
      if (authResult.session) {
        setAuthCookies(req, res, authResult.session);
        const saved = await saveConceptToSupabase(authResult.session.client, concept);
        savedToArchive = saved.ok;
        if (saved.ok) {
          scheduleBroadcast();
        }
      }
    }

    res.json({ ok: true, concept, savedToArchive });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '生成企劃時發生未預期的伺服器錯誤。';
    console.error('Gemini concept generation failed:', message);
    if (/PERMISSION_DENIED|API_KEY_INVALID|403/i.test(message)) {
      res.status(403).json({
        error: 'Gemini API 驗證失敗，請檢查環境設定中的 GEMINI_API_KEY。',
      });
      return;
    }
    if (/RESOURCE_EXHAUSTED|429/i.test(message)) {
      res.status(429).json({
        error: '已達 Gemini API 速率限制或配額上限，請稍候片刻再試。',
      });
      return;
    }
    res.status(502).json({ error: `無法生成角色企劃：${message}` });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SEGA CREATE LAB running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
