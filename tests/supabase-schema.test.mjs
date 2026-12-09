import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const schemaSql = await readFile(new URL('../supabase/supabase_schema.sql', import.meta.url), 'utf8');

// Minimal stand-in for the parts of the Supabase platform the schema depends on.
const supabasePlatformStub = `
  create role anon nologin noinherit;
  create role authenticated nologin noinherit;
  create role service_role nologin noinherit bypassrls;

  create schema auth;
  create table auth.users (id uuid primary key, email text unique);
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  grant usage on schema auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;

  create schema storage;
  create table storage.buckets (
    id text primary key,
    name text not null,
    public boolean default false,
    file_size_limit bigint,
    allowed_mime_types text[]
  );
  create table storage.objects (
    id uuid primary key default gen_random_uuid(),
    bucket_id text references storage.buckets (id),
    name text not null
  );
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language plpgsql immutable as $$
  declare _parts text[];
  begin
    select string_to_array(name, '/') into _parts;
    return _parts[1:array_length(_parts, 1) - 1];
  end
  $$;
  grant usage on schema storage to anon, authenticated, service_role;
  grant select, insert, update, delete on storage.objects to authenticated, service_role;
  grant execute on function storage.foldername(text) to anon, authenticated, service_role;
`;

const ADMIN = '00000000-0000-4000-8000-00000000000a';
const STUDENT = '00000000-0000-4000-8000-00000000000b';
const STRANGER = '00000000-0000-4000-8000-00000000000c';

let db;
let subjectId;
let levelIds;

async function as(user, sql, params = [], role = 'authenticated') {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [user ?? '']);
    await tx.exec(`set local role ${role}`);
    return tx.query(sql, params);
  });
}

async function superuser(sql, params = []) {
  return db.query(sql, params);
}

async function profileOf(id) {
  const { rows } = await superuser('select * from public.profiles where id = $1', [id]);
  return rows[0];
}

async function levelStatuses() {
  const { rows } = await superuser(
    'select order_index, status from public.curriculum_levels where subject_id = $1 order by order_index',
    [subjectId],
  );
  return rows.map((row) => row.status);
}

// Simuluje dôveryhodný serverový zápis, nie vyhodnotenie odpovedí budúcou Edge Function.
async function completeVerifiedGame(studentId, levelId, gameType, score, sessionId = randomUUID()) {
  const { rows } = await as(
    null,
    'select public.complete_game_session($1, $2, $3, $4, $5) as result',
    [sessionId, studentId, levelId, gameType, score],
    'service_role',
  );
  return rows[0].result;
}

before(async () => {
  db = new PGlite();
  await db.exec(supabasePlatformStub);
  await db.exec(schemaSql);
  // Reapplying the schema must also remove the legacy client RPC and stale grants.
  await db.exec(`
    create function public.complete_game_session(uuid, text, integer)
    returns jsonb language sql as $$ select '{}'::jsonb $$;
    grant execute on function public.complete_game_session(uuid, text, integer) to authenticated;
    grant execute on function public.complete_game_session(uuid, uuid, uuid, text, integer) to authenticated;
  `);
  await db.exec(schemaSql);

  await superuser(
    `insert into auth.users (id, email) values ($1, 'rodic@example.com'), ($2, 'hracka@example.com'), ($3, 'cudzi@example.com')`,
    [ADMIN, STUDENT, STRANGER],
  );
  await superuser(
    `insert into public.profiles (id, role, display_name) values ($1, 'admin', 'Rodič'), ($2, 'student', 'Hráčka')`,
    [ADMIN, STUDENT],
  );

  const subject = await as(ADMIN, `insert into public.subjects (name, biome_theme, icon) values ('Matematika', 'redstone', 'diamond') returning id`);
  subjectId = subject.rows[0].id;
  const levels = await as(
    ADMIN,
    `insert into public.curriculum_levels (subject_id, order_index, title)
     values ($1, 1, 'Mocniny'), ($1, 2, 'Odmocniny'), ($1, 3, 'Pytagorova veta')
     returning id`,
    [subjectId],
  );
  levelIds = levels.rows.map((row) => row.id);
});

after(async () => {
  await db?.close();
});

