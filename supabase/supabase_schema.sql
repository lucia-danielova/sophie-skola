-- EduCraft – schéma databázy pre Supabase (PostgreSQL)
-- Spusti celý súbor v Supabase Dashboard > SQL Editor.
-- Skript je idempotentný: opakované spustenie nezmaže dáta.
--
-- Bezpečnostný model:
--   * Každá tabuľka má zapnuté RLS. Rola anon nemá prístup k ničomu.
--   * Člen aplikácie = prihlásený používateľ, ktorý má riadok v public.profiles.
--     Účet bez profilu (napr. cudzia registrácia) nevidí žiadne dáta.
--   * Zápis školských dát (predmety, rozvrh, levely, známky, obchod) má iba admin.
--   * XP, Emeraldy, srdiečka a odomykanie levelov sa menia iba cez RPC funkcie
--     nižšie, nikdy priamym UPDATE z prehliadača hráča.
--   * Výsledky hier zapisuje iba server (service_role) po overení odpovedí.
--     Skóre zaslané prehliadačom nie je dôveryhodný výsledok.
--   * Kľúč Gemini API je v neverejnej schéme app_private a prečíta ho iba
--     Edge Function so service_role kľúčom.

begin;

-- ---------------------------------------------------------------------------
-- 0. Interná schéma (nie je vystavená cez Data API)
-- ---------------------------------------------------------------------------
create schema if not exists app_private;
revoke all on schema app_private from public;
revoke all on schema app_private from anon;
grant usage on schema app_private to authenticated, service_role;

create or replace function app_private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function app_private.today_local()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Europe/Bratislava')::date;
$$;

-- Celkové XP potrebné na level L = 50 * L * (L - 1): L2 = 100, L3 = 300, L4 = 600, L5 = 1000.
create or replace function app_private.level_for_xp(p_xp integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select greatest(1, floor((1 + sqrt(1 + 0.08 * greatest(coalesce(p_xp, 0), 0)::numeric)) / 2)::integer);
$$;

-- ---------------------------------------------------------------------------
-- 1. profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'student' check (role in ('admin', 'student')),
  display_name text not null default 'Hráč' check (char_length(display_name) between 1 and 40),
  xp integer not null default 0 check (xp >= 0),
  level integer not null default 1 check (level >= 1),
  emeralds integer not null default 0 check (emeralds >= 0),
  hp smallint not null default 3 check (hp between 0 and 3),
  streak_days integer not null default 0 check (streak_days >= 0),
  last_active_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Školské osobné údaje sú šifrované v prehliadači ešte pred uložením.
-- Rodič spravuje jediný profil žiačky; žiačka ho môže čítať, nie prepísať.
create table if not exists public.private_profiles (
  student_id uuid primary key references public.profiles (id) on delete cascade,
  version smallint not null default 1 check (version = 1),
  kdf_iterations integer not null check (kdf_iterations = 600000),
  salt text not null check (salt ~ '^[A-Za-z0-9_-]{22}$'),
  iv text not null check (iv ~ '^[A-Za-z0-9_-]{16}$'),
  ciphertext text not null check (char_length(ciphertext) between 24 and 5600000),
  updated_at timestamptz not null default now()
);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function app_private.set_updated_at();

drop trigger if exists private_profiles_set_updated_at on public.private_profiles;
create trigger private_profiles_set_updated_at
  before update on public.private_profiles
  for each row execute function app_private.set_updated_at();

-- Pomocné funkcie pre RLS. SECURITY DEFINER obchádza RLS na profiles,
-- takže politiky sa nezacyklia.
create or replace function app_private.is_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p where p.id = (select auth.uid())
  );
$$;

create or replace function app_private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

revoke all on function app_private.set_updated_at() from public, anon;
revoke all on function app_private.today_local() from public, anon;
revoke all on function app_private.level_for_xp(integer) from public, anon;
revoke all on function app_private.is_member() from public, anon;
revoke all on function app_private.is_admin() from public, anon;
grant execute on function app_private.today_local() to authenticated, service_role;
grant execute on function app_private.level_for_xp(integer) to authenticated, service_role;
grant execute on function app_private.is_member() to authenticated, service_role;
grant execute on function app_private.is_admin() to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 2. subjects
-- ---------------------------------------------------------------------------
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 80),
  biome_theme text not null default 'plains' check (biome_theme ~ '^[a-z_]{1,40}$'),
  icon text not null default 'grass_block' check (char_length(icon) between 1 and 40),
  teacher_name text check (char_length(teacher_name) <= 120),
  average_grade numeric(3, 2) check (average_grade between 1 and 5),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 3. timetable
