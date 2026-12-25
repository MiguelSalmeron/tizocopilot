-- tizo Ops Copilot · esquema consolidado de Supabase (estado actual al 24 de diciembre de 2026)
-- Autor: Miguel Salmerón · Challenge tizo: AI First (Operaciones)
--
-- Consolida schema.sql con las migraciones aplicadas el 23 de diciembre de 2026:
--   · migration_add_customer_phone_demo_field.sql  (columna orders.customer_phone + vista incident_context)
--   · migration_dedup_roi_verified_summary_by_order_id.sql (montos de roi_verified_summary deduplicados por order_id)
-- Ambas migraciones ya estaban incorporadas en schema.sql; se verificó que las definiciones de las vistas coinciden.
-- Se agregó el comentario de la columna customer_phone que venía en la primera migración.
--
-- Contenido: tablas orders, incidents y agent_actions; vistas incident_context, cascade_alerts,
-- roi_verified_summary y roi_summary (todas con security_invoker = true); RLS activado con políticas
-- de solo lectura (SELECT) para anon. No hay políticas de escritura para anon: las escrituras pasan por n8n.
-- No incluye datos: los datos de la demo son ficticios y se cargan aparte.
-- No contiene credenciales ni claves.

-- Challenge tizo: AI First (Operaciones) · esquema v2 para Supabase
-- Todos los datos que se cargan después son FICTICIOS.
-- Incluye: verificación en dos estados, techos de compensación, detección SQL de cascadas,
-- observabilidad de protocolos/fallback y vistas de ROI auditables con security_invoker = true.

-- 1) Órdenes
create table if not exists public.orders (
  id            uuid primary key default gen_random_uuid(),
  order_code    text not null unique,
  country       text not null check (country in ('NI','GT')),
  city          text not null,
  merchant_name text not null,
  customer_name text,
  customer_phone text, -- teléfono de prueba ficticio para demo (solo dígitos, no asignable: 505000000xx NI / 502000000xx GT)
  courier_name  text,
  amount        numeric(12,2) not null check (amount >= 0),
  currency      text not null check (currency in ('NIO','GTQ')),
  status        text not null check (status in ('preparando','en_camino','entregada','fallida','cancelada')),
  promised_at   timestamptz not null,
  delivered_at  timestamptz,
  created_at    timestamptz not null default now()
);

comment on column public.orders.customer_phone is 'Teléfono de prueba ficticio para demo (solo dígitos, no asignable). Editable solo localmente en el navegador.';

-- 2) Incidencias (entrada del flujo + estado de verificación y evidencia de despacho)
create table if not exists public.incidents (
  id                  uuid primary key default gen_random_uuid(),
  order_id            uuid references public.orders(id) on delete set null,
  reported_by_type    text not null check (reported_by_type in ('comercio','cliente','repartidor','sistema')),
  description         text not null,
  delay_minutes       int,
  amount_at_risk      numeric(12,2),
  status              text not null default 'nueva' check (status in ('nueva','en_proceso','atendida_en_verificacion','resuelta','reabierta')),
  verification_status text not null default 'en_espera' check (verification_status in ('en_espera','verificada_rescatada','perdida_cancelada','reabierta')),
  compensation_cost   numeric(12,2) not null default 0 check (compensation_cost >= 0),
  sent_message        text,
  sent_at             timestamptz,
  verified_at         timestamptz,
  draft_edited        boolean,
  delivery_channel    text,
  cascade_alert       boolean not null default false,
  cluster_id          text,
  created_at          timestamptz not null default now()
);

-- 3) Salida del agente + trazabilidad de protocolos y resiliencia
create table if not exists public.agent_actions (
  id                       uuid primary key default gen_random_uuid(),
  incident_id              uuid not null references public.incidents(id) on delete cascade,
  model                    text,
  prompt_version           text default 'v3-protocols',
  category                 text,
  priority                 text check (priority in ('alta','media','baja')),
  priority_score           int check (priority_score between 0 and 100),
  reason                   text,
  recommended_action       text,
  draft_reply              text,
  needs_human              boolean,
  minutes_saved            numeric(8,2),
  protected_value          numeric(12,2),
  protocol_applied         text,
  analysis_source          text not null default 'gemini' check (analysis_source in ('gemini','fallback_rules')),
  latency_ms               integer check (latency_ms is null or latency_ms >= 0),
  max_compensation_allowed numeric(12,2) not null default 0 check (max_compensation_allowed >= 0),
  merchant_message         text,
  cascade_alert            boolean not null default false,
  cluster_id               text,
  raw_output               jsonb,
  created_at               timestamptz not null default now()
);

create index if not exists incidents_order_id_idx on public.incidents(order_id);
create index if not exists incidents_status_idx on public.incidents(status);
create index if not exists incidents_created_at_idx on public.incidents(created_at desc);
create index if not exists agent_actions_incident_id_idx on public.agent_actions(incident_id);

