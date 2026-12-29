-- 課堂互動｜廖老師自架版 012：只收學號，不收姓名（2026-12-28）
-- 在原版 001～011 之後執行；可重複執行。
-- 做法：在資料表上加檢查（trigger），不改原版的函式，之後更新原版時這份照樣可用。
--   1. 學生進場的名字欄只接受學號：4～15 個英文字母或數字、至少 3 個數字，全形自動轉半形、去空白、轉大寫；有中文或其他字元就擋下（student_id_only）。
--   2. 名單（老師存的名單、課堂套用的名單）每一位都必須是學號；其他欄位（姓名、公司…）一律不存。
--   3. 學生端讀不到名單；學生打學號進場，資料庫自動對上名單。

create or replace function public.cv_sid(p text)
returns text language sql immutable set search_path = '' as
$$ select upper(regexp_replace(translate(coalesce(p, ''), '０１２３４５６７８９ＡＢＣＤＥＦＧＨＩＪＫＬＭＮＯＰＱＲＳＴＵＶＷＸＹＺａｂｃｄｅｆｇｈｉｊｋｌｍｎｏｐｑｒｓｔｕｖｗｘｙｚ', '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'), '[[:space:]　]', '', 'g')) $$;
revoke execute on function public.cv_sid(text) from public, anon, authenticated;

create or replace function public.cv_sid_check(p text)
returns text language plpgsql immutable set search_path = '' as $$
declare v text := public.cv_sid(p);
begin
  if v !~ '^[A-Z0-9]{4,15}$' or length(regexp_replace(v, '[^0-9]', '', 'g')) < 3 then raise exception 'student_id_only'; end if;
  return v;
end $$;
revoke execute on function public.cv_sid_check(text) from public, anon, authenticated;

-- 名單 jsonb：檢查每位都是學號，清掉其他欄位
create or replace function public.cv_roster_sid(p jsonb)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare e jsonb; out jsonb := '[]'::jsonb; v text; seen text[] := '{}';
begin
  if p is null or jsonb_typeof(p) <> 'object' then return p; end if;
  for e in select x from jsonb_array_elements(coalesce(p->'people', '[]'::jsonb)) x loop
    v := public.cv_sid_check(e->>'name');
    continue when v = any(seen);          -- 重複的學號只留第一筆，否則學生進場對不上名單
    seen := seen || v;
    out := out || jsonb_build_object(
      'id', e->>'id',
      'name', v,
      'group', coalesce(e->>'group', ''),
      'info', '{}'::jsonb);
  end loop;
  return p || jsonb_build_object('columns', '[]'::jsonb, 'people', out);
end $$;
revoke execute on function public.cv_roster_sid(jsonb) from public, anon, authenticated;

create or replace function public.cv_trg_member_sid()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.name := public.cv_sid_check(new.name);
  return new;
end $$;

create or replace function public.cv_trg_roster_sid()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.data := public.cv_roster_sid(new.data);
  return new;
end $$;

create or replace function public.cv_trg_session_roster_sid()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.roster is not null then new.roster := public.cv_roster_sid(new.roster); end if;
  return new;
end $$;

drop trigger if exists cv_members_sid on public.cv_members;
create trigger cv_members_sid before insert or update of name on public.cv_members
  for each row execute function public.cv_trg_member_sid();

drop trigger if exists cv_votes_sid on public.cv_votes;
create trigger cv_votes_sid before insert or update of name on public.cv_votes
  for each row execute function public.cv_trg_member_sid();

drop trigger if exists cv_rosters_sid on public.cv_rosters;
create trigger cv_rosters_sid before insert or update of data on public.cv_rosters
  for each row execute function public.cv_trg_roster_sid();

drop trigger if exists cv_sessions_roster_sid on public.cv_sessions;
create trigger cv_sessions_roster_sid before insert or update of roster on public.cv_sessions
  for each row execute function public.cv_trg_session_roster_sid();

revoke execute on function public.cv_trg_member_sid(), public.cv_trg_roster_sid(), public.cv_trg_session_roster_sid()
  from public, anon, authenticated;

-- 3. 學生端拿不到名單：原版憑課堂代碼就能讀整份名單。學號版學生自己打學號，資料庫會自動對上名單（2026-12-28 補）
create or replace function public.cv_roster_public(p_code text, p_device text)
returns jsonb language sql stable security definer set search_path = '' as
$$ select null::jsonb $$;