-- ---------------------------------------------------------------------------
create table if not exists public.timetable (
  id uuid primary key default gen_random_uuid(),
  day_of_week smallint not null check (day_of_week between 1 and 5),
  lesson_number smallint not null check (lesson_number between 0 and 12),
  subject_id uuid not null references public.subjects (id) on delete cascade,
  time_range text check (char_length(time_range) <= 40),
  room text check (char_length(room) <= 40),
  created_at timestamptz not null default now(),
  constraint timetable_slot_key unique (day_of_week, lesson_number)
);

create index if not exists timetable_subject_id_idx on public.timetable (subject_id);

-- ---------------------------------------------------------------------------
-- 4. curriculum_levels
-- ---------------------------------------------------------------------------
create table if not exists public.curriculum_levels (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects (id) on delete cascade,
  order_index integer not null check (order_index >= 0),
  title text not null check (char_length(title) between 1 and 200),
  description text,
  status text not null default 'locked' check (status in ('locked', 'unlocked', 'completed')),
  best_score smallint not null default 0 check (best_score between 0 and 100),
  is_priority boolean not null default false,
  created_at timestamptz not null default now(),
  constraint curriculum_levels_order_key unique (subject_id, order_index)
);

-- Prvý level predmetu sa odomkne sám, ak v predmete ešte žiadny odomknutý nie je.
create or replace function app_private.unlock_first_level()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.curriculum_levels l
     set status = 'unlocked'
   where l.id = (
           select f.id from public.curriculum_levels f
            where f.subject_id = new.subject_id
            order by f.order_index
            limit 1
         )
     and l.status = 'locked'
     and not exists (
           select 1 from public.curriculum_levels o
            where o.subject_id = new.subject_id and o.status <> 'locked'
         );
  return null;
end;
$$;

revoke all on function app_private.unlock_first_level() from public, anon, authenticated;

drop trigger if exists curriculum_levels_unlock_first on public.curriculum_levels;
create trigger curriculum_levels_unlock_first
  after insert on public.curriculum_levels
  for each row execute function app_private.unlock_first_level();