describe('prístup bez profilu', () => {
  test('anon nemá prístup k žiadnej tabuľke', async () => {
    for (const table of ['profiles', 'private_profiles', 'subjects', 'timetable', 'curriculum_levels', 'grades', 'notebook_scans', 'chat_messages', 'shop_rewards', 'reward_redemptions', 'game_sessions', 'app_settings']) {
      await assert.rejects(as(null, `select * from public.${table}`, [], 'anon'), /permission denied/, table);
    }
  });

  test('prihlásený účet bez profilu nevidí dáta a nemôže hrať', async () => {
    const { rows } = await as(STRANGER, 'select * from public.subjects');
    assert.equal(rows.length, 0);
    await assert.rejects(
      completeVerifiedGame(STRANGER, levelIds[0], 'mining', 100),
      /Profil hráča neexistuje/,
    );
  });
});

describe('práva hráča', () => {
  test('hráč číta školské dáta, ale nemôže ich meniť', async () => {
    const { rows } = await as(STUDENT, 'select id from public.curriculum_levels');
    assert.equal(rows.length, 3);

    await assert.rejects(as(STUDENT, `insert into public.subjects (name) values ('Podvrh')`), /row-level security/);
    const update = await as(STUDENT, `update public.curriculum_levels set status = 'unlocked' where subject_id = $1`, [subjectId]);
    assert.equal(update.affectedRows, 0);
    assert.deepEqual(await levelStatuses(), ['unlocked', 'locked', 'locked']);
  });

  test('hráč si nemôže sám pripísať Emeraldy, XP ani zmeniť rolu', async () => {
    const update = await as(STUDENT, `update public.profiles set emeralds = 9999, role = 'admin' where id = $1`, [STUDENT]);
    assert.equal(update.affectedRows, 0);
    await assert.rejects(
      as(STUDENT, `insert into public.game_sessions (student_id, level_id, game_type, score_percent, emeralds_earned) values ($1, $2, 'mining', 100, 999)`, [STUDENT, levelIds[0]]),
      /permission denied/,
    );
    const profile = await profileOf(STUDENT);
    assert.equal(profile.emeralds, 0);
    assert.equal(profile.role, 'student');
  });

  test('hráč nevidí profil rodiča', async () => {
    const { rows } = await as(STUDENT, 'select id from public.profiles');
    assert.deepEqual(rows.map((row) => row.id), [STUDENT]);
  });
});

describe('súkromný profil', () => {
  test('rodič spravuje zašifrovaný profil a žiačka ho môže iba čítať', async () => {
    const ciphertext = 'A'.repeat(24);
    await as(
      ADMIN,
      `insert into public.private_profiles (student_id, version, kdf_iterations, salt, iv, ciphertext)
       values ($1, 1, 600000, $2, $3, $4)`,
      [STUDENT, 'A'.repeat(22), 'A'.repeat(16), ciphertext],
    );

    const studentRows = await as(STUDENT, 'select student_id, ciphertext from public.private_profiles');
    assert.deepEqual(studentRows.rows, [{ student_id: STUDENT, ciphertext }]);
    const adminRows = await as(ADMIN, 'select student_id from public.private_profiles');
    assert.deepEqual(adminRows.rows, [{ student_id: STUDENT }]);
    assert.equal((await as(STRANGER, 'select * from public.private_profiles')).rows.length, 0);

    const studentUpdate = await as(STUDENT, 'update public.private_profiles set ciphertext = $1 where student_id = $2', ['B'.repeat(24), STUDENT]);
    assert.equal(studentUpdate.affectedRows, 0);
    const studentDelete = await as(STUDENT, 'delete from public.private_profiles where student_id = $1', [STUDENT]);
    assert.equal(studentDelete.affectedRows, 0);

    await as(ADMIN, 'update public.private_profiles set ciphertext = $1 where student_id = $2', ['B'.repeat(24), STUDENT]);
    assert.equal((await as(STUDENT, 'select ciphertext from public.private_profiles')).rows[0].ciphertext, 'B'.repeat(24));
  });

  test('iba rodič môže vytvoriť profil a profil môže patriť iba študentskému účtu', async () => {
    await assert.rejects(
      as(STUDENT, `insert into public.private_profiles (student_id, salt, iv, ciphertext) values ($1, $2, $3, $4)`,
        [STUDENT, 'A'.repeat(22), 'A'.repeat(16), 'A'.repeat(24)]),
      /row-level security/,
    );
    await assert.rejects(
      as(ADMIN, `insert into public.private_profiles (student_id, salt, iv, ciphertext) values ($1, $2, $3, $4)`,
        [ADMIN, 'A'.repeat(22), 'A'.repeat(16), 'A'.repeat(24)]),
      /row-level security/,
    );
  });
});