-- 4) Vista de contexto de incidencias (incluye retraso determinístico y conteo de cascada 30m)
create or replace view public.incident_context
with (security_invoker = true) as
select
  i.id              as incident_id,
  i.reported_by_type,
  i.description,
  i.status          as incident_status,
  o.order_code,
  o.country,
  o.city,
  o.merchant_name,
  o.customer_name,
  o.customer_phone,
  o.courier_name,
  o.amount,
  o.currency,
  o.status          as order_status,
  o.promised_at,
  greatest(0, floor(extract(epoch from (coalesce(o.delivered_at, now()) - o.promised_at)) / 60))::int as delay_minutes_calc,
  i.order_id,
  i.created_at      as incident_created_at,
  i.verification_status,
  i.compensation_cost,
  i.sent_message,
  i.sent_at,
  i.verified_at,
  i.draft_edited,
  i.delivery_channel,
  i.cascade_alert,
  i.cluster_id,
  (
    select count(*)::int
    from public.incidents i2
    join public.orders o2 on o2.id = i2.order_id
    where o2.merchant_name = o.merchant_name
      and o2.country = o.country
      and i2.status in ('nueva', 'en_proceso', 'atendida_en_verificacion', 'reabierta')
      and i2.created_at >= now() - interval '30 minutes'
  ) as recent_merchant_incidents_30m
from public.incidents i
left join public.orders o on o.id = i.order_id;

-- 5) Vista de alertas en cascada (>= 3 incidencias abiertas del mismo comercio en 30 min)
create or replace view public.cascade_alerts
with (security_invoker = true) as
select
  o.country,
  o.city,
  o.merchant_name,
  count(i.id)::int as open_count,
  array_agg(i.id order by i.created_at desc) as incident_ids,
  coalesce(sum(o.amount), 0)::numeric(12,2) as total_amount_at_risk,
  o.currency,
  coalesce(
    max(i.cluster_id),
    'CL-' || upper(trim(both '-' from regexp_replace(o.merchant_name, '[^a-zA-Z0-9]+', '-', 'g'))) || '-' || to_char(now() at time zone 'America/Managua', 'YYYYMMDD')
  ) as cluster_id,
  max(i.created_at) as latest_incident_at
from public.incidents i
join public.orders o on o.id = i.order_id
where i.status in ('nueva', 'en_proceso', 'atendida_en_verificacion', 'reabierta')
  and i.created_at >= now() - interval '30 minutes'
group by o.country, o.city, o.merchant_name, o.currency
having count(i.id) >= 3;

