-- EduCraft – priradenie rolí účtom
-- 1. V Supabase Dashboard > Authentication > Users vytvor dva účty (Add user > Create new user):
--    rodič (admin) a dcéra (hráčka). Zaškrtni "Auto Confirm User".
-- 2. Nižšie nahraď oba e-maily skutočnými adresami a spusti skript v SQL Editore.
--    Upravený súbor neukladaj späť do repozitára.
-- Skript je možné spustiť opakovane; existujúce profily si zachovajú XP aj Emeraldy.

insert into public.profiles (id, role, display_name)
select u.id, 'admin', 'Rodič'
  from auth.users u
 where u.email = lower('rodic@example.com')
on conflict (id) do update set role = excluded.role;

insert into public.profiles (id, role, display_name)
select u.id, 'student', 'Hráčka'
  from auth.users u
 where u.email = lower('hracka@example.com')
on conflict (id) do update set role = excluded.role;

-- Kontrola: musia sa zobraziť presne dva riadky s rolami admin a student.
select p.role, p.display_name, u.email
  from public.profiles p
  join auth.users u on u.id = p.id
 order by p.role;