describe('level-lock a boss fight', () => {
  test('prvý level sa odomkne sám a zamknutý level sa hrať nedá', async () => {
    assert.deepEqual(await levelStatuses(), ['unlocked', 'locked', 'locked']);
    await assert.rejects(
      completeVerifiedGame(STUDENT, levelIds[1], 'boss_fight', 100),
      /zamknutý/,
    );
  });

  test('boss pod 80 % neodomkne ďalší level', async () => {
    const result = await completeVerifiedGame(STUDENT, levelIds[0], 'boss_fight', 79);
    assert.equal(result.passed, false);
    assert.equal(result.unlocked_level_id, null);
    assert.deepEqual(await levelStatuses(), ['unlocked', 'locked', 'locked']);
  });

  test('boss na 80 % dokončí level, odomkne ďalší a dá bonus iba raz', async () => {
    const before = await profileOf(STUDENT);
    const first = await completeVerifiedGame(STUDENT, levelIds[0], 'boss_fight', 80);
    assert.equal(first.passed, true);
    assert.equal(first.first_clear, true);
    assert.equal(first.xp_earned, 180);
    assert.equal(first.emeralds_earned, 28);
    assert.equal(first.unlocked_level_id, levelIds[1]);
    assert.deepEqual(await levelStatuses(), ['completed', 'unlocked', 'locked']);

    const replay = await completeVerifiedGame(STUDENT, levelIds[0], 'boss_fight', 100);
    assert.equal(replay.first_clear, false);
    assert.equal(replay.xp_earned, 100);
    assert.equal(replay.emeralds_earned, 10);

    const after = await profileOf(STUDENT);
    assert.equal(after.emeralds, before.emeralds + 38);
    assert.equal(after.xp, before.xp + 280);
    // 79 XP z neúspešného pokusu + 180 + 100 = 359 XP, čo je level 3 (od 300 XP).
    assert.equal(after.xp, 359);
    assert.equal(after.level, 3);
  });

  test('denný limit Emeraldov sa dodrží', async () => {
    const earnedToday = async () =>
      (await superuser('select coalesce(sum(emeralds_earned), 0)::int as total from public.game_sessions where student_id = $1', [STUDENT])).rows[0].total;
    assert.equal(await earnedToday(), 45);

    await as(ADMIN, 'update public.app_settings set daily_emerald_cap = 48 where id = 1');
    const capped = await completeVerifiedGame(STUDENT, levelIds[1], 'mining', 100);
    assert.equal(capped.emeralds_earned, 3);
    assert.equal(capped.daily_cap_reached, true);

    const empty = await completeVerifiedGame(STUDENT, levelIds[1], 'mining', 100);
    assert.equal(empty.emeralds_earned, 0);
    assert.equal(empty.xp_earned, 50);
    assert.equal(await earnedToday(), 48);
    await as(ADMIN, 'update public.app_settings set daily_emerald_cap = 150 where id = 1');
  });

  test('XP krivka levelov', async () => {
    const { rows } = await superuser(
      `select x, app_private.level_for_xp(x) as level from unnest(array[0, 99, 100, 299, 300, 599, 600, 1000]) as x`,
    );
    assert.deepEqual(rows.map((row) => row.level), [1, 1, 2, 2, 3, 3, 4, 5]);
  });
});

describe('srdiečka a streak', () => {
  test('srdiečka klesnú najviac na 0 a doučovanie ich obnoví', async () => {
    for (let i = 0; i < 4; i += 1) {
      await as(STUDENT, 'select public.lose_heart()');
    }
    assert.equal((await profileOf(STUDENT)).hp, 0);
    const { rows } = await as(STUDENT, 'select public.restore_hearts() as hp');
    assert.equal(rows[0].hp, 3);
  });

  test('streak pokračuje po včerajšku a po prestávke sa resetuje', async () => {
    await superuser(`update public.profiles set streak_days = 4, hp = 1, last_active_date = app_private.today_local() - 1 where id = $1`, [STUDENT]);
    let profile = (await as(STUDENT, 'select * from public.touch_daily_streak()')).rows[0];
    assert.equal(profile.streak_days, 5);
    assert.equal(profile.hp, 3);

    profile = (await as(STUDENT, 'select * from public.touch_daily_streak()')).rows[0];
    assert.equal(profile.streak_days, 5);

    await superuser(`update public.profiles set last_active_date = app_private.today_local() - 3 where id = $1`, [STUDENT]);
    profile = (await as(STUDENT, 'select * from public.touch_daily_streak()')).rows[0];
    assert.equal(profile.streak_days, 1);
  });
});

