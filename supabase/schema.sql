-- ============================================================================
-- SEGA CREATE LAB — Concurrency-Safe & Hardened Supabase Schema + RLS
-- Independent educational concept (not affiliated with SEGA Corporation)
--
-- Security & concurrency highlights:
--   * Voters are identified strictly by Supabase Auth UUID (auth.uid()).
--     Works with Anonymous Sign-Ins, Google OAuth, or Email Sign-In.
--   * Least-privilege column grants on public.votes:
--       - authenticated can SELECT and INSERT.
--       - authenticated can ONLY UPDATE (option_id).
--       - id, user_id, category_id, created_at, updated_at cannot be modified
--         by clients (enforced by BOTH column-level GRANT and BEFORE UPDATE trigger).
--   * No user can overwrite, delete, or read another user's individual vote row.
--   * UNIQUE (user_id, category_id) prevents duplicate votes while allowing edits.
--   * No voter_label/display_name or user_id is exposed in any public RPC/view.
--     (get_recent_activity() has been removed completely.)
--   * Atomic MVCC trigger (refresh_vote_aggregates):
--       - Acquires the canonical root lock (voting_stats row id = 1 FOR UPDATE)
--         before mutating vote_totals or vote_participants to avoid AB/BA
--         deadlocks between aggregate tables on single-row and cross-user writes.
--       - Does NOT guarantee deadlock freedom for arbitrary multi-row batch
--         transactions (see note below). Multi-category votes from the same
--         user should be submitted sequentially, one category at a time.
--       - Tracks active votes per user in private table vote_participants
--         using INSERT ... ON CONFLICT DO UPDATE (never COUNT(DISTINCT) races).
--       - No-op UPDATEs (same option_id) return early without locking.
--   * Realtime broadcasts ONLY zero-PII aggregate tables (vote_totals,
--     voting_stats) — never raw public.votes or vote_participants rows.
--   * No service_role or secret keys are used in frontend code.
--
-- ============================================================================
-- [IMPORTANT] 全新資料庫初始化 vs. 既有舊資料遷移（執行前必讀）
-- ============================================================================
--
-- 注意：PostgreSQL 的 CREATE TABLE IF NOT EXISTS【只會在資料表不存在時建立】；
-- 若資料表已存在，它【不會】自動補齊缺少的欄位、修改型別/預設值，也不會補上
-- 缺少的約束條件（UNIQUE / FOREIGN KEY / CHECK）。因此，並非所有舊版資料庫都能
-- 直接重複執行這份檔案。
--
-- 【情境 A：全新資料庫初始化（Fresh Database Initialization）】
--   1. 直接在 Supabase Dashboard -> SQL Editor -> New Query 貼上並執行整份檔案。
--   2. 會建立所有資料表、8 個分類、48 個選項、RLS、Trigger、RPC、Realtime，並以
--      0 筆示範投票初始化 vote_totals（48 筆為 0）與 voting_stats（1 筆為 0）。
--   3. 最後的驗證查詢會回傳全部 PASS。
--
-- 【情境 B：已存在舊資料的資料庫遷移（Existing Database Migration）】
--   * 執行任何遷移前，請務必先備份資料庫（Supabase Backups 或匯出 CSV / pg_dump）。
--   * 本檔案【不會】執行 DROP TABLE、TRUNCATE 或 DELETE public.votes，不會清空既有投票。
--   * 若舊資料庫結構已與本版完全一致（欄位、型別、FK、UNIQUE、CHECK 皆相同）：
--       - 可安全重複執行本檔案（更新 function / trigger / grants / RLS 與檢查 Realtime）。
--       - 內建的 public.rebuild_vote_aggregates() 會依現有 public.votes 資料
--         重算 vote_totals、vote_participants 與 voting_stats，避免統計歸零或失真。
--   * 若舊資料庫結構與本版不同（例如缺乏 user_id、仍有 voter_id/voter_label、
--     concepts.created_by 仍為 NOT NULL、或 vote_participants 仍有指向 auth.users
--     的 FK ON DELETE CASCADE）：
--       - 請【勿】直接依賴 CREATE TABLE IF NOT EXISTS 執行覆蓋。
--       - 請先備份並透過獨立審核過的 ALTER TABLE 遷移腳本補齊欄位、型別與約束條件
--         （或先將舊表改名保留如 votes_legacy_backup），再套用本檔案並執行
--         SELECT * FROM public.rebuild_vote_aggregates();。
-- ============================================================================

-- Remove deprecated public activity RPC if an earlier draft was executed
drop function if exists public.get_recent_activity(integer);

