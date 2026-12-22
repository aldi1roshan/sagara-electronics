-- Read models. Every view is SECURITY INVOKER: the caller's row level security applies.

create view public.product_catalog with (security_invoker = true) as
select
  p.id, p.slug, p.sku, p.model, p.status, p.availability, p.is_featured,
  p.regular_price, p.promo_price, p.effective_price, p.currency,
  p.created_at, p.updated_at, p.published_at,
  p.brand_id, b.name as brand_name, b.slug as brand_slug,
  p.category_id, c.slug as category_slug, cti.name as category_name_id, cte.name as category_name_en,
  coalesce(ti.name, '') as name_id, coalesce(te.name, '') as name_en,
  (select i.storage_path from public.product_images i where i.product_id = p.id order by i.sort_order limit 1) as image_path,
  lower(concat_ws(' ', ti.name, te.name, p.sku, p.model, b.name)) as search_text
from public.products p
join public.brands b on b.id = p.brand_id
join public.categories c on c.id = p.category_id
join public.category_translations cti on cti.category_id = c.id and cti.locale = 'id'
join public.category_translations cte on cte.category_id = c.id and cte.locale = 'en'
left join public.product_translations ti on ti.product_id = p.id and ti.locale = 'id'
left join public.product_translations te on te.product_id = p.id and te.locale = 'en';

create view public.category_overview with (security_invoker = true) as
select c.id, c.slug, c.image_path, c.sort_order, c.archived_at,
  ti.name as name_id, te.name as name_en, ti.description as description_id, te.description as description_en,
  (select count(*) from public.products p where p.category_id = c.id and p.status <> 'ARCHIVED')::integer as product_count
from public.categories c
join public.category_translations ti on ti.category_id = c.id and ti.locale = 'id'
join public.category_translations te on te.category_id = c.id and te.locale = 'en';

create view public.brand_overview with (security_invoker = true) as
select b.id, b.name, b.slug, b.logo_path, b.description_id, b.description_en, b.is_active,
  (select count(*) from public.products p where p.brand_id = b.id and p.status <> 'ARCHIVED')::integer as product_count
from public.brands b;

create view public.inquiry_overview with (security_invoker = true) as
select i.id, i.inquiry_number, i.status, i.customer_id, i.assigned_to, i.submitted_at, i.updated_at,
  i.contact_name, i.contact_company, i.contact_email,
  s.item_count, s.total_quantity, s.total_value,
  lower(concat_ws(' ', i.inquiry_number, i.contact_name, i.contact_company, i.contact_email)) as search_text
from public.inquiries i
cross join lateral (
  select count(*)::integer as item_count, coalesce(sum(x.quantity), 0)::integer as total_quantity,
         coalesce(sum(x.quantity * x.unit_price_snapshot), 0) as total_value
  from public.inquiry_items x where x.inquiry_id = i.id) s;

create view public.customer_overview with (security_invoker = true) as
select c.*, s.inquiry_count, s.open_count, s.won_count, s.last_inquiry_at,
  lower(concat_ws(' ', c.full_name, c.company_name, c.email, c.phone)) as search_text
from public.customers c
cross join lateral (
  select count(*)::integer as inquiry_count,
         count(*) filter (where i.status not in ('WON', 'LOST', 'CLOSED'))::integer as open_count,
         count(*) filter (where i.status = 'WON')::integer as won_count,
         max(i.submitted_at) as last_inquiry_at
  from public.inquiries i where i.customer_id = c.id) s;

create view public.inquiry_activity with (security_invoker = true) as
select h.id, h.inquiry_id, i.inquiry_number, i.contact_company, 'STATUS'::text as kind, h.changed_by as actor_id,
  h.previous_status, h.new_status, h.description as detail, h.created_at
from public.inquiry_status_history h join public.inquiries i on i.id = h.inquiry_id
union all
select n.id, n.inquiry_id, i.inquiry_number, i.contact_company, 'NOTE', n.author_id, null, null, n.body, n.created_at
from public.inquiry_internal_notes n join public.inquiries i on i.id = n.inquiry_id
union all
select f.id, f.inquiry_id, i.inquiry_number, i.contact_company, 'FOLLOW_UP', f.author_id, null, null, f.summary, f.created_at
from public.inquiry_follow_ups f join public.inquiries i on i.id = f.inquiry_id;

-- Charts for a date range (inclusive, Asia/Jakarta calendar days).
create function public.inquiry_analytics(p_from date, p_to date) returns jsonb
language sql stable security invoker set search_path = '' as $$
  with scoped as (
    select i.id, i.status, (i.submitted_at at time zone 'Asia/Jakarta')::date as day
    from public.inquiries i
    where i.submitted_at >= (p_from::timestamp at time zone 'Asia/Jakarta')
      and i.submitted_at < ((p_to + 1)::timestamp at time zone 'Asia/Jakarta')),
  days as (select d::date as day from generate_series(p_from, p_to, interval '1 day') d),
  activity as (
    select a.kind, (a.created_at at time zone 'Asia/Jakarta')::date as day
    from public.inquiry_activity a
    where a.created_at >= (p_from::timestamp at time zone 'Asia/Jakarta')
      and a.created_at < ((p_to + 1)::timestamp at time zone 'Asia/Jakarta'))
  select jsonb_build_object(
    'volume', (select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'count',
        (select count(*) from scoped s where s.day = d.day)) order by d.day), '[]') from days d),
    'statuses', (select coalesce(jsonb_agg(jsonb_build_object('status', t.status, 'count', t.n)), '[]')
      from (select status, count(*) n from scoped group by status) t),
    'activity', (select coalesce(jsonb_agg(jsonb_build_object('day', d.day,
        'STATUS', (select count(*) from activity a where a.day = d.day and a.kind = 'STATUS'),
        'NOTE', (select count(*) from activity a where a.day = d.day and a.kind = 'NOTE'),
        'FOLLOW_UP', (select count(*) from activity a where a.day = d.day and a.kind = 'FOLLOW_UP')) order by d.day), '[]') from days d),
    'products', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from (
        select x.product_id, x.sku_snapshot as sku, max(x.product_name_id) as name_id, max(x.product_name_en) as name_en,
               sum(x.quantity)::integer as quantity, count(distinct x.inquiry_id)::integer as inquiries
        from public.inquiry_items x join scoped s on s.id = x.inquiry_id
        group by x.product_id, x.sku_snapshot
        order by inquiries desc, quantity desc, sku limit 8) t))
$$;