-- ---------------------------------------------------------------------------
-- 5. grades
-- ---------------------------------------------------------------------------
create table if not exists public.grades (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects (id) on delete cascade,
  grade_value numeric(2, 1) not null check (grade_value between 1 and 5),
  topic text check (char_length(topic) <= 200),
  weight numeric(4, 2) not null default 1 check (weight > 0),
  date_recorded date,
  needs_review boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists grades_subject_id_idx on public.grades (subject_id);

-- ---------------------------------------------------------------------------
-- 6. notebook_scans
-- ---------------------------------------------------------------------------
create table if not exists public.notebook_scans (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects (id) on delete cascade,
  level_id uuid references public.curriculum_levels (id) on delete set null,
  image_path text not null check (char_length(image_path) between 1 and 500),
  source_type text not null default 'notebook' check (source_type in ('notebook', 'textbook', 'worksheet')),
  extracted_text text,
  ai_summary text,
  uploaded_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists notebook_scans_subject_id_idx on public.notebook_scans (subject_id, created_at desc);
create index if not exists notebook_scans_level_id_idx on public.notebook_scans (level_id);
create index if not exists notebook_scans_uploaded_by_idx on public.notebook_scans (uploaded_by);

-- ---------------------------------------------------------------------------
-- 7. chat_messages
-- ---------------------------------------------------------------------------
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  level_id uuid references public.curriculum_levels (id) on delete set null,
  sender text not null check (sender in ('user', 'ai')),
  content text not null default '' check (char_length(content) <= 20000),
  image_path text check (char_length(image_path) <= 500),
  created_at timestamptz not null default now()
);

create index if not exists chat_messages_thread_idx on public.chat_messages (student_id, subject_id, level_id, created_at);
create index if not exists chat_messages_subject_id_idx on public.chat_messages (subject_id);
create index if not exists chat_messages_level_id_idx on public.chat_messages (level_id);

-- ---------------------------------------------------------------------------
-- 8. shop_rewards
-- ---------------------------------------------------------------------------
create table if not exists public.shop_rewards (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  description text check (char_length(description) <= 500),
  cost_emeralds integer not null check (cost_emeralds between 1 and 100000),
  icon text not null default 'emerald' check (char_length(icon) between 1 and 40),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 9. reward_redemptions
-- ---------------------------------------------------------------------------
create table if not exists public.reward_redemptions (
  id uuid primary key default gen_random_uuid(),
  reward_id uuid not null references public.shop_rewards (id) on delete restrict,
  student_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved')),
  cost_emeralds integer not null check (cost_emeralds > 0),
  created_at timestamptz not null default now(),
  approved_at timestamptz
);

create index if not exists reward_redemptions_student_idx on public.reward_redemptions (student_id, created_at desc);
create index if not exists reward_redemptions_reward_id_idx on public.reward_redemptions (reward_id);
create index if not exists reward_redemptions_pending_idx on public.reward_redemptions (created_at) where status = 'pending';

-- ---------------------------------------------------------------------------
-- 10. game_sessions
-- ---------------------------------------------------------------------------
create table if not exists public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  level_id uuid not null references public.curriculum_levels (id) on delete cascade,
  game_type text not null check (game_type in ('creeper_defuse', 'crafting_table', 'mining', 'boss_fight')),
  score_percent smallint not null check (score_percent between 0 and 100),
  passed boolean not null default false,
  emeralds_earned integer not null default 0 check (emeralds_earned >= 0),
  xp_earned integer not null default 0 check (xp_earned >= 0),
  created_at timestamptz not null default now()
);

create index if not exists game_sessions_student_created_idx on public.game_sessions (student_id, created_at desc);
create index if not exists game_sessions_level_id_idx on public.game_sessions (level_id);

-- ---------------------------------------------------------------------------
-- 11. app_settings (neutajné nastavenia, jeden riadok)
-- ---------------------------------------------------------------------------
create table if not exists public.app_settings (
  id smallint primary key default 1 check (id = 1),
  chat_model text not null default 'gemini-4-hydrogen' check (chat_model ~ '^[a-z0-9][a-z0-9.-]{1,62}$'),
  ocr_model text not null default 'gemini-4-neon' check (ocr_model ~ '^[a-z0-9][a-z0-9.-]{1,62}$'),
  daily_emerald_cap integer not null default 150 check (daily_emerald_cap between 0 and 10000),
  updated_at timestamptz not null default now()
);

insert into public.app_settings (id) values (1) on conflict (id) do nothing;

drop trigger if exists app_settings_set_updated_at on public.app_settings;
create trigger app_settings_set_updated_at
  before update on public.app_settings
  for each row execute function app_private.set_updated_at();

-- ---------------------------------------------------------------------------
-- 12. app_private.app_secrets (záložné uloženie kľúča Gemini API)
-- ---------------------------------------------------------------------------
create table if not exists app_private.app_secrets (
  name text primary key check (name in ('gemini_api_key')),
  value text not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);

alter table app_private.app_secrets enable row level security;
revoke all on table app_private.app_secrets from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 13. Row Level Security a oprávnenia tabuliek
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.private_profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.timetable enable row level security;
alter table public.curriculum_levels enable row level security;
alter table public.grades enable row level security;
alter table public.notebook_scans enable row level security;
alter table public.chat_messages enable row level security;
alter table public.shop_rewards enable row level security;
alter table public.reward_redemptions enable row level security;
alter table public.game_sessions enable row level security;
alter table public.app_settings enable row level security;

revoke all on table
  public.profiles, public.private_profiles, public.subjects, public.timetable, public.curriculum_levels,
  public.grades, public.notebook_scans, public.chat_messages, public.shop_rewards,
  public.reward_redemptions, public.game_sessions, public.app_settings
from anon, authenticated;

grant all on table
  public.profiles, public.private_profiles, public.subjects, public.timetable, public.curriculum_levels,
  public.grades, public.notebook_scans, public.chat_messages, public.shop_rewards,
  public.reward_redemptions, public.game_sessions, public.app_settings
to service_role;

grant select, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.private_profiles to authenticated;
grant select, insert, update, delete on table public.subjects to authenticated;
grant select, insert, update, delete on table public.timetable to authenticated;
grant select, insert, update, delete on table public.curriculum_levels to authenticated;
grant select, insert, update, delete on table public.grades to authenticated;
grant select, insert, update, delete on table public.notebook_scans to authenticated;
grant select, insert, delete on table public.chat_messages to authenticated;
grant select, insert, update, delete on table public.shop_rewards to authenticated;
grant select, delete on table public.reward_redemptions to authenticated;
grant select, delete on table public.game_sessions to authenticated;
grant select, update on table public.app_settings to authenticated;

-- profiles: hráč vidí iba seba, admin všetkých. Meniť štatistiky môže iba admin.
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select app_private.is_admin()));