-- 1. Voting Categories (public read-only)
create table if not exists public.voting_categories (
  id text primary key,
  label text not null,
  short_label text not null,
  description text not null,
  step_number text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 2. Voting Options (public read-only, composite unique key validates pairs)
create table if not exists public.voting_options (
  id text primary key,
  category_id text not null references public.voting_categories(id) on delete cascade,
  name text not null,
  short_desc text not null,
  swatch_hex text,
  accent_hex text,
  ai_hint text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint voting_options_category_id_id_unique unique (category_id, id)
);

-- 3. Individual Community Votes (strictly private per auth.uid())
create table if not exists public.votes (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id text not null,
  option_id text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint votes_unique_user_category unique (user_id, category_id),
  constraint votes_valid_category_option foreign key (category_id, option_id)
    references public.voting_options(category_id, id) on delete restrict
);

create index if not exists votes_category_option_idx
  on public.votes (category_id, option_id);
create index if not exists votes_user_id_idx
  on public.votes (user_id);
create index if not exists votes_updated_at_idx
  on public.votes (updated_at desc);

-- 4. Private Active Participant Counter (internal trigger-only, ZERO client access)
-- Note: Intentionally omits FK ON DELETE CASCADE from auth.users so that deleting
-- an auth user cascades through public.votes first, ensuring the AFTER DELETE
-- trigger decrements vote_totals, voting_stats, and prunes this row accurately.
create table if not exists public.vote_participants (
  user_id uuid primary key,
  active_votes integer not null default 0 check (active_votes >= 0)
);

-- 5. Public Aggregated Vote Counts (zero PII, maintained solely by atomic trigger)
create table if not exists public.vote_totals (
  category_id text not null,
  option_id text not null,
  vote_count integer not null default 0 check (vote_count >= 0),
  updated_at timestamptz not null default now(),
  primary key (category_id, option_id),
  constraint vote_totals_valid_option foreign key (category_id, option_id)
    references public.voting_options(category_id, id) on delete cascade
);

-- 6. Public Summary Stats (single row, zero PII, maintained solely by atomic trigger)
create table if not exists public.voting_stats (
  id smallint primary key default 1 check (id = 1),
  total_participants integer not null default 0 check (total_participants >= 0),
  total_votes integer not null default 0 check (total_votes >= 0),
  updated_at timestamptz not null default now()
);

-- 7. AI-Generated Character Profiles & Game Concepts Archive
create table if not exists public.concepts (
  id text primary key,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  source_mode text not null check (source_mode in ('community', 'custom')),
  creative_direction text not null default '' check (char_length(creative_direction) <= 320),
  selections jsonb not null,
  character_name text not null check (char_length(character_name) between 1 and 120),
  title_role text not null default '' check (char_length(title_role) <= 120),
  tagline text not null default '' check (char_length(tagline) <= 300),
  backstory text not null default '',
  appearance_summary text not null default '',
  personality_voice text not null default '',
  dialogue_lines jsonb not null default '[]'::jsonb,
  signature_ability_name text not null default '',
  signature_ability_mechanics text not null default '',
  game_title text not null check (char_length(game_title) between 1 and 140),
  genre text not null default '',
  elevator_pitch text not null default '',
  core_gameplay_loop jsonb not null default '[]'::jsonb,
  visual_direction text not null default '',
  audio_direction text not null default '',
  stages jsonb not null default '[]'::jsonb,
  educational_hook text not null default '',
  target_audience text not null default ''
);

create index if not exists concepts_created_at_idx
  on public.concepts (created_at desc);
create index if not exists concepts_created_by_idx
  on public.concepts (created_by);

-- ============================================================================
-- Seed Voting Categories & All 48 Original Options (NO sample votes seeded!)
-- ============================================================================
insert into public.voting_categories (id, label, short_label, description, step_number, sort_order) values
  ('type', 'Character Type', 'Type', 'Choose the core silhouette and origin for our community protagonist.', '01', 1),
  ('hairstyle', 'Hairstyle', 'Hairstyle', 'Shape the unmistakable head silhouette readable at 32 pixels wide.', '02', 2),
  ('hairColor', 'Hair Color', 'Color', 'Select the primary color anchor for our character palette.', '03', 3),
  ('eyes', 'Eyes', 'Eyes', 'Set the expression that carries every jump, victory, and dialog portrait.', '04', 4),
  ('clothing', 'Clothing', 'Clothing', 'Pick an iconic outfit that reads clearly from side-scrolling to 3D.', '05', 5),
  ('accessories', 'Accessories', 'Accessories', 'Add one signature prop that makes fans instantly draw the character.', '06', 6),
  ('abilities', 'Abilities', 'Abilities', 'Define the core gameplay hook that shapes every level mechanic.', '07', 7),
  ('personality', 'Personality', 'Personality', 'Give our hero a distinct voice that anchors story and marketing.', '08', 8)
on conflict (id) do update set
  label = excluded.label,
  short_label = excluded.short_label,
  description = excluded.description,
  step_number = excluded.step_number,
  sort_order = excluded.sort_order;

insert into public.voting_options (id, category_id, name, short_desc, swatch_hex, accent_hex, ai_hint, sort_order) values
  -- 01 Character Type
  ('sky_fox', 'type', 'Sky Fox Spirit', 'Agile winged-ear courier built for rooftop leaps.', '#0055D4', '#F59E0B', 'expressive fox-eared sky courier with agile platformer proportions', 1),
  ('clockwork_bot', 'type', 'Clockwork Bot', 'Friendly brass-and-ceramic prototype arcade droid.', '#475569', '#38BDF8', 'compact retro-futuristic clockwork robot mascot with warm expressive visor', 2),
  ('cyber_cat', 'type', 'Cyber Cat Runner', 'Sleek urban sprinter with bouncy pixel ear-tips.', '#0B192C', '#F97316', 'energetic stylized cat sprinter built for high-speed momentum games', 3),
  ('coastal_kid', 'type', 'Coastal Courier Kid', 'Spirited human inventor from a sunlit harbor town.', '#0284C7', '#FBBF24', 'optimistic young harbor-town human hero with lively cartoon silhouette', 4),
  ('reef_frog', 'type', 'Reef Explorer Frog', 'Acrobatic diver with high-jump spring legs.', '#0F7653', '#FDE047', 'charming acrobatic tree-frog explorer specializing in vertical bouncing', 5),
  ('synth_owl', 'type', 'Synth Owl Inventor', 'Gliding night-market mechanic with feathered cape.', '#334155', '#F59E0B', 'clever owl-inspired aviator inventor with layered geometric plumage', 6),
  -- 02 Hairstyle
  ('spiky_arcade', 'hairstyle', 'Spiky Arcade Cut', 'Swept-back kinetic tufts evoking classic speed sprites.', null, null, 'swept-back kinetic spiky hair tufts built to read clearly in motion', 1),
  ('twin_rockets', 'hairstyle', 'Twin Rocket Tails', 'High twin ponytails shaped like thruster fins.', null, null, 'energetic twin ponytails styled like retro rocket stabilizer fins', 2),
  ('wind_bob', 'hairstyle', 'Swept Wind Bob', 'Layered asymmetrical bob angled toward the breeze.', null, null, 'asymmetric breezy bob haircut giving a crisp modern arcade silhouette', 3),
  ('pixel_wave', 'hairstyle', 'Pixel Wave Crop', 'Short geometric bangs with stepped retro contour.', null, null, 'short stepped geometric crop with playful 16-bit inspired bangs', 4),
  ('braided_runner', 'hairstyle', 'Braided Runner Locks', 'Dynamic swept braid accented with clip bands.', null, null, 'athletic flowing braided hair tied back with bright utility bands', 5),
  ('gravity_mohawk', 'hairstyle', 'Gravity Crest', 'Compact upturned crest that pops above headwear.', null, null, 'bold compact upturned crest hairstyle with playful retro punk energy', 6),
  -- 03 Hair Color
  ('cobalt_blue', 'hairColor', 'Cobalt Arcade', 'High-contrast deep blue built for bright sky stages.', '#0055D4', '#60A5FA', 'vivid cobalt arcade blue hair with crisp sky-blue pixel highlights', 1),
  ('marigold_gold', 'hairColor', 'Marigold Gold', 'Warm sunrise amber that pops against slate backdrops.', '#D99000', '#FDE047', 'bright marigold gold hair catching warm sunlit highlights', 2),
  ('signal_crimson', 'hairColor', 'Signal Crimson', 'Punchy arcade cabinet red full of momentum.', '#BE123C', '#FB7185', 'energetic signal crimson red hair inspired by classic arcade buttons', 3),
  ('mint_circuit', 'hairColor', 'Mint Circuit', 'Fresh retro-hardware seafoam green.', '#0F766E', '#5EEAD4', 'crisp mint seafoam green hair echoing retro printed circuit boards', 4),
  ('chalk_silver', 'hairColor', 'Chalk Silver', 'Crisp off-white hair for bold outfit contrast.', '#94A3B8', '#F1F5F9', 'clean chalk-silver hair offering high contrast with navy gear', 5),
  ('midnight_plum', 'hairColor', 'Midnight Plum', 'Deep indigo-violet with playful twilight sheen.', '#4C1D95', '#A78BFA', 'deep midnight plum hair accented with subtle indigo highlights', 6),
  -- 04 Eyes
  ('determined_diamond', 'eyes', 'Determined Diamond', 'Sharp angular irises full of arcade focus.', '#0055D4', null, 'confident angular diamond-highlighted eyes beaming determination', 1),
  ('retro_visor', 'eyes', 'Retro Pixel Visor', 'Wide translucent LED visor showing crisp pixel pupils.', '#0EA5E9', null, 'sleek translucent pixel-matrix visor displaying expressive animated pupils', 2),
  ('amber_spark', 'eyes', 'Amber Spark', 'Warm golden eyes with bright starburst catchlights.', '#D99000', null, 'lively golden-amber eyes accented with retro starburst reflections', 3),
  ('playful_crescent', 'eyes', 'Playful Crescent', 'Upbeat grinning arcs brimming with mischievous charm.', '#0B192C', null, 'cheerful upturned crescent eyes full of upbeat arcade optimism', 4),
  ('calm_horizon', 'eyes', 'Calm Horizon', 'Half-lidded cool gaze suited for smooth strategists.', '#334155', null, 'composed horizontal-lidded eyes with cool tactical poise', 5),
  ('starlight_sharp', 'eyes', 'Starlight Keen', 'Wide observant eyes built for puzzle discovery.', '#0F7653', null, 'wide inquisitive emerald eyes sparkling with curiosity', 6),
  -- 05 Clothing
  ('tracksuit_bomber', 'clothing', 'Tracksuit Bomber', 'Two-tone varsity bomber jacket with athletic stripes.', '#0055D4', '#FFFFFF', 'two-tone cobalt and ivory retro bomber jacket with crisp stripe cuffs', 1),
  ('retro_racing', 'clothing', 'Retro Racing Suit', 'Zip-front pit-crew tunic with checkered trim.', '#BE123C', '#F8FAFC', 'classic arcade racing tunic featuring crisp checkered collar trim', 2),
  ('harbor_pilot', 'clothing', 'Harbor Pilot Jacket', 'Cropped aviator coat with warm gold buckles.', '#1E293B', '#D99000', 'cropped navy harbor pilot jacket accented with brass aviator clasps', 3),
  ('arcade_hoodie', 'clothing', 'Arcade Hoodie', 'Relaxed geometric pullover with pixel chevron.', '#0F766E', '#FDE047', 'cozy retro streetwear hoodie marked with a clean geometric chevron', 4),
  ('workshop_overalls', 'clothing', 'Workshop Overalls', 'Utility canvas straps packed with drafting tools.', '#334155', '#F59E0B', 'playful mechanic overalls equipped with bright pockets and tool loops', 5),
  ('windbreaker_poncho', 'clothing', 'Windbreaker Poncho', 'Billowing triangular cape built for gliding jumps.', '#0284C7', '#E0F2FE', 'layered geometric windbreaker poncho that billows dynamically mid-air', 6),
  -- 06 Accessories
  ('brass_goggles', 'accessories', 'Brass Headband Goggles', 'Chunky aviator goggles resting snugly on the brow.', '#D99000', null, 'oversized brass aviator goggles perched on the forehead', 1),
  ('ribbon_scarf', 'accessories', 'Ribbon Scarf', 'Trailing crimson scarf that tracks movement speed.', '#BE123C', null, 'long sweeping signal-crimson scarf trailing like a speed indicator', 2),
  ('hover_headphones', 'accessories', 'Hover Headphones', 'Cushy studio cans tuned for chiptune beats.', '#0055D4', null, 'retro-modern over-ear wireless studio headphones with glowing trim', 3),
  ('messenger_satchel', 'accessories', 'Mini Messenger Satchel', 'Crossbody leather pouch holding cartridge chips.', '#78350F', null, 'compact crossbody courier satchel stocked with blank data cartridges', 4),
  ('utility_wristband', 'accessories', 'Chrono Wristband', 'Chunky pixel watch projecting jump timing cues.', '#0F7653', null, 'chunky retro digital wristband gadget displaying crisp stamina bars', 5),
  ('pixel_clip', 'accessories', 'Pixel Star Clip', 'Crisp stepped gold hairpin with retro sparkle.', '#EAB308', null, 'minimalist stepped 8-bit star hair clip gleaming near the fringe', 6),
  -- 07 Abilities
  ('dash_bounce', 'abilities', 'Dash-Bounce Boost', 'Chain mid-air dashes off bumpers and walls for speed.', '#0055D4', null, 'kinetic dash-bounce momentum chains rebounding off terrain and bumpers', 1),
  ('soundwave_grapple', 'abilities', 'Soundwave Grapple', 'Latch onto floating speakers using rhythmic arcs.', '#0EA5E9', null, 'musical soundwave tether swinging across floating rhythm anchors', 2),
  ('time_rewind', 'abilities', 'Time-Rewind Hop', 'Rewind two seconds of movement to crack tough jumps.', '#D99000', null, 'brief two-second temporal rewind loop letting players chain clever puzzles', 3),
  ('rhythm_overdrive', 'abilities', 'Rhythm Overdrive', 'Hit moves on the beat to widen combos and unlock paths.', '#BE123C', null, 'beat-synced combo overdrive amplifying jumps and opening harmonic doors', 4),
  ('prism_glide', 'abilities', 'Prism Glide', 'Deploy geometric wings to ride coastal updrafts.', '#0F7653', null, 'faceted translucent prism wing-glide surfing vertical wind currents', 5),
  ('magnet_pull', 'abilities', 'Magnet Ring Pull', 'Attract loose tokens and metal platforms on command.', '#475569', null, 'dual-polarity magnetic pulse pulling collectible tokens and shifting steel bridges', 6),
  -- 08 Personality
  ('curious_tinkerer', 'personality', 'Curious Tinkerer', 'Never meets a broken arcade board they will not fix.', null, null, 'warm, inventive tinkerer who gets excited repairing forgotten machines', 1),
  ('bold_optimist', 'personality', 'Bold Optimist', 'Rushes into trouble with a grin and a backup plan.', null, null, 'fearless upbeat optimist cheering teammates on through tough levels', 2),
  ('cool_strategist', 'personality', 'Cool Strategist', 'Measures every shortcut before making a clean break.', null, null, 'calm clever strategist spotting efficient routes with dry humor', 3),
  ('cheeky_prankster', 'personality', 'Cheeky Prankster', 'Loves playful shortcuts, high scores, and teasing rivals.', null, null, 'playful rule-bending prankster with snappy banter and big charm', 4),
  ('loyal_protector', 'personality', 'Loyal Protector', 'Stands firm so every friend reaches the finish line.', null, null, 'dependable big-hearted defender driven to help every town resident', 5),
  ('dreamy_explorer', 'personality', 'Dreamy Explorer', 'Follows star maps and hidden melodies off the beaten path.', null, null, 'imaginative wanderer drawn to secret horizon landmarks and folklore', 6)
on conflict (id) do update set
  category_id = excluded.category_id,
  name = excluded.name,
  short_desc = excluded.short_desc,
  swatch_hex = excluded.swatch_hex,
  accent_hex = excluded.accent_hex,
  ai_hint = excluded.ai_hint,
  sort_order = excluded.sort_order;

-- Ensure initial rows exist (never overwrites non-zero existing counts)
insert into public.vote_totals (category_id, option_id, vote_count)
select category_id, id, 0
from public.voting_options
on conflict (category_id, option_id) do nothing;

insert into public.voting_stats (id, total_participants, total_votes)
values (1, 0, 0)
on conflict (id) do nothing;

-- ============================================================================
-- Triggers: Immutability & Atomic Aggregate Maintenance
-- ============================================================================

-- Prevent changing id, user_id, category_id, or created_at on UPDATE
create or replace function public.enforce_vote_immutability()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id is distinct from old.id then
    raise exception 'Cannot change vote id (id is immutable).';
  end if;
  if new.user_id is distinct from old.user_id then
    raise exception 'Cannot change vote ownership (user_id is immutable).';
  end if;
  if new.category_id is distinct from old.category_id then
    raise exception 'Cannot move an existing vote to a different category.';
  end if;
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_votes_immutable_keys on public.votes;
create trigger trg_votes_immutable_keys
  before update on public.votes
  for each row
  execute function public.enforce_vote_immutability();

-- Atomic delta-based aggregate maintenance:
--   1. Fast-path return on no-op UPDATE (same option_id).
--   2. Acquires the single canonical root lock FIRST:
--        voting_stats (id = 1) FOR UPDATE
--      This avoids AB/BA deadlocks between vote_totals, vote_participants, and
--      voting_stats for single-row operations and cross-user aggregate writes.
--   3. Maintains vote_totals via atomic ±1 deltas (with sorted option_id
--      lock order on UPDATE as defense-in-depth).
--   4. Maintains private vote_participants.active_votes atomically via
--      INSERT ... ON CONFLICT DO UPDATE (never COUNT(DISTINCT) snapshots).
--   IMPORTANT deadlock limitation:
--      PostgreSQL acquires row locks on public.votes BEFORE this AFTER trigger
--      fires. Therefore, this trigger CANNOT guarantee zero deadlocks for
--      arbitrary multi-row batch transactions (or conflicting multi-row deletes).
--      Multi-category votes for the same user should be submitted sequentially,
--      one category at a time (e.g., ordered by category_id), with brief retry
--      backoff if SQLSTATE 40P01 ever occurs.
create or replace function public.refresh_vote_aggregates()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_is_new_participant boolean := false;
  v_remaining_votes integer := 0;
  v_removed_participant boolean := false;
begin
  -- Fast-path: no-op UPDATE where option_id did not change
  if tg_op = 'UPDATE' and old.option_id is not distinct from new.option_id then
    return new;
  end if;

  -- Canonical root lock (eliminates AB/BA deadlocks across all aggregate tables)
  insert into public.voting_stats (id, total_participants, total_votes, updated_at)
  values (1, 0, 0, now())
  on conflict (id) do nothing;

  perform 1
  from public.voting_stats
  where id = 1
  for update;

  if tg_op = 'INSERT' then
    -- 1. Atomically increment option count
    insert into public.vote_totals (category_id, option_id, vote_count, updated_at)
    values (new.category_id, new.option_id, 1, now())
    on conflict (category_id, option_id) do update
      set vote_count = public.vote_totals.vote_count + 1,
          updated_at = now();

    -- 2. Atomically increment user's active vote counter
    insert into public.vote_participants (user_id, active_votes)
    values (new.user_id, 1)
    on conflict (user_id) do update
      set active_votes = public.vote_participants.active_votes + 1
    returning (active_votes = 1) into v_is_new_participant;

    -- 3. Atomically increment global stats (row already locked FOR UPDATE)
    update public.voting_stats
    set total_votes = total_votes + 1,
        total_participants = total_participants
          + case when v_is_new_participant then 1 else 0 end,
        updated_at = now()
    where id = 1;

    return new;
  end if;

  if tg_op = 'UPDATE' then
    -- Defense-in-depth: acquire vote_totals locks in sorted option_id order
    if old.option_id < new.option_id then
      update public.vote_totals
      set vote_count = greatest(vote_count - 1, 0),
          updated_at = now()
      where category_id = old.category_id
        and option_id = old.option_id;

      insert into public.vote_totals (category_id, option_id, vote_count, updated_at)
      values (new.category_id, new.option_id, 1, now())
      on conflict (category_id, option_id) do update
        set vote_count = public.vote_totals.vote_count + 1,
            updated_at = now();
    else
      insert into public.vote_totals (category_id, option_id, vote_count, updated_at)
      values (new.category_id, new.option_id, 1, now())
      on conflict (category_id, option_id) do update
        set vote_count = public.vote_totals.vote_count + 1,
            updated_at = now();

      update public.vote_totals
      set vote_count = greatest(vote_count - 1, 0),
          updated_at = now()
      where category_id = old.category_id
        and option_id = old.option_id;
    end if;

    -- Touch updated_at so Realtime subscribers know aggregate totals shifted
    update public.voting_stats
    set updated_at = now()
    where id = 1;

    -- user_id and category_id are immutable; total_votes & total_participants unchanged
    return new;
  end if;

  -- tg_op = 'DELETE'
  -- 1. Atomically decrement option count
  update public.vote_totals
  set vote_count = greatest(vote_count - 1, 0),
      updated_at = now()
  where category_id = old.category_id
    and option_id = old.option_id;

  -- 2. Atomically decrement user's active vote counter and prune row at 0
  update public.vote_participants
  set active_votes = greatest(active_votes - 1, 0)
  where user_id = old.user_id
  returning active_votes into v_remaining_votes;

  if found and v_remaining_votes = 0 then
    delete from public.vote_participants
    where user_id = old.user_id
      and active_votes = 0;
    v_removed_participant := true;
  end if;

  -- 3. Atomically decrement global stats (row already locked FOR UPDATE)
  update public.voting_stats
  set total_votes = greatest(total_votes - 1, 0),
      total_participants = greatest(
        total_participants - case when v_removed_participant then 1 else 0 end,
        0
      ),
      updated_at = now()
  where id = 1;

  return old;
end;
$$;

drop trigger if exists trg_votes_refresh_aggregates on public.votes;
create trigger trg_votes_refresh_aggregates
  after insert or update or delete on public.votes
  for each row
  execute function public.refresh_vote_aggregates();

-- ============================================================================
-- Consistency Rebuild Procedure
-- Recomputes vote_totals, vote_participants, and voting_stats from public.votes
-- without deleting or altering any row in public.votes.
--
-- Lock order (matches refresh_vote_aggregates() strictly):
--   1. public.votes            (SHARE ROW EXCLUSIVE — blocks concurrent DML &
--                               other rebuild calls while allowing SELECTs)
--   2. public.voting_stats     (EXCLUSIVE)
--   3. public.vote_totals      (EXCLUSIVE)
--   4. public.vote_participants(EXCLUSIVE)
--
-- Fresh DB vs. Maintenance Window:
--   * Fresh DB initialization: runs automatically below with 0 rows in votes.
--   * Existing DB maintenance: run manually during a low-traffic window
--     (SELECT * FROM public.rebuild_vote_aggregates();). lock_timeout='5s'
--     prevents blocking live traffic indefinitely if a lock cannot be acquired.
-- ============================================================================
create or replace function public.rebuild_vote_aggregates()
returns table (
  total_participants integer,
  total_votes integer,
  total_option_rows integer,
  rebuilt_at timestamptz
)
language plpgsql
security definer
set search_path = ''
set lock_timeout = '5s'
as $$
declare
  v_participants integer := 0;
  v_votes integer := 0;
  v_option_rows integer := 0;
  v_now timestamptz := now();
begin
  -- Strict ordered locking matching refresh_vote_aggregates():
  -- votes -> voting_stats -> vote_totals -> vote_participants
  lock table public.votes in share row exclusive mode;
  lock table public.voting_stats in exclusive mode;
  lock table public.vote_totals in exclusive mode;
  lock table public.vote_participants in exclusive mode;

  -- 1. Rebuild vote_totals via diff upsert (gentle on Realtime, keeps all 48 options)
  insert into public.vote_totals (category_id, option_id, vote_count, updated_at)
  select
    vo.category_id,
    vo.id,
    coalesce(agg.cnt, 0)::integer,
    v_now
  from public.voting_options vo
  left join (
    select v.category_id, v.option_id, count(*)::integer as cnt
    from public.votes v
    group by v.category_id, v.option_id
  ) agg on agg.category_id = vo.category_id and agg.option_id = vo.id
  on conflict (category_id, option_id) do update
    set vote_count = excluded.vote_count,
        updated_at = excluded.updated_at
  where public.vote_totals.vote_count is distinct from excluded.vote_count;

  delete from public.vote_totals vt
  where not exists (
    select 1 from public.voting_options vo
    where vo.category_id = vt.category_id
      and vo.id = vt.option_id
  );

  -- 2. Rebuild private vote_participants via diff upsert + prune stale rows only
  insert into public.vote_participants (user_id, active_votes)
  select v.user_id, count(*)::integer
  from public.votes v
  group by v.user_id
  having count(*) > 0
  on conflict (user_id) do update
    set active_votes = excluded.active_votes
  where public.vote_participants.active_votes is distinct from excluded.active_votes;

  delete from public.vote_participants vp
  where not exists (
    select 1 from public.votes v
    where v.user_id = vp.user_id
  );

  -- 3. Rebuild single-row voting_stats summary
  select count(*)::integer into v_participants from public.vote_participants;
  select count(*)::integer into v_votes from public.votes;
  select count(*)::integer into v_option_rows from public.vote_totals;

  insert into public.voting_stats (id, total_participants, total_votes, updated_at)
  values (1, v_participants, v_votes, v_now)
  on conflict (id) do update
    set total_participants = excluded.total_participants,
        total_votes = excluded.total_votes,
        updated_at = excluded.updated_at
  where public.voting_stats.total_participants is distinct from excluded.total_participants
     or public.voting_stats.total_votes is distinct from excluded.total_votes;

  return query select v_participants, v_votes, v_option_rows, v_now;
end;
$$;

-- Automatically reconcile aggregates against any existing public.votes rows
-- (On a fresh DB, sets 48 zero rows and voting_stats = (0, 0).
--  On an existing DB, restores exact totals from existing votes.)
select * from public.rebuild_vote_aggregates();

-- ============================================================================
-- Safe Public Read Functions, Vote Write Helper & Views (ZERO PII exposed)
-- ============================================================================

-- Atomic single-category vote helper (SECURITY INVOKER — full RLS enforced).
-- Why this helper exists:
--   Because authenticated ONLY has GRANT UPDATE (option_id) on public.votes,
--   PostgREST's .from('votes').upsert({ user_id, category_id, option_id })
--   would fail with 42501 (it emits DO UPDATE SET for all payload columns).
--   This function updates ONLY option_id on conflict while enforcing auth.uid()
--   and all RLS policies strictly as the caller (no privilege escalation).
create or replace function public.cast_vote(
  p_category_id text,
  p_option_id text
)
returns table (
  category_id text,
  option_id text,
  updated_at timestamptz
)
language plpgsql
security invoker
set search_path = ''
as $$
#variable_conflict use_column
begin
  if auth.uid() is null then
    raise exception 'Authentication required to vote.' using errcode = '42501';
  end if;

  return query
  insert into public.votes as v (user_id, category_id, option_id)
  values (auth.uid(), p_category_id, p_option_id)
  on conflict on constraint votes_unique_user_category
  do update set option_id = excluded.option_id
  returning v.category_id, v.option_id, v.updated_at;
end;
$$;

-- Aggregated counts and percentages for all 48 options
create or replace function public.get_vote_results()
returns table (
  category_id text,
  option_id text,
  option_name text,
  vote_count integer,
  category_total integer,
  percentage numeric(5, 1)
)
language sql
stable
security definer
set search_path = ''
as $$
  with totals as (
    select
      vt.category_id,
      sum(vt.vote_count)::integer as cat_total
    from public.vote_totals vt
    group by vt.category_id
  )
  select
    vo.category_id,
    vo.id as option_id,
    vo.name as option_name,
    coalesce(vt.vote_count, 0) as vote_count,
    coalesce(t.cat_total, 0) as category_total,
    case
      when coalesce(t.cat_total, 0) = 0 then 0.0
      else round((coalesce(vt.vote_count, 0)::numeric * 100.0) / t.cat_total, 1)
    end as percentage
  from public.voting_options vo
  join public.voting_categories vc on vc.id = vo.category_id
  left join public.vote_totals vt
    on vt.category_id = vo.category_id and vt.option_id = vo.id
  left join totals t on t.category_id = vo.category_id
  order by vc.sort_order asc, vo.sort_order asc;
$$;

-- Global participation summary (integer totals only, zero identifiers)
create or replace function public.get_voting_summary()
returns table (
  total_participants integer,
  total_votes integer,
  last_updated timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    s.total_participants,
    s.total_votes,
    s.updated_at as last_updated
  from public.voting_stats s
  where s.id = 1;
$$;

-- Public concepts view omitting created_by UUID so author identifiers stay private
create or replace view public.public_concepts
with (security_invoker = false) as
  select
    id,
    created_at,
    source_mode,
    creative_direction,
    selections,
    character_name,
    title_role,
    tagline,
    backstory,
    appearance_summary,
    personality_voice,
    dialogue_lines,
    signature_ability_name,
    signature_ability_mechanics,
    game_title,
    genre,
    elevator_pitch,
    core_gameplay_loop,
    visual_direction,
    audio_direction,
    stages,
    educational_hook,
    target_audience
  from public.concepts
  order by created_at desc;

-- ============================================================================
-- Least-Privilege Grants & Row Level Security (RLS)
-- ============================================================================

-- Revoke broad default privileges on all tables
revoke all on public.votes from anon, authenticated, public;
revoke all on public.vote_participants from anon, authenticated, public;
revoke all on public.vote_totals from anon, authenticated, public;
revoke all on public.voting_stats from anon, authenticated, public;
revoke all on public.voting_categories from anon, authenticated, public;
revoke all on public.voting_options from anon, authenticated, public;
revoke all on public.concepts from anon, authenticated, public;

-- Re-grant strictly minimum required privileges
grant select on public.voting_categories to anon, authenticated;
grant select on public.voting_options to anon, authenticated;
grant select on public.vote_totals to anon, authenticated;
grant select on public.voting_stats to anon, authenticated;

-- votes: authenticated users only (supports Anonymous Auth, Google, or Email)
-- Column-level least privilege:
--   * SELECT, INSERT on public.votes
--   * UPDATE strictly ONLY on (option_id) — id, user_id, category_id, created_at,
--     and updated_at cannot be modified by clients.
--   * No DELETE grant; RLS strictly enforces auth.uid() = user_id.
grant select, insert on public.votes to authenticated;
grant update (option_id) on public.votes to authenticated;

-- concepts: authenticated users can append & read their own rows (for INSERT ... RETURNING);
-- full community archive (without created_by UUID) is exposed publicly via public_concepts view
grant select, insert on public.concepts to authenticated;
revoke all on public.public_concepts from public, anon, authenticated;
grant select on public.public_concepts to anon, authenticated;

-- Atomic single-category vote RPC (SECURITY INVOKER; authenticated only)
revoke all on function public.cast_vote(text, text) from public, anon;
grant execute on function public.cast_vote(text, text) to authenticated;

-- Public read-only RPC functions (results & summary totals only)
revoke all on function public.get_vote_results() from public;
grant execute on function public.get_vote_results() to anon, authenticated;

revoke all on function public.get_voting_summary() from public;
grant execute on function public.get_voting_summary() to anon, authenticated;

-- Prevent clients from invoking internal trigger & maintenance functions directly
revoke all on function public.enforce_vote_immutability() from public, anon, authenticated;
revoke all on function public.refresh_vote_aggregates() from public, anon, authenticated;
revoke all on function public.rebuild_vote_aggregates() from public, anon, authenticated;

-- Enable RLS on every table
alter table public.voting_categories enable row level security;
alter table public.voting_options enable row level security;
alter table public.votes enable row level security;
alter table public.vote_participants enable row level security;
alter table public.vote_totals enable row level security;
alter table public.voting_stats enable row level security;
alter table public.concepts enable row level security;

-- voting_categories: public read-only
drop policy if exists "categories_public_read" on public.voting_categories;
create policy "categories_public_read"
  on public.voting_categories for select
  to anon, authenticated
  using (true);

-- voting_options: public read-only
drop policy if exists "options_public_read" on public.voting_options;
create policy "options_public_read"
  on public.voting_options for select
  to anon, authenticated
  using (true);

-- vote_totals: public read-only (zero PII; writes only via SECURITY DEFINER trigger)
drop policy if exists "vote_totals_public_read" on public.vote_totals;
create policy "vote_totals_public_read"
  on public.vote_totals for select
  to anon, authenticated
  using (true);

-- voting_stats: public read-only (zero PII; writes only via SECURITY DEFINER trigger)
drop policy if exists "voting_stats_public_read" on public.voting_stats;
create policy "voting_stats_public_read"
  on public.voting_stats for select
  to anon, authenticated
  using (true);

-- vote_participants: intentionally NO policies (internal trigger-only table)

-- votes: strictly scoped to auth.uid() = user_id (no anon access, no DELETE)
drop policy if exists "votes_public_read" on public.votes;
drop policy if exists "votes_insert_valid" on public.votes;
drop policy if exists "votes_update_valid" on public.votes;

drop policy if exists "votes_select_own" on public.votes;
create policy "votes_select_own"
  on public.votes for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "votes_insert_own" on public.votes;
create policy "votes_insert_own"
  on public.votes for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.voting_options vo
      where vo.category_id = votes.category_id
        and vo.id = votes.option_id
    )
  );

