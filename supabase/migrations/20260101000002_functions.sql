-- Authorization helpers, invariants and transactional business operations.

create schema if not exists app_private;
revoke all on schema app_private from public;
grant usage on schema app_private to anon, authenticated, service_role;

-- ---------------------------------------------------------------- authorization helpers
-- SECURITY DEFINER so policies can consult `profiles` without recursing into its
-- own policies. A deactivated account resolves to no role, which revokes access
-- immediately, even while its access token is still valid.
create function app_private.current_role() returns public.user_role
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = (select auth.uid()) and is_active
$$;

create function app_private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(app_private.current_role() = 'ADMIN', false)
$$;

create function app_private.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select app_private.current_role() is not null
$$;

create function app_private.can_access_inquiry(p_inquiry_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select case app_private.current_role()
    when 'ADMIN' then true
    when 'SALES' then exists (
      select 1 from public.inquiries i
      where i.id = p_inquiry_id and i.assigned_to = (select auth.uid()))
    else false end
$$;

create function app_private.can_access_customer(p_customer_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select case app_private.current_role()
    when 'ADMIN' then true
    when 'SALES' then exists (
      select 1 from public.inquiries i
      where i.customer_id = p_customer_id and i.assigned_to = (select auth.uid()))
    else false end
$$;

create function app_private.is_product_public(p_product_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.products p
    join public.brands b on b.id = p.brand_id and b.is_active
    join public.categories c on c.id = p.category_id and c.archived_at is null
    where p.id = p_product_id and p.status = 'PUBLISHED')
$$;

grant execute on all functions in schema app_private to anon, authenticated, service_role;

-- ---------------------------------------------------------------- profiles
-- The role comes from app_metadata, which only the service role can write. A
-- self-service sign-up therefore never yields a staff profile.
-- Supabase Auth inserts the user first and stores app_metadata in a second
-- statement, hence the trigger on both events. It also keeps role and email in sync.
create function app_private.sync_staff_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.raw_app_meta_data ->> 'role' in ('ADMIN', 'SALES') then
    insert into public.profiles (id, email, full_name, phone, role)
    values (
      new.id, new.email,
      coalesce(nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1) || ' user'),
      nullif(btrim(new.raw_user_meta_data ->> 'phone'), ''),
      (new.raw_app_meta_data ->> 'role')::public.user_role)
    on conflict (id) do update set role = excluded.role, email = excluded.email
      where (profiles.role, profiles.email) is distinct from (excluded.role, excluded.email);
  end if;
  return new;
end $$;
create trigger sync_staff_profile after insert or update of raw_app_meta_data, email on auth.users
  for each row execute function app_private.sync_staff_profile();

create function app_private.guard_last_admin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.role = 'ADMIN' and old.is_active and (new.role <> 'ADMIN' or not new.is_active) then
    perform pg_advisory_xact_lock(hashtext('last-admin'));
    if not exists (select 1 from public.profiles
                   where role = 'ADMIN' and is_active and id <> old.id) then
      raise exception 'LAST_ADMIN';
    end if;
  end if;
  return new;
end $$;
create trigger guard_last_admin before update on public.profiles
  for each row execute function app_private.guard_last_admin();

-- Name lookup for history and notes without exposing emails or phone numbers.
create function public.get_staff_directory()
returns table (id uuid, full_name text, role public.user_role)
language sql stable security definer set search_path = '' as $$
  select p.id, p.full_name, p.role from public.profiles p where app_private.is_staff()
$$;

-- ---------------------------------------------------------------- products
create function app_private.stamp_product_status() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'PUBLISHED' and new.published_at is null then new.published_at := now(); end if;
  if new.status = 'ARCHIVED' then new.archived_at := coalesce(new.archived_at, now());
  else new.archived_at := null; end if;
  return new;
end $$;
create trigger stamp_product_status before insert or update on public.products
  for each row execute function app_private.stamp_product_status();

create function app_private.assert_publishable(p_product_id uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.products where id = p_product_id and status = 'PUBLISHED') then
    return;
  end if;
  if (select count(*) from public.product_translations
      where product_id = p_product_id and btrim(name) <> '' and btrim(description) <> '') < 2 then
    raise exception 'PUBLISH_TRANSLATIONS_INCOMPLETE';
  end if;
  if not exists (select 1 from public.product_images where product_id = p_product_id) then
    raise exception 'PUBLISH_IMAGE_REQUIRED';
  end if;
  if not exists (select 1 from public.product_specifications where product_id = p_product_id) then
    raise exception 'PUBLISH_SPECS_REQUIRED';
  end if;
end $$;

create function app_private.check_publishable_product() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform app_private.assert_publishable(new.id);
  return null;
end $$;
create function app_private.check_publishable_child() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform app_private.assert_publishable(old.product_id);
  return null;
end $$;

-- Deferred: a save may touch several tables and is judged as a whole.
create constraint trigger product_publishable after insert or update on public.products
  deferrable initially deferred for each row execute function app_private.check_publishable_product();
create constraint trigger product_publishable after update or delete on public.product_translations
  deferrable initially deferred for each row execute function app_private.check_publishable_child();
create constraint trigger product_publishable after delete on public.product_images
  deferrable initially deferred for each row execute function app_private.check_publishable_child();
create constraint trigger product_publishable after delete on public.product_specifications
  deferrable initially deferred for each row execute function app_private.check_publishable_child();

-- SECURITY INVOKER: row level security still decides who may write.
create function public.save_product(p_id uuid, p jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid := p_id;
begin
  if v_id is null then
    insert into public.products (sku, model, slug, brand_id, category_id, regular_price, promo_price,
                                 availability, status, is_featured, created_by)
    values (p ->> 'sku', p ->> 'model', p ->> 'slug', (p ->> 'brand_id')::uuid, (p ->> 'category_id')::uuid,
            (p ->> 'regular_price')::numeric, (p ->> 'promo_price')::numeric,
            (p ->> 'availability')::public.product_availability, (p ->> 'status')::public.product_status,
            (p ->> 'is_featured')::boolean, auth.uid())
    returning id into v_id;
  else
    update public.products set
      sku = p ->> 'sku', model = p ->> 'model', slug = p ->> 'slug',
      brand_id = (p ->> 'brand_id')::uuid, category_id = (p ->> 'category_id')::uuid,
      regular_price = (p ->> 'regular_price')::numeric, promo_price = (p ->> 'promo_price')::numeric,
      availability = (p ->> 'availability')::public.product_availability,
      status = (p ->> 'status')::public.product_status, is_featured = (p ->> 'is_featured')::boolean
    where id = v_id;
    if not found then raise exception 'NOT_FOUND'; end if;
  end if;

  insert into public.product_translations
    (product_id, locale, name, description, highlights, seo_title, seo_description)
  select v_id, t.locale, t.name, t.description, coalesce(t.highlights, '{}'), coalesce(t.seo_title, ''), coalesce(t.seo_description, '')
  from jsonb_to_recordset(p -> 'translations') as t(
    locale public.app_locale, name text, description text, highlights text[], seo_title text, seo_description text)
  on conflict (product_id, locale) do update set
    name = excluded.name, description = excluded.description, highlights = excluded.highlights,
    seo_title = excluded.seo_title, seo_description = excluded.seo_description;

  delete from public.product_specifications where product_id = v_id;
  insert into public.product_specifications (product_id, name_id, name_en, value_id, value_en, sort_order)
  select v_id, s.value ->> 'name_id', s.value ->> 'name_en', s.value ->> 'value_id', s.value ->> 'value_en', s.ordinality::integer
  from jsonb_array_elements(p -> 'specifications') with ordinality s;

  delete from public.product_images where product_id = v_id;
  insert into public.product_images (product_id, storage_path, alt_id, alt_en, sort_order)
  select v_id, i.value ->> 'storage_path', coalesce(i.value ->> 'alt_id', ''), coalesce(i.value ->> 'alt_en', ''), i.ordinality::integer
  from jsonb_array_elements(p -> 'images') with ordinality i;

  set constraints all immediate;
  return v_id;
end $$;

create function public.save_category(p_id uuid, p jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare v_id uuid := p_id;
begin
  if v_id is null then
    insert into public.categories (slug, image_path, sort_order)
    values (p ->> 'slug', p ->> 'image_path', (p ->> 'sort_order')::integer) returning id into v_id;
  else
    update public.categories set slug = p ->> 'slug', image_path = p ->> 'image_path',
      sort_order = (p ->> 'sort_order')::integer where id = v_id;
    if not found then raise exception 'NOT_FOUND'; end if;
  end if;
  insert into public.category_translations (category_id, locale, name, description)
  values (v_id, 'id', p ->> 'name_id', p ->> 'description_id'),
         (v_id, 'en', p ->> 'name_en', p ->> 'description_en')
  on conflict (category_id, locale) do update set name = excluded.name, description = excluded.description;
  return v_id;
end $$;

-- ---------------------------------------------------------------- abuse control
-- Returns true when the call is allowed. Recorded in its own transaction so that
-- failed submissions count too.
create function public.consume_rate_limit(p_bucket text, p_max integer, p_window_seconds integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_count integer;
begin
  perform pg_advisory_xact_lock(hashtext(p_bucket));
  delete from public.rate_limit_events where created_at < now() - interval '1 day';
  select count(*) into v_count from public.rate_limit_events
  where bucket = p_bucket and created_at > now() - make_interval(secs => p_window_seconds);
  if v_count >= p_max then return false; end if;
  insert into public.rate_limit_events (bucket) values (p_bucket);
  return true;
end $$;

-- ---------------------------------------------------------------- inquiries
create function app_private.set_inquiry_number() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.inquiry_number = '' then
    new.inquiry_number := 'INQ-' || to_char(new.submitted_at at time zone 'Asia/Jakarta', 'YYYYMM') || '-'
      || lpad(nextval('public.inquiry_number_seq')::text, 5, '0');
  end if;
  return new;
end $$;
create trigger set_inquiry_number before insert on public.inquiries
  for each row execute function app_private.set_inquiry_number();

-- The only way a visitor's inquiry enters the database. Executable by the
-- service role alone, so the application's validation, honeypot and rate limit
-- cannot be bypassed by calling the Data API directly.
create function public.submit_inquiry(
  p_submission_key uuid, p_full_name text, p_company_name text, p_email text, p_phone text,
  p_country text, p_message text, p_locale public.app_locale, p_items jsonb
) returns table (inquiry_id uuid, inquiry_number text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_email text := lower(btrim(p_email));
  v_customer_id uuid;
  v_id uuid;
  v_number text;
  v_signature text;
  v_requested integer;
  v_available integer;
begin
  perform pg_advisory_xact_lock(hashtext(v_email));

  -- A retried request returns the original result instead of a second inquiry.
  select i.id, i.inquiry_number into v_id, v_number
  from public.inquiries i where i.submission_key = p_submission_key;
  if found then return query select v_id, v_number; return; end if;

  select count(*), md5(string_agg(x.product_id || ':' || x.quantity, ',' order by x.product_id))
    into v_requested, v_signature
  from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer);
  if v_requested not between 1 and 50 then raise exception 'INVALID_ITEMS'; end if;

  select count(distinct x.product_id) into v_available
  from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer)
  where app_private.is_product_public(x.product_id) and x.quantity between 1 and 9999;
  if v_available <> v_requested then raise exception 'PRODUCT_UNAVAILABLE'; end if;

  insert into public.customers (full_name, company_name, email, phone, country)
  values (btrim(p_full_name), btrim(p_company_name), btrim(p_email), btrim(p_phone), p_country)
  on conflict (email_normalized) do nothing;
  select c.id into strict v_customer_id from public.customers c where c.email_normalized = v_email;

  if exists (select 1 from public.inquiries i
             where i.customer_id = v_customer_id and i.items_signature = v_signature
               and i.submitted_at > now() - interval '10 minutes') then
    raise exception 'DUPLICATE_INQUIRY';
  end if;

  insert into public.inquiries (customer_id, message, contact_name, contact_company,
    contact_email, contact_phone, contact_country, locale, privacy_consent_at, submission_key, items_signature)
  values (v_customer_id, btrim(coalesce(p_message, '')), btrim(p_full_name), btrim(p_company_name),
    btrim(p_email), btrim(p_phone), p_country, p_locale, now(), p_submission_key, v_signature)
  returning id, inquiry_number into v_id, v_number;

  insert into public.inquiry_items (inquiry_id, product_id, product_name_id, product_name_en,
    sku_snapshot, quantity, unit_price_snapshot, currency)
  select v_id, p.id, tid.name, ten.name, p.sku, x.quantity, p.effective_price, p.currency
  from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer)
  join public.products p on p.id = x.product_id
  join public.product_translations tid on tid.product_id = p.id and tid.locale = 'id'
  join public.product_translations ten on ten.product_id = p.id and ten.locale = 'en';

  insert into public.inquiry_status_history (inquiry_id, previous_status, new_status)
  values (v_id, null, 'NEW');

  insert into public.notifications (user_id, type, inquiry_id, data)
  select pr.id, 'INQUIRY_CREATED', v_id,
         jsonb_build_object('inquiry_number', v_number, 'company', btrim(p_company_name))
  from public.profiles pr where pr.role = 'ADMIN' and pr.is_active;

  return query select v_id, v_number;
end $$;

-- Transitions open to Sales. Admins may move an inquiry to any status.
-- Mirrored for the UI in src/features/inquiries/status.ts.
create function app_private.sales_can_transition(p_from public.inquiry_status, p_to public.inquiry_status) returns boolean
language sql immutable set search_path = '' as $$
  select (p_from, p_to) in (
    ('ASSIGNED', 'CONTACTED'), ('ASSIGNED', 'LOST'),
    ('CONTACTED', 'QUOTED'), ('CONTACTED', 'LOST'),
    ('QUOTED', 'CONTACTED'), ('QUOTED', 'WON'), ('QUOTED', 'LOST'),
    ('WON', 'CLOSED'), ('LOST', 'CONTACTED'), ('LOST', 'CLOSED'))
$$;

create function public.change_inquiry_status(
  p_inquiry_id uuid, p_status public.inquiry_status, p_description text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.inquiries;
begin
  if not app_private.can_access_inquiry(p_inquiry_id) then raise exception 'FORBIDDEN'; end if;
  select * into v from public.inquiries where id = p_inquiry_id for update;
  if v.status = p_status then raise exception 'STATUS_UNCHANGED'; end if;
  if p_status = 'ASSIGNED' and v.assigned_to is null then raise exception 'ASSIGNEE_REQUIRED'; end if;
  if not app_private.is_admin() and not app_private.sales_can_transition(v.status, p_status) then
    raise exception 'TRANSITION_NOT_ALLOWED';
  end if;

  update public.inquiries set status = p_status where id = p_inquiry_id;
  insert into public.inquiry_status_history (inquiry_id, previous_status, new_status, changed_by, description)
  values (p_inquiry_id, v.status, p_status, auth.uid(), nullif(btrim(p_description), ''));

  insert into public.notifications (user_id, type, inquiry_id, data)
  select pr.id, 'INQUIRY_STATUS_CHANGED', p_inquiry_id,
         jsonb_build_object('inquiry_number', v.inquiry_number, 'status', p_status)
  from public.profiles pr
  where pr.is_active and pr.id <> auth.uid() and (pr.role = 'ADMIN' or pr.id = v.assigned_to);
end $$;

create function public.assign_inquiry(p_inquiry_id uuid, p_sales_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v public.inquiries;
  v_name text;
  v_next public.inquiry_status;
begin
  if not app_private.is_admin() then raise exception 'FORBIDDEN'; end if;
  select * into v from public.inquiries where id = p_inquiry_id for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  select full_name into v_name from public.profiles where id = p_sales_id and role = 'SALES' and is_active;
  if not found then raise exception 'INVALID_ASSIGNEE'; end if;
  if v.assigned_to = p_sales_id then raise exception 'ASSIGNEE_UNCHANGED'; end if;

  v_next := case when v.status = 'NEW' then 'ASSIGNED'::public.inquiry_status else v.status end;
  update public.inquiries set assigned_to = p_sales_id, assigned_at = now(), status = v_next
  where id = p_inquiry_id;
  insert into public.inquiry_status_history (inquiry_id, previous_status, new_status, changed_by, description)
  values (p_inquiry_id, v.status, v_next, auth.uid(), '→ ' || v_name);
  insert into public.notifications (user_id, type, inquiry_id, data)
  values (p_sales_id, 'INQUIRY_ASSIGNED', p_inquiry_id,
          jsonb_build_object('inquiry_number', v.inquiry_number, 'company', v.contact_company));
end $$;