drop policy if exists profiles_update_admin on public.profiles;
create policy profiles_update_admin on public.profiles
  for update to authenticated
  using ((select app_private.is_admin()))
  with check ((select app_private.is_admin()));

-- Encryptedný profil zdieľajú študentský účet a rodičovský admin.
drop policy if exists private_profiles_select on public.private_profiles;
create policy private_profiles_select on public.private_profiles
  for select to authenticated
  using (student_id = (select auth.uid()) or (select app_private.is_admin()));

drop policy if exists private_profiles_insert_admin on public.private_profiles;
create policy private_profiles_insert_admin on public.private_profiles
  for insert to authenticated
  with check (
    (select app_private.is_admin())
    and exists (select 1 from public.profiles p where p.id = student_id and p.role = 'student')
  );

drop policy if exists private_profiles_update_admin on public.private_profiles;
create policy private_profiles_update_admin on public.private_profiles
  for update to authenticated
  using ((select app_private.is_admin()))
  with check (
    (select app_private.is_admin())
    and exists (select 1 from public.profiles p where p.id = student_id and p.role = 'student')
  );

drop policy if exists private_profiles_delete_admin on public.private_profiles;
create policy private_profiles_delete_admin on public.private_profiles
  for delete to authenticated
  using ((select app_private.is_admin()));

-- Školské dáta: čítajú všetci členovia, zapisuje iba admin.
drop policy if exists subjects_select on public.subjects;
create policy subjects_select on public.subjects
  for select to authenticated using ((select app_private.is_member()));
drop policy if exists subjects_write_admin on public.subjects;
create policy subjects_write_admin on public.subjects
  for all to authenticated
  using ((select app_private.is_admin()))
  with check ((select app_private.is_admin()));

drop policy if exists timetable_select on public.timetable;
create policy timetable_select on public.timetable
  for select to authenticated using ((select app_private.is_member()));
drop policy if exists timetable_write_admin on public.timetable;
create policy timetable_write_admin on public.timetable
  for all to authenticated
  using ((select app_private.is_admin()))
  with check ((select app_private.is_admin()));

drop policy if exists curriculum_levels_select on public.curriculum_levels;
create policy curriculum_levels_select on public.curriculum_levels
  for select to authenticated using ((select app_private.is_member()));
drop policy if exists curriculum_levels_write_admin on public.curriculum_levels;
create policy curriculum_levels_write_admin on public.curriculum_levels
  for all to authenticated
  using ((select app_private.is_admin()))
  with check ((select app_private.is_admin()));

drop policy if exists grades_select on public.grades;
create policy grades_select on public.grades
  for select to authenticated using ((select app_private.is_member()));
drop policy if exists grades_write_admin on public.grades;
create policy grades_write_admin on public.grades
  for all to authenticated
  using ((select app_private.is_admin()))
  with check ((select app_private.is_admin()));

-- notebook_scans: zdieľané poznámky, upravovať a mazať ich môže autor alebo admin.
drop policy if exists notebook_scans_select on public.notebook_scans;
create policy notebook_scans_select on public.notebook_scans
  for select to authenticated using ((select app_private.is_member()));

drop policy if exists notebook_scans_insert on public.notebook_scans;
create policy notebook_scans_insert on public.notebook_scans
  for insert to authenticated
  with check ((select app_private.is_member()) and uploaded_by = (select auth.uid()));

drop policy if exists notebook_scans_update on public.notebook_scans;
create policy notebook_scans_update on public.notebook_scans
  for update to authenticated
  using (((select app_private.is_member()) and uploaded_by = (select auth.uid())) or (select app_private.is_admin()))
  with check (((select app_private.is_member()) and uploaded_by = (select auth.uid())) or (select app_private.is_admin()));

drop policy if exists notebook_scans_delete on public.notebook_scans;
create policy notebook_scans_delete on public.notebook_scans
  for delete to authenticated
  using (((select app_private.is_member()) and uploaded_by = (select auth.uid())) or (select app_private.is_admin()));