drop policy if exists "votes_update_own" on public.votes;
create policy "votes_update_own"
  on public.votes for update
  to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.voting_options vo
      where vo.category_id = votes.category_id
        and vo.id = votes.option_id
    )
  );

-- concepts: append-only for authenticated authors; read own rows directly if needed,
-- full community archive (without created_by UUID) exposed via public_concepts view
drop policy if exists "concepts_public_read" on public.concepts;
drop policy if exists "concepts_insert_valid" on public.concepts;

drop policy if exists "concepts_select_own" on public.concepts;
create policy "concepts_select_own"
  on public.concepts for select
  to authenticated
  using (auth.uid() = created_by);

drop policy if exists "concepts_insert_own" on public.concepts;
create policy "concepts_insert_own"
  on public.concepts for insert
  to authenticated
  with check (
    auth.uid() = created_by
    and source_mode in ('community', 'custom')
    and char_length(creative_direction) <= 320
    and char_length(character_name) between 1 and 120
    and char_length(game_title) between 1 and 140
  );

-- ============================================================================
-- Supabase Realtime Replication (Idempotent)
-- Publishes ONLY zero-PII aggregate tables (vote_totals, voting_stats).
-- Never publishes raw public.votes or public.vote_participants rows.
-- ============================================================================
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'vote_totals'
    ) then
      alter publication supabase_realtime add table public.vote_totals;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'voting_stats'
    ) then
      alter publication supabase_realtime add table public.voting_stats;
    end if;
  end if;
