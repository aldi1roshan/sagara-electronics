-- Row level security and explicit grants.

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ---------------------------------------------------------------- catalog: public read, admin write
grant select on public.categories, public.category_translations, public.brands, public.products,
  public.product_translations, public.product_images, public.product_specifications,
  public.website_settings, public.product_catalog, public.category_overview, public.brand_overview
  to anon, authenticated;
-- Visitors get every product column except the internal author reference.
revoke select on public.products from anon;
grant select (id, sku, model, slug, brand_id, category_id, regular_price, promo_price, effective_price, currency,
  availability, status, is_featured, published_at, created_at, updated_at) on public.products to anon;
grant insert, update, delete on public.categories, public.category_translations, public.brands, public.products,
  public.product_translations, public.product_images, public.product_specifications to authenticated;
grant update on public.website_settings to authenticated;

create policy "read active categories" on public.categories for select to anon, authenticated
  using (archived_at is null or (select app_private.is_admin()));
create policy "read translations of visible categories" on public.category_translations for select to anon, authenticated
  using (exists (select 1 from public.categories c where c.id = category_id));
create policy "read active brands" on public.brands for select to anon, authenticated
  using (is_active or (select app_private.is_admin()));
create policy "read public products" on public.products for select to anon, authenticated
  using ((select app_private.is_admin()) or (status = 'PUBLISHED'
    and exists (select 1 from public.brands b where b.id = brand_id)
    and exists (select 1 from public.categories c where c.id = category_id)));
create policy "read translations of visible products" on public.product_translations for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id));
create policy "read images of visible products" on public.product_images for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id));
create policy "read specifications of visible products" on public.product_specifications for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id));
create policy "read settings" on public.website_settings for select to anon, authenticated using (true);
create policy "admin updates settings" on public.website_settings for update to authenticated
  using ((select app_private.is_admin())) with check ((select app_private.is_admin()));

do $$
declare t text;
begin
  foreach t in array array['categories','category_translations','brands','products',
      'product_translations','product_images','product_specifications'] loop
    execute format('create policy "admin inserts" on public.%I for insert to authenticated with check ((select app_private.is_admin()))', t);
    execute format('create policy "admin updates" on public.%I for update to authenticated using ((select app_private.is_admin())) with check ((select app_private.is_admin()))', t);
    execute format('create policy "admin deletes" on public.%I for delete to authenticated using ((select app_private.is_admin()))', t);
  end loop;
end $$;

-- ---------------------------------------------------------------- staff only
-- Inquiry, history and customer rows are written solely by the SECURITY DEFINER
-- functions, so status changes cannot skip the history table.
grant select on public.profiles, public.customers, public.inquiries, public.inquiry_items,
  public.inquiry_status_history, public.inquiry_internal_notes, public.inquiry_follow_ups, public.notifications,
  public.inquiry_overview, public.customer_overview, public.inquiry_activity to authenticated;
grant insert (inquiry_id, author_id, body) on public.inquiry_internal_notes to authenticated;
grant insert (inquiry_id, author_id, type, summary, scheduled_at, completed_at) on public.inquiry_follow_ups to authenticated;
grant update (completed_at) on public.inquiry_follow_ups to authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy "read own profile or all as admin" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select app_private.is_admin()));
create policy "read permitted customers" on public.customers for select to authenticated
  using ((select app_private.is_admin()) or app_private.can_access_customer(id));
create policy "read permitted inquiries" on public.inquiries for select to authenticated
  using ((select app_private.is_admin())
    or (assigned_to = (select auth.uid()) and (select app_private.is_staff())));
create policy "read items" on public.inquiry_items for select to authenticated
  using ((select app_private.is_admin()) or app_private.can_access_inquiry(inquiry_id));
create policy "read history" on public.inquiry_status_history for select to authenticated
  using ((select app_private.is_admin()) or app_private.can_access_inquiry(inquiry_id));
create policy "read notes" on public.inquiry_internal_notes for select to authenticated
  using ((select app_private.is_admin()) or app_private.can_access_inquiry(inquiry_id));
create policy "write notes" on public.inquiry_internal_notes for insert to authenticated
  with check (author_id = (select auth.uid()) and app_private.can_access_inquiry(inquiry_id));
create policy "read follow-ups" on public.inquiry_follow_ups for select to authenticated
  using ((select app_private.is_admin()) or app_private.can_access_inquiry(inquiry_id));
create policy "write follow-ups" on public.inquiry_follow_ups for insert to authenticated
  with check (author_id = (select auth.uid()) and app_private.can_access_inquiry(inquiry_id));
create policy "complete follow-ups" on public.inquiry_follow_ups for update to authenticated
  using (app_private.can_access_inquiry(inquiry_id)) with check (app_private.can_access_inquiry(inquiry_id));
create policy "read own notifications" on public.notifications for select to authenticated
  using (user_id = (select auth.uid()) and (select app_private.is_staff()));
create policy "mark own notifications" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant execute on function public.get_staff_directory(), public.save_product(uuid, jsonb), public.save_category(uuid, jsonb),
  public.change_inquiry_status(uuid, public.inquiry_status, text), public.assign_inquiry(uuid, uuid),
  public.inquiry_analytics(date, date) to authenticated;
-- submit_inquiry and consume_rate_limit stay service_role only.

-- ---------------------------------------------------------------- storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('catalog', 'catalog', true, 5242880, array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "admin lists catalog media" on storage.objects for select to authenticated
  using (bucket_id = 'catalog' and (select app_private.is_admin()));
create policy "admin uploads catalog media" on storage.objects for insert to authenticated
  with check (bucket_id = 'catalog' and (select app_private.is_admin()));
create policy "admin updates catalog media" on storage.objects for update to authenticated
  using (bucket_id = 'catalog' and (select app_private.is_admin()));
create policy "admin deletes catalog media" on storage.objects for delete to authenticated
  using (bucket_id = 'catalog' and (select app_private.is_admin()));