-- 6) Vista auditable de ROI verificada por país y moneda (NIO y GTQ NUNCA se suman)
-- Migración dedup_roi_verified_summary_by_order_id (2026-12-23): montos deduplicados por order_id.
create or replace view public.roi_verified_summary
with (security_invoker = true) as
with latest_action as (
  select distinct on (a.incident_id) a.*
  from public.agent_actions a
  order by a.incident_id, a.created_at desc, a.id desc
),
verif_por_orden as (
  select distinct on (i.order_id)
    i.order_id, o.country, o.currency, o.amount
  from public.incidents i
  join public.orders o on o.id = i.order_id
  where i.status = 'atendida_en_verificacion' and i.verification_status = 'en_espera'
  order by i.order_id, coalesce(i.sent_at, i.created_at) desc, i.id desc
),
protegido_por_orden as (
  select distinct on (i.order_id)
    i.order_id, o.country, o.currency,
    greatest(o.amount - coalesce(i.compensation_cost, 0), 0) as neto
  from public.incidents i
  join public.orders o on o.id = i.order_id
  where i.verification_status = 'verificada_rescatada' and o.status = 'entregada'
  order by i.order_id, coalesce(i.verified_at, i.sent_at, i.created_at) desc, i.id desc
),
perdido_por_orden as (
  select distinct on (i.order_id)
    i.order_id, o.country, o.currency, o.amount
  from public.incidents i
  join public.orders o on o.id = i.order_id
  where i.verification_status = 'perdida_cancelada'
  order by i.order_id, coalesce(i.verified_at, i.created_at) desc, i.id desc
),
montos as (
  select country, currency,
    sum(v_verif) as valor_en_verificacion,
    sum(v_prot) as valor_protegido,
    sum(v_perd) as valor_perdido
  from (
    select country, currency, amount as v_verif, 0::numeric as v_prot, 0::numeric as v_perd from verif_por_orden
    union all
    select country, currency, 0::numeric, neto, 0::numeric from protegido_por_orden
    union all
    select country, currency, 0::numeric, 0::numeric, amount from perdido_por_orden
  ) u
  group by country, currency
)
select
  o.country,
  o.currency,
  count(distinct i.id) filter (
    where a.id is not null or i.status in ('atendida_en_verificacion', 'resuelta', 'reabierta')
  )::int as incidencias_atendidas,
  count(distinct i.id) filter (
    where i.status = 'atendida_en_verificacion' and i.verification_status = 'en_espera'
  )::int as en_verificacion_count,
  coalesce(max(m.valor_en_verificacion), 0)::numeric(12,2) as valor_en_verificacion,
  count(distinct i.id) filter (
    where i.verification_status = 'verificada_rescatada' and o.status = 'entregada'
  )::int as verificadas_rescatadas_count,
  coalesce(max(m.valor_protegido), 0)::numeric(12,2) as valor_protegido_neto_confirmado,
  count(distinct i.id) filter (
    where i.verification_status = 'perdida_cancelada'
  )::int as perdidas_canceladas_count,
  coalesce(max(m.valor_perdido), 0)::numeric(12,2) as valor_perdido,
  count(distinct i.id) filter (
    where i.verification_status = 'reabierta'
  )::int as reabiertas_count,
  round(
    100.0 * count(distinct i.id) filter (
      where i.verification_status = 'verificada_rescatada' and o.status = 'entregada'
    )
    / nullif(
      count(distinct i.id) filter (
        where (i.verification_status = 'verificada_rescatada' and o.status = 'entregada')
           or i.verification_status = 'perdida_cancelada'
      ), 0
    ), 1
  ) as tasa_rescate_real_pct,
  round(
    100.0 * count(distinct i.id) filter (where i.draft_edited = false)
    / nullif(count(distinct i.id) filter (where i.draft_edited is not null), 0),
    1
  ) as tasa_aprobacion_sin_edicion_pct,
  round(
    avg(extract(epoch from (i.sent_at - i.created_at)) / 60.0) filter (where i.sent_at is not null),
    1
  ) as avg_response_minutes_real,
  round(
    coalesce(sum(
      case
        when i.sent_at is not null then
          greatest(
            0,
            (case
              when lower(coalesce(a.category, '')) in ('pago', 'fraude', 'cobro') then 12.0
              when lower(coalesce(a.category, '')) in ('entrega', 'retraso', 'direccion') then 6.0
              else 9.0
            end)
            - greatest(0, extract(epoch from (i.sent_at - i.created_at)) / 60.0)
          )
        when a.id is not null then coalesce(a.minutes_saved, 0)
        else 0
      end
    ), 0),
    1
  ) as minutos_ahorrados_sql,
  count(distinct i.id) filter (where a.analysis_source = 'fallback_rules')::int as fallback_executions_count
from public.incidents i
join public.orders o on o.id = i.order_id
left join latest_action a on a.incident_id = i.id
left join montos m on m.country = o.country and m.currency = o.currency
group by o.country, o.currency;


-- 7) Vista de ROI legacy compatible (separada por moneda)
create or replace view public.roi_summary
with (security_invoker = true) as
with latest_action as (
  select distinct on (a.incident_id) a.*
  from public.agent_actions a
  order by a.incident_id, a.created_at desc, a.id desc
)
select
  o.currency,
  count(distinct a.incident_id) as incidencias_atendidas,
  coalesce(sum(a.minutes_saved), 0) as minutos_ahorrados,
  coalesce(sum(
    case
      when i.verification_status = 'verificada_rescatada' and o.status = 'entregada'
        then greatest(o.amount - coalesce(i.compensation_cost, 0), 0)
      when i.status = 'resuelta' and i.verification_status = 'en_espera'
        then a.protected_value
      else 0
    end
  ), 0) as valor_protegido
from latest_action a
join public.incidents i on i.id = a.incident_id
left join public.orders o on o.id = i.order_id
group by o.currency;

-- Seguridad: solo lectura pública para la web app (clave publishable). Sin políticas de escritura para anon.
alter table public.orders        enable row level security;
alter table public.incidents     enable row level security;
alter table public.agent_actions enable row level security;

drop policy if exists "lectura publica demo" on public.orders;
drop policy if exists "lectura publica demo" on public.incidents;
drop policy if exists "lectura publica demo" on public.agent_actions;
create policy "lectura publica demo" on public.orders        for select to anon using (true);
create policy "lectura publica demo" on public.incidents     for select to anon using (true);
create policy "lectura publica demo" on public.agent_actions for select to anon using (true);

grant usage on schema public to anon, authenticated;
grant select on public.orders, public.incidents, public.agent_actions to anon, authenticated;
grant select on public.incident_context, public.cascade_alerts, public.roi_verified_summary, public.roi_summary to anon, authenticated;


-- Migración add_customer_phone_demo_field (2026-12-23):
-- Al agregar customer_phone junto a customer_name en incident_context, la vista se recreó con DROP + CREATE
-- (CREATE OR REPLACE no permite insertar columnas en medio), manteniendo security_invoker = true y los GRANT SELECT.