end $$;

-- ============================================================================
-- Read-Only Post-Run Verification Checklist
-- Returns one PASS/FAIL row per check after execution in Supabase SQL Editor.
-- ============================================================================
with actual_option_counts as (
  select vo.category_id, vo.id as option_id, count(v.id)::integer as cnt
  from public.voting_options vo
  left join public.votes v
    on v.category_id = vo.category_id and v.option_id = vo.id
  group by vo.category_id, vo.id
),
actual_user_counts as (
  select user_id, count(*)::integer as cnt
  from public.votes
  group by user_id
),
checks as (
  select
    1 as sort_order,
    'voting_categories count' as check_name,
    '8' as expected,
    (select count(*)::text from public.voting_categories) as actual,
    (select count(*) = 8 from public.voting_categories) as passed

  union all
  select
    2,
    'voting_options count',
    '48',
    (select count(*)::text from public.voting_options),
    (select count(*) = 48 from public.voting_options)

  union all
  select
    3,
    'vote_totals row count',
    '48',
    (select count(*)::text from public.vote_totals),
    (select count(*) = 48 from public.vote_totals)

  union all
  select
    4,
    'voting_stats single row (id = 1)',
    '1 (id=1)',
    (select count(*)::text || case when bool_and(id = 1) then ' (id=1)' else ' (invalid id)' end from public.voting_stats),
    (select count(*) = 1 and coalesce(bool_and(id = 1), false) from public.voting_stats)

  union all
  select
    5,
    'total_votes matches votes & vote_totals',
    (select count(*)::text from public.votes),
    'stats=' || coalesce((select total_votes::text from public.voting_stats where id = 1), 'MISSING')
      || ', totals_sum=' || coalesce((select sum(vote_count)::text from public.vote_totals), '0'),
    (
      coalesce((select total_votes from public.voting_stats where id = 1), -1)
        = (select count(*)::integer from public.votes)
      and coalesce((select sum(vote_count)::integer from public.vote_totals), 0)
        = (select count(*)::integer from public.votes)
    )

  union all
  select
    6,
    'total_participants matches distinct users',
    (select count(distinct user_id)::text from public.votes),
    'stats=' || coalesce((select total_participants::text from public.voting_stats where id = 1), 'MISSING')
      || ', participants_rows=' || (select count(*)::text from public.vote_participants),
    (
      coalesce((select total_participants from public.voting_stats where id = 1), -1)
        = (select count(distinct user_id)::integer from public.votes)
      and (select count(*)::integer from public.vote_participants)
        = (select count(distinct user_id)::integer from public.votes)
    )

  union all
  select
    7,
    'per-option vote_totals mismatches',
    '0',
    (
      select count(*)::text
      from actual_option_counts a
      full outer join public.vote_totals vt
        on vt.category_id = a.category_id and vt.option_id = a.option_id
      where coalesce(vt.vote_count, -1) is distinct from coalesce(a.cnt, -1)
    ),
    not exists (
      select 1
      from actual_option_counts a
      full outer join public.vote_totals vt
        on vt.category_id = a.category_id and vt.option_id = a.option_id
      where coalesce(vt.vote_count, -1) is distinct from coalesce(a.cnt, -1)
    )

  union all
  select
    8,
    'per-user vote_participants mismatches',
    '0',
    (
      select count(*)::text
      from actual_user_counts a
      full outer join public.vote_participants vp
        on vp.user_id = a.user_id
      where coalesce(vp.active_votes, -1) is distinct from coalesce(a.cnt, -1)
    ),
    not exists (
      select 1
      from actual_user_counts a
      full outer join public.vote_participants vp
        on vp.user_id = a.user_id
      where coalesce(vp.active_votes, -1) is distinct from coalesce(a.cnt, -1)
    )

  union all
  select
    9,
    'Realtime publishes vote_totals & voting_stats only (not votes/participants)',
    'vote_totals, voting_stats',
    coalesce(
      (
        select string_agg(tablename, ', ' order by tablename)
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename in ('vote_totals', 'voting_stats', 'votes', 'vote_participants')
      ),
      'NONE'
    ),
    (
      exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = 'vote_totals'
      )
      and exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = 'voting_stats'
      )
      and not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename in ('votes', 'vote_participants')
      )
    )

  union all
  select
    10,
    'deprecated get_recent_activity() removed',
    '0',
    (
      select count(*)::text
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public'
        and p.proname = 'get_recent_activity'
    ),
    not exists (
      select 1
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public'
        and p.proname = 'get_recent_activity'
    )

  union all
  select
    11,
    'votes UPDATE grant restricted to option_id only',
    'option_id',
    coalesce(
      (
        select string_agg(column_name, ', ' order by column_name)
        from information_schema.column_privileges
        where table_schema = 'public'
          and table_name = 'votes'
          and grantee = 'authenticated'
          and privilege_type = 'UPDATE'
      ),
      'NONE'
    ),
    (
      not exists (
        select 1
        from information_schema.table_privileges
        where table_schema = 'public'
          and table_name = 'votes'
          and grantee = 'authenticated'
          and privilege_type = 'UPDATE'
      )
      and coalesce(
        (
          select string_agg(column_name, ', ' order by column_name)
          from information_schema.column_privileges
          where table_schema = 'public'
            and table_name = 'votes'
            and grantee = 'authenticated'
            and privilege_type = 'UPDATE'
        ),
        'NONE'
      ) = 'option_id'
    )

  union all
  select
    12,
    'anon cannot SELECT public.votes',
    'false',
    has_table_privilege('anon', 'public.votes', 'SELECT')::text,
    not has_table_privilege('anon', 'public.votes', 'SELECT')

  union all
  select
    13,
    'authenticated cannot DELETE public.votes',
    'false',
    has_table_privilege('authenticated', 'public.votes', 'DELETE')::text,
    not has_table_privilege('authenticated', 'public.votes', 'DELETE')

  union all
  select
    14,
    'anon cannot EXECUTE cast_vote() / authenticated can',
    'anon=false, authenticated=true',
    'anon=' || has_function_privilege('anon', 'public.cast_vote(text, text)', 'EXECUTE')::text
      || ', authenticated=' || has_function_privilege('authenticated', 'public.cast_vote(text, text)', 'EXECUTE')::text,
    (
      not has_function_privilege('anon', 'public.cast_vote(text, text)', 'EXECUTE')
      and has_function_privilege('authenticated', 'public.cast_vote(text, text)', 'EXECUTE')
    )

  union all
  select
    15,
    'anon & authenticated have ZERO privileges on vote_participants',
    'false',
    (
      has_table_privilege('anon', 'public.vote_participants', 'SELECT')
      or has_table_privilege('anon', 'public.vote_participants', 'INSERT')
      or has_table_privilege('anon', 'public.vote_participants', 'UPDATE')
      or has_table_privilege('anon', 'public.vote_participants', 'DELETE')
      or has_table_privilege('authenticated', 'public.vote_participants', 'SELECT')
      or has_table_privilege('authenticated', 'public.vote_participants', 'INSERT')
      or has_table_privilege('authenticated', 'public.vote_participants', 'UPDATE')
      or has_table_privilege('authenticated', 'public.vote_participants', 'DELETE')
    )::text,
    not (
      has_table_privilege('anon', 'public.vote_participants', 'SELECT')
      or has_table_privilege('anon', 'public.vote_participants', 'INSERT')
      or has_table_privilege('anon', 'public.vote_participants', 'UPDATE')
      or has_table_privilege('anon', 'public.vote_participants', 'DELETE')
      or has_table_privilege('authenticated', 'public.vote_participants', 'SELECT')
      or has_table_privilege('authenticated', 'public.vote_participants', 'INSERT')
      or has_table_privilege('authenticated', 'public.vote_participants', 'UPDATE')
      or has_table_privilege('authenticated', 'public.vote_participants', 'DELETE')
    )

  union all
  select
    16,
    'all SECURITY DEFINER functions pin search_path=''''',
    '0 unpinned',
    (
      select count(*)::text || ' unpinned'
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public'
        and p.prosecdef = true
        and not exists (
          select 1
          from unnest(coalesce(p.proconfig, array[]::text[])) cfg
          where cfg in ('search_path=""', 'search_path=''''', 'search_path=')
        )
    ),
    not exists (
      select 1
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public'
        and p.prosecdef = true
        and not exists (
          select 1
          from unnest(coalesce(p.proconfig, array[]::text[])) cfg
          where cfg in ('search_path=""', 'search_path=''''', 'search_path=')
        )
    )

  union all
  select
    17,
    'public_concepts view omits created_by PII column',
    'false',
    exists (
      select 1
      from information_schema.columns
      where table_schema = 'public'
        and table_name = 'public_concepts'
        and column_name = 'created_by'
    )::text,
    not exists (
      select 1
      from information_schema.columns
      where table_schema = 'public'
        and table_name = 'public_concepts'
        and column_name = 'created_by'
    )
)
select
  check_name,
  expected,
  actual,
  case when passed then 'PASS' else 'FAIL' end as status
from checks
order by sort_order;