-- chat_messages: vlastná história hráča; admin ju vidí v prehľade.
drop policy if exists chat_messages_select on public.chat_messages;
create policy chat_messages_select on public.chat_messages
  for select to authenticated
  using (((select app_private.is_member()) and student_id = (select auth.uid())) or (select app_private.is_admin()));

drop policy if exists chat_messages_insert on public.chat_messages;
create policy chat_messages_insert on public.chat_messages
  for insert to authenticated
  with check ((select app_private.is_member()) and student_id = (select auth.uid()));

drop policy if exists chat_messages_delete_admin on public.chat_messages;
create policy chat_messages_delete_admin on public.chat_messages
  for delete to authenticated using ((select app_private.is_admin()));

-- shop_rewards: hráč vidí aktívne odmeny, admin spravuje všetky.
drop policy if exists shop_rewards_select on public.shop_rewards;
create policy shop_rewards_select on public.shop_rewards
  for select to authenticated
  using (((select app_private.is_member()) and is_active) or (select app_private.is_admin()));
drop policy if exists shop_rewards_write_admin on public.shop_rewards;
create policy shop_rewards_write_admin on public.shop_rewards
  for all to authenticated
  using ((select app_private.is_admin()))
  with check ((select app_private.is_admin()));

-- reward_redemptions: vznikajú iba cez redeem_reward(), potvrdzujú sa cez approve_redemption().
drop policy if exists reward_redemptions_select on public.reward_redemptions;
create policy reward_redemptions_select on public.reward_redemptions
  for select to authenticated
  using (((select app_private.is_member()) and student_id = (select auth.uid())) or (select app_private.is_admin()));
drop policy if exists reward_redemptions_delete_admin on public.reward_redemptions;
create policy reward_redemptions_delete_admin on public.reward_redemptions
  for delete to authenticated using ((select app_private.is_admin()));

-- game_sessions: vznikajú iba cez complete_game_session().
drop policy if exists game_sessions_select on public.game_sessions;
create policy game_sessions_select on public.game_sessions
  for select to authenticated
  using (((select app_private.is_member()) and student_id = (select auth.uid())) or (select app_private.is_admin()));
drop policy if exists game_sessions_delete_admin on public.game_sessions;
create policy game_sessions_delete_admin on public.game_sessions
  for delete to authenticated using ((select app_private.is_admin()));

drop policy if exists app_settings_select on public.app_settings;
create policy app_settings_select on public.app_settings
  for select to authenticated using ((select app_private.is_member()));
drop policy if exists app_settings_update_admin on public.app_settings;
create policy app_settings_update_admin on public.app_settings
  for update to authenticated
  using ((select app_private.is_admin()))
  with check ((select app_private.is_admin()));

-- ---------------------------------------------------------------------------
-- 14. Herné RPC funkcie (jediný spôsob, ako meniť XP, Emeraldy, HP a levely)
-- ---------------------------------------------------------------------------

-- Zapíše dnešnú aktivitu: predĺži alebo resetuje streak a na nový deň doplní srdiečka.
create or replace function app_private.register_daily_activity(p_user_id uuid)
returns public.profiles
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_today date := app_private.today_local();
  v_profile public.profiles;
begin
  select * into v_profile from public.profiles where id = p_user_id for update;
  if not found then
    raise exception 'Profil hráča neexistuje. Požiadaj rodiča, aby ti nastavil účet.'
      using errcode = '42501';
  end if;

  if v_profile.last_active_date is distinct from v_today then
    update public.profiles
       set streak_days = case when last_active_date = v_today - 1 then streak_days + 1 else 1 end,
           hp = 3,
           last_active_date = v_today
     where id = p_user_id
     returning * into v_profile;
  end if;

  return v_profile;
end;
$$;

revoke all on function app_private.register_daily_activity(uuid) from public, anon, authenticated;

create or replace function public.touch_daily_streak()
returns public.profiles
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Najprv sa prihlás.' using errcode = '42501';
  end if;
  return app_private.register_daily_activity((select auth.uid()));
end;
$$;

create or replace function public.lose_heart()
returns smallint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_hp smallint;
begin
  update public.profiles
     set hp = greatest(hp - 1, 0)
   where id = (select auth.uid())
   returning hp into v_hp;

  if not found then
    raise exception 'Profil hráča neexistuje. Požiadaj rodiča, aby ti nastavil účet.'
      using errcode = '42501';
  end if;

  return v_hp;
