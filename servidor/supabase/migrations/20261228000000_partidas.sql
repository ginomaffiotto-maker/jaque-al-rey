-- Partidas en línea de "Jaque al Rey".
-- Solo la función `partida` (service_role) entra acá: RLS activada, sin políticas
-- y sin permisos para anon/authenticated. Es a propósito.
create table public.partidas (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique check (codigo ~ '^[A-HJKMNP-Z2-9]{6}$'),
  version integer not null default 1,
  numero integer not null default 1,              -- 1 la primera, 2 la revancha...
  estado text not null default 'espera' check (estado in ('espera', 'jugando', 'fin')),
  reloj text not null default 'no' check (reloj in ('no', '5+3', '10', '15+10')),
  apodo0 text not null check (char_length(apodo0) <= 14),   -- lugar 0: quien invita
  apodo1 text check (char_length(apodo1) <= 14),            -- lugar 1: quien se une
  hash0 text not null,                            -- SHA-256 del token; el token no se guarda
  hash1 text,
  blancas smallint not null check (blancas in (0, 1)),      -- qué lugar lleva las blancas
  jugadas integer[] not null default '{}',        -- jugadas del motor, ya validadas
  t0 integer,                                     -- ms de las blancas al empezar el turno
  t1 integer,                                     -- ms de las negras
  turno_desde timestamptz,
  empezada timestamptz,
  visto0 timestamptz not null default now(),
  visto1 timestamptz,
  oferta smallint check (oferta in (0, 1)),       -- lugar que ofreció tablas
  oferta0 integer,                                -- jugada de la última oferta de cada uno
  oferta1 integer,
  revancha0 boolean not null default false,
  revancha1 boolean not null default false,
  fin_tipo text,
  fin_gana smallint check (fin_gana in (0, 8)),   -- 0 blancas, 8 negras, null tablas
  creada timestamptz not null default now(),
  cambiada timestamptz not null default now(),
  vence timestamptz not null default now() + interval '30 minutes'
);

-- Contadores para limitar intentos. La clave es un HMAC de la IP: la IP no se guarda.
create table public.intentos (
  clave text primary key,
  desde timestamptz not null default now(),
  n integer not null default 1
);

alter table public.partidas enable row level security;
alter table public.intentos enable row level security;
revoke all on public.partidas, public.intentos from public, anon, authenticated;
grant select, insert, update, delete on public.partidas, public.intentos to service_role;

-- Suma un intento de forma atómica; true si todavía está dentro del límite.
create function public.sumar_intento(p_clave text, p_segundos integer, p_max integer)
returns boolean language sql security invoker set search_path = '' as $$
  insert into public.intentos as i (clave) values (p_clave)
  on conflict (clave) do update set
    n = case when i.desde < now() - make_interval(secs => p_segundos) then 1 else i.n + 1 end,
    desde = case when i.desde < now() - make_interval(secs => p_segundos) then now() else i.desde end
  returning n <= p_max;
$$;

create function public.limpiar_partidas()
returns integer language plpgsql security invoker set search_path = '' as $$
declare v integer;
begin
  delete from public.partidas where
    (estado = 'espera' and vence < now() - interval '1 hour')
    or (estado = 'fin' and cambiada < now() - interval '24 hours')
    or (estado = 'jugando' and greatest(cambiada, visto0, visto1) < now() - interval '7 days');
  get diagnostics v = row_count;
  delete from public.intentos where desde < now() - interval '25 hours';
  return v;
end $$;

revoke execute on function public.sumar_intento(text, integer, integer), public.limpiar_partidas() from public, anon, authenticated;
grant execute on function public.sumar_intento(text, integer, integer), public.limpiar_partidas() to service_role;