describe('Villager Obchod', () => {
  test('nákup odpočíta Emeraldy a potvrdiť ho môže iba admin', async () => {
    const reward = (await as(ADMIN, `insert into public.shop_rewards (title, cost_emeralds) values ('30 minút hrania navyše', 50) returning id`)).rows[0].id;
    await superuser('update public.profiles set emeralds = 49 where id = $1', [STUDENT]);

    await assert.rejects(as(STUDENT, 'select public.redeem_reward($1)', [reward]), /Nemáš dosť Emeraldov/);
    assert.equal((await profileOf(STUDENT)).emeralds, 49);

    await superuser('update public.profiles set emeralds = 60 where id = $1', [STUDENT]);
    const purchase = (await as(STUDENT, 'select public.redeem_reward($1) as result', [reward])).rows[0].result;
    assert.equal(purchase.emeralds_left, 10);

    await assert.rejects(as(STUDENT, 'select public.approve_redemption($1)', [purchase.redemption_id]), /iba rodič/);
    await assert.rejects(as(ADMIN, 'select public.redeem_reward($1)', [reward]), /iba hráč/);

    const approved = (await as(ADMIN, 'select public.approve_redemption($1) as result', [purchase.redemption_id])).rows[0].result;
    assert.equal(approved.status, 'approved');
    await assert.rejects(as(ADMIN, 'select public.approve_redemption($1)', [purchase.redemption_id]), /už bola potvrdená/);
  });
});

describe('kľúč Gemini API', () => {
  test('kľúč zapíše iba admin a prečíta ho iba service_role', async () => {
    const fakeKey = 'test-key-not-real-000000000000wxyz';
    await assert.rejects(as(STUDENT, 'select public.set_gemini_api_key($1)', [fakeKey]), /iba rodič/);

    const status = (await as(ADMIN, 'select public.set_gemini_api_key($1) as result', [fakeKey])).rows[0].result;
    assert.deepEqual([status.configured, status.last4], [true, 'wxyz']);

    await assert.rejects(as(ADMIN, 'select * from app_private.app_secrets'), /permission denied/);
    await assert.rejects(as(ADMIN, 'select public.get_gemini_api_key()'), /permission denied/);
    const { rows } = await as(null, 'select public.get_gemini_api_key() as key', [], 'service_role');
    assert.equal(rows[0].key, fakeKey);
  });
});

describe('súkromný Storage bucket', () => {
  const insertObject = (user, name) =>
    as(user, `insert into storage.objects (bucket_id, name) values ('educraft-private', $1)`, [name]);

  test('nahrávanie je povolené iba do vlastného priečinka', async () => {
    await insertObject(STUDENT, `scans/${STUDENT}/zosit-1.jpg`);
    await insertObject(STUDENT, `chat/${STUDENT}/uloha-1.jpg`);
    await insertObject(ADMIN, `edupage/${ADMIN}/rozvrh.png`);
    await insertObject(ADMIN, `chat/${ADMIN}/test.jpg`);

    await assert.rejects(insertObject(STUDENT, `scans/${ADMIN}/podvrh.jpg`), /row-level security/);
    await assert.rejects(insertObject(STUDENT, `edupage/${STUDENT}/znamky.png`), /row-level security/);
    await assert.rejects(insertObject(STRANGER, `scans/${STRANGER}/cudzi.jpg`), /row-level security/);
  });

  test('screenshoty z EduPage a cudzí chat vidí iba admin', async () => {
    const studentView = (await as(STUDENT, 'select name from storage.objects order by name')).rows.map((row) => row.name);
    assert.deepEqual(studentView, [`chat/${STUDENT}/uloha-1.jpg`, `scans/${STUDENT}/zosit-1.jpg`]);

    const adminView = (await as(ADMIN, 'select name from storage.objects')).rows;
    assert.equal(adminView.length, 4);

    const strangerView = (await as(STRANGER, 'select name from storage.objects')).rows;
    assert.equal(strangerView.length, 0);
  });
});

