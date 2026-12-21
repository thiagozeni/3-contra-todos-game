-- IPs de quem envia pontuação saem da tabela pública `scores` e passam para uma
-- tabela privada. A coluna `scores.submit_ip` continua existindo (sempre nula) porque
-- os apps publicados fazem `select('*')`: removê-la ou bloqueá-la quebraria o ranking.

create table if not exists public.score_ips (
  score_id   uuid primary key references public.scores(id) on delete cascade deferrable initially deferred,
  ip         text not null,
  created_at timestamptz not null default now()
);
create index if not exists score_ips_ip_created_at_idx on public.score_ips (ip, created_at);
alter table public.score_ips enable row level security;
revoke all on public.score_ips from public, anon, authenticated;

-- Toda função que grava scores.submit_ip passa por aqui, sem precisar ser reescrita.
create or replace function public.move_score_ip() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.submit_ip is not null then
    insert into public.score_ips (score_id, ip, created_at)
    values (new.id, new.submit_ip, coalesce(new.created_at, now()))
    on conflict (score_id) do nothing;
    new.submit_ip := null;
  end if;
  return new;
end; $$;
revoke all on function public.move_score_ip() from public, anon, authenticated;

drop trigger if exists scores_move_ip on public.scores;
create trigger scores_move_ip before insert or update of submit_ip on public.scores
  for each row execute function public.move_score_ip();

insert into public.score_ips (score_id, ip, created_at)
select id, submit_ip, coalesce(created_at, now()) from public.scores where submit_ip is not null
on conflict (score_id) do nothing;
update public.scores set submit_ip = null where submit_ip is not null;

alter table public.scores drop constraint if exists scores_submit_ip_private;
alter table public.scores add constraint scores_submit_ip_private check (submit_ip is null);

-- O limite de 5 envios por minuto passa a consultar a tabela privada.
create or replace function public.submit_score(
  p_player_name text, p_character text, p_continues int, p_time_ms int, p_score int
) returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_clean_name text; v_ip text; v_recent int;
begin
  v_clean_name := trim(substring(regexp_replace(coalesce(p_player_name,''), '[[:cntrl:]]', '', 'g') from 1 for 20));
  if length(v_clean_name) = 0 then raise exception 'invalid_name'; end if;
  if p_character not in ('werdum','dida','thor') then raise exception 'invalid_character'; end if;
  if p_continues is null or p_continues < 0 or p_continues > 99 then raise exception 'invalid_continues'; end if;
  if p_time_ms is null or p_time_ms < 150000 or p_time_ms > 3600000 then raise exception 'invalid_time'; end if;
  if p_score is null or p_score < 0 or p_score > 999999 then raise exception 'invalid_score'; end if;
  if p_score > 150 * (p_time_ms / 1000) then raise exception 'implausible_score'; end if;
  v_ip := public.client_ip();
  if v_ip is not null then
    select count(*) into v_recent from public.score_ips
    where ip = v_ip and created_at > now() - interval '1 minute';
    if v_recent >= 5 then raise exception 'rate_limited'; end if;
  end if;
  insert into public.scores (player_name, "character", continues, time_ms, score, submit_ip, mode)
  values (v_clean_name, p_character, p_continues, p_time_ms, p_score, v_ip, 'legacy')
  returning id into v_id;
  return v_id;
end; $$;