end;
$$;

create or replace function public.restore_hearts()
returns smallint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_hp smallint;
begin
  update public.profiles
     set hp = 3
   where id = (select auth.uid())
   returning hp into v_hp;

  if not found then
    raise exception 'Profil hráča neexistuje. Požiadaj rodiča, aby ti nastavil účet.'
      using errcode = '42501';
  end if;

  return v_hp;
end;
$$;

-- Pravidlá odmien:
--   mini-hra:   XP = skóre / 2,  Emeraldy = skóre / 20
--   boss fight: XP = skóre,      Emeraldy = skóre / 10
--               prvé víťazstvo (>= 80 %) pridá +100 XP a +20 Emeraldov
--               a odomkne iba level s order_index + 1 v rovnakom predmete.
--   Emeraldy z hier obmedzuje denný limit app_settings.daily_emerald_cap.
--
-- Odstránenie pôvodného RPC, ktoré prijímalo neoverené skóre od hráča.
drop function if exists public.complete_game_session(uuid, text, integer);

-- Volá iba server po overení celého pokusu. Identitu hráča odvodí z overeného JWT,
-- skóre vypočíta z odpovedí a použije nemenné UUID pokusu vydané serverom.
-- Pri opakovanom doručení toho istého výsledku sa odmeny nepripíšu znova.
create or replace function public.complete_game_session(
  p_session_id uuid,
  p_student_id uuid,
  p_level_id uuid,
  p_game_type text,
  p_score_percent integer
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := p_student_id;
  v_profile public.profiles;
  v_level public.curriculum_levels;
  v_next public.curriculum_levels;
  v_daily_cap integer;
  v_earned_today integer;
  v_passed boolean;
  v_first_clear boolean := false;
  v_xp integer;
  v_emeralds integer;
  v_capped boolean := false;
  v_old_level integer;
  v_session_id uuid;
  v_next_unlocked_id uuid;
begin
  if p_session_id is null then
    raise exception 'Chýba identifikátor overeného pokusu.' using errcode = '22023';
  end if;

  if p_game_type is null or p_game_type not in ('creeper_defuse', 'crafting_table', 'mining', 'boss_fight') then
    raise exception 'Neznámy typ hry.' using errcode = '22023';
  end if;

  if p_score_percent is null or p_score_percent < 0 or p_score_percent > 100 then
    raise exception 'Skóre musí byť číslo od 0 do 100.' using errcode = '22023';
  end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  if not found then
    raise exception 'Profil hráča neexistuje. Požiadaj rodiča, aby ti nastavil účet.'
      using errcode = '42501';
  end if;
  if v_profile.role <> 'student' then
    raise exception 'Výsledok hry musí patriť hráčovi s rolou student.' using errcode = '42501';
  end if;

  v_profile := app_private.register_daily_activity(v_uid);
  v_old_level := v_profile.level;

  select * into v_level from public.curriculum_levels where id = p_level_id for update;
  if not found then
    raise exception 'Tento level neexistuje.' using errcode = 'P0002';
  end if;

  if v_level.status = 'locked' then
    raise exception 'Tento level je ešte zamknutý. Najprv poraz Bossa v predchádzajúcom leveli.'
      using errcode = '42501';
  end if;

  v_passed := p_score_percent >= 80;

  if p_game_type = 'boss_fight' then
    v_first_clear := v_passed and v_level.status <> 'completed';
    v_xp := p_score_percent + case when v_first_clear then 100 else 0 end;
    v_emeralds := p_score_percent / 10 + case when v_first_clear then 20 else 0 end;
  else
    v_xp := p_score_percent / 2;
    v_emeralds := p_score_percent / 20;
  end if;

  select s.daily_emerald_cap into v_daily_cap from public.app_settings s where s.id = 1;
  v_daily_cap := coalesce(v_daily_cap, 150);

  select coalesce(sum(g.emeralds_earned), 0)::integer into v_earned_today
    from public.game_sessions g
   where g.student_id = v_uid
     and (g.created_at at time zone 'Europe/Bratislava')::date = app_private.today_local();

  if v_emeralds > greatest(v_daily_cap - v_earned_today, 0) then
    v_emeralds := greatest(v_daily_cap - v_earned_today, 0);
    v_capped := true;
  end if;

  insert into public.game_sessions (id, student_id, level_id, game_type, score_percent, passed, emeralds_earned, xp_earned)
  values (p_session_id, v_uid, v_level.id, p_game_type, p_score_percent, v_passed, v_emeralds, v_xp)
  on conflict (id) do nothing
  returning id into v_session_id;

  if not found then
    raise exception 'Tento výsledok hry už bol spracovaný.' using errcode = '23505';
  end if;

  update public.profiles
     set xp = xp + v_xp,
         emeralds = emeralds + v_emeralds,
         level = app_private.level_for_xp(xp + v_xp)
   where id = v_uid
   returning * into v_profile;

  if p_game_type = 'boss_fight' then
    update public.curriculum_levels
       set best_score = greatest(best_score, p_score_percent),
           status = case when v_passed then 'completed' else status end
     where id = v_level.id;

    if v_passed then
      select * into v_next
        from public.curriculum_levels n
       where n.subject_id = v_level.subject_id
         and n.order_index = v_level.order_index::bigint + 1
       for update;

      if found and v_next.status = 'locked' then
        update public.curriculum_levels set status = 'unlocked' where id = v_next.id;
        v_next_unlocked_id := v_next.id;
      end if;
    end if;
  end if;

  return jsonb_build_object(
    'session_id', v_session_id,
    'game_type', p_game_type,
    'score_percent', p_score_percent,
    'passed', v_passed,
    'first_clear', v_first_clear,
    'xp_earned', v_xp,
    'emeralds_earned', v_emeralds,
    'daily_cap_reached', v_capped,
    'old_level', v_old_level,
    'new_level', v_profile.level,
    'leveled_up', v_profile.level > v_old_level,
    'unlocked_level_id', v_next_unlocked_id,
    'profile', to_jsonb(v_profile)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 15. Villager Obchod
-- ---------------------------------------------------------------------------
create or replace function public.redeem_reward(p_reward_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_profile public.profiles;
  v_reward public.shop_rewards;
  v_redemption_id uuid;
begin
  select * into v_profile from public.profiles where id = v_uid for update;
  if not found then
    raise exception 'Profil hráča neexistuje. Požiadaj rodiča, aby ti nastavil účet.'
      using errcode = '42501';
  end if;

  if v_profile.role <> 'student' then
    raise exception 'Odmeny v obchode môže kupovať iba hráč.' using errcode = '42501';
  end if;

  select * into v_reward from public.shop_rewards where id = p_reward_id;
  if not found or not v_reward.is_active then
    raise exception 'Táto odmena už nie je v ponuke.' using errcode = 'P0002';
  end if;

  if v_profile.emeralds < v_reward.cost_emeralds then
    raise exception 'Nemáš dosť Emeraldov. Chýba ti ešte %.', v_reward.cost_emeralds - v_profile.emeralds
      using errcode = 'P0001';
  end if;

  update public.profiles
     set emeralds = emeralds - v_reward.cost_emeralds
   where id = v_uid
   returning * into v_profile;

  insert into public.reward_redemptions (reward_id, student_id, status, cost_emeralds)
  values (v_reward.id, v_uid, 'pending', v_reward.cost_emeralds)
  returning id into v_redemption_id;

  return jsonb_build_object(
    'redemption_id', v_redemption_id,
    'reward_title', v_reward.title,
    'emeralds_left', v_profile.emeralds
  );
end;
$$;

create or replace function public.approve_redemption(p_redemption_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_redemption public.reward_redemptions;
begin
  if not app_private.is_admin() then
    raise exception 'Odmeny môže potvrdiť iba rodič (admin).' using errcode = '42501';
  end if;

  update public.reward_redemptions
     set status = 'approved',
         approved_at = now()
   where id = p_redemption_id
     and status = 'pending'
   returning * into v_redemption;

  if not found then
    raise exception 'Žiadosť neexistuje alebo už bola potvrdená.' using errcode = 'P0002';
  end if;

  return to_jsonb(v_redemption);
end;
$$;

-- ---------------------------------------------------------------------------
-- 16. Kľúč Gemini API (záložná možnosť k Supabase Secrets)
-- ---------------------------------------------------------------------------
create or replace function public.gemini_api_key_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_secret app_private.app_secrets;
begin
  if not app_private.is_admin() then
    raise exception 'Nastavenia AI môže vidieť iba rodič (admin).' using errcode = '42501';
  end if;

  select * into v_secret from app_private.app_secrets where name = 'gemini_api_key';
  if not found then
    return jsonb_build_object('configured', false);
  end if;

  return jsonb_build_object(
    'configured', true,
    'last4', right(v_secret.value, 4),
    'updated_at', v_secret.updated_at
  );
end;
$$;

-- Prázdna hodnota kľúč odstráni.
create or replace function public.set_gemini_api_key(p_api_key text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_key text := btrim(coalesce(p_api_key, ''));
begin
  if not app_private.is_admin() then
    raise exception 'Kľúč Gemini API môže nastaviť iba rodič (admin).' using errcode = '42501';
  end if;

  if v_key = '' then
    delete from app_private.app_secrets where name = 'gemini_api_key';
    return jsonb_build_object('configured', false);
  end if;

  if char_length(v_key) < 20 or char_length(v_key) > 200 or v_key ~ '\s' then
    raise exception 'Kľúč Gemini API má neplatný formát.' using errcode = '22023';
  end if;

  insert into app_private.app_secrets (name, value, updated_at, updated_by)
  values ('gemini_api_key', v_key, now(), (select auth.uid()))
  on conflict (name) do update
    set value = excluded.value,
        updated_at = excluded.updated_at,
        updated_by = excluded.updated_by;

  return public.gemini_api_key_status();
end;
$$;

-- Volá iba Edge Function so service_role kľúčom.
create or replace function public.get_gemini_api_key()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select s.value from app_private.app_secrets s where s.name = 'gemini_api_key';
$$;

-- ---------------------------------------------------------------------------
-- 17. Oprávnenia RPC funkcií
-- ---------------------------------------------------------------------------
revoke all on function public.touch_daily_streak() from public, anon;
revoke all on function public.lose_heart() from public, anon;
revoke all on function public.restore_hearts() from public, anon;
revoke all on function public.complete_game_session(uuid, uuid, uuid, text, integer) from public, anon, authenticated;
revoke all on function public.redeem_reward(uuid) from public, anon;
revoke all on function public.approve_redemption(uuid) from public, anon;
revoke all on function public.gemini_api_key_status() from public, anon;
revoke all on function public.set_gemini_api_key(text) from public, anon;
revoke all on function public.get_gemini_api_key() from public, anon, authenticated;

grant execute on function public.touch_daily_streak() to authenticated;
grant execute on function public.lose_heart() to authenticated;
grant execute on function public.restore_hearts() to authenticated;
grant execute on function public.complete_game_session(uuid, uuid, uuid, text, integer) to service_role;
grant execute on function public.redeem_reward(uuid) to authenticated;
grant execute on function public.approve_redemption(uuid) to authenticated;
grant execute on function public.gemini_api_key_status() to authenticated;
grant execute on function public.set_gemini_api_key(text) to authenticated;
grant execute on function public.get_gemini_api_key() to service_role;

-- ---------------------------------------------------------------------------
-- 18. Súkromný Storage bucket
-- Cesty k súborom: <priečinok>/<user_id>/<názov súboru>
--   scans/   – zošity a učebnice (vidia všetci členovia)
--   chat/    – fotky úloh z chatu (vidí autor a admin)
--   edupage/ – screenshoty z EduPage (iba admin)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'educraft-private',
  'educraft-private',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists educraft_private_select on storage.objects;
create policy educraft_private_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'educraft-private'
    and (
      ((storage.foldername(name))[1] = 'scans' and (select app_private.is_member()))
      or (
        (storage.foldername(name))[1] = 'chat'
        and (
          ((select app_private.is_member()) and (storage.foldername(name))[2] = (select auth.uid())::text)
          or (select app_private.is_admin())
        )
      )
      or ((storage.foldername(name))[1] = 'edupage' and (select app_private.is_admin()))
    )
  );

drop policy if exists educraft_private_insert on storage.objects;
create policy educraft_private_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'educraft-private'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and (
      ((storage.foldername(name))[1] in ('scans', 'chat') and (select app_private.is_member()))
      or ((storage.foldername(name))[1] = 'edupage' and (select app_private.is_admin()))
    )
  );

drop policy if exists educraft_private_delete on storage.objects;
create policy educraft_private_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'educraft-private'
    and (
      ((select app_private.is_member()) and (storage.foldername(name))[2] = (select auth.uid())::text)
      or (select app_private.is_admin())
    )
  );

commit;