describe('dôveryhodnosť výsledkov a poradie levelov', () => {
  test('neoverené skóre z prehliadača nepripíše odmeny ani neodomkne level', async () => {
    const before = await profileOf(STUDENT);
    const statuses = await levelStatuses();
    const sessions = (await superuser('select * from public.game_sessions order by id')).rows;
    await assert.rejects(
      as(STUDENT, `select public.complete_game_session($1, 'boss_fight', 100)`, [levelIds[1]]),
      { code: '42883' },
    );
    for (const [user, role] of [[null, 'anon'], [STUDENT, 'authenticated'], [ADMIN, 'authenticated'], [STRANGER, 'authenticated']]) {
      for (const gameType of ['boss_fight', 'creeper_defuse', 'crafting_table', 'mining']) {
        await assert.rejects(
          as(user, 'select public.complete_game_session($1, $2, $3, $4, $5)',
            [randomUUID(), STUDENT, levelIds[1], gameType, 100], role),
          { code: '42501' },
        );
      }
    }
    assert.deepEqual(await profileOf(STUDENT), before);
    assert.deepEqual(await levelStatuses(), statuses);
    assert.deepEqual((await superuser('select * from public.game_sessions order by id')).rows, sessions);
  });

  test('server odmietne výsledok bez hráča, identifikátora pokusu alebo platného skóre', async () => {
    const before = await profileOf(STUDENT);
    for (const student of [null, ADMIN, STRANGER]) {
      await assert.rejects(
        completeVerifiedGame(student, levelIds[1], 'boss_fight', 100),
        { code: '42501' },
      );
    }
    for (const score of [null, -1, 101]) {
      await assert.rejects(
        completeVerifiedGame(STUDENT, levelIds[1], 'boss_fight', score),
        { code: '22023' },
      );
    }
    await assert.rejects(
      completeVerifiedGame(STUDENT, levelIds[1], 'boss_fight', 100, null),
      { code: '22023' },
    );
    assert.deepEqual(await profileOf(STUDENT), before);
  });

  test('ani overená mini-hra na 100 % nedokončí level namiesto Bossa', async () => {
    for (const gameType of ['creeper_defuse', 'crafting_table', 'mining']) {
      const result = await completeVerifiedGame(STUDENT, levelIds[1], gameType, 100);
      assert.equal(result.first_clear, false);
      assert.equal(result.unlocked_level_id, null);
      assert.equal(result.xp_earned, 50);
      assert.deepEqual(await levelStatuses(), ['completed', 'unlocked', 'locked']);
    }
  });

  test('opakované doručenie overeného výsledku nezopakuje bonus ani odmeny', async () => {
    const sessionId = randomUUID();
    const result = await completeVerifiedGame(STUDENT, levelIds[1], 'boss_fight', 80, sessionId);
    assert.equal(result.session_id, sessionId);
    assert.equal(result.first_clear, true);
    assert.equal(result.unlocked_level_id, levelIds[2]);
    const before = await profileOf(STUDENT);
    const statuses = await levelStatuses();

    await assert.rejects(
      completeVerifiedGame(STUDENT, levelIds[1], 'boss_fight', 80, sessionId),
      /už bol spracovaný/,
    );
    assert.deepEqual(await profileOf(STUDENT), before);
    assert.deepEqual(await levelStatuses(), statuses);
    const { rows } = await superuser('select student_id from public.game_sessions where id = $1', [sessionId]);
    assert.deepEqual(rows, [{ student_id: STUDENT }]);
  });

  test('úspešný boss nepreskočí chýbajúci index nasledujúceho levelu', async () => {
    const subject = (await as(ADMIN, `insert into public.subjects (name) values ('Dejepis') returning id`)).rows[0].id;
    const levels = (await as(
      ADMIN,
      `insert into public.curriculum_levels (subject_id, order_index, title)
       values ($1, 1, 'Prvá téma'), ($1, 3, 'Tretia téma') returning id`,
      [subject],
    )).rows;

    const result = await completeVerifiedGame(STUDENT, levels[0].id, 'boss_fight', 100);
    assert.equal(result.passed, true);
    assert.equal(result.unlocked_level_id, null);
    const statuses = (await superuser(
      'select status from public.curriculum_levels where subject_id = $1 order by order_index',
      [subject],
    )).rows.map((row) => row.status);
    assert.deepEqual(statuses, ['completed', 'locked']);
  });
});
