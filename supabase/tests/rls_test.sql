-- RLS tests. Each check raises an exception on failure.
\set ON_ERROR_STOP on
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'a@test', '{"display_name":"Asha"}'),
  ('22222222-2222-2222-2222-222222222222', 'b@test', '{}'),
  ('33333333-3333-3333-3333-333333333333', 'admin@test', '{}');
insert into public.admin_users values ('33333333-3333-3333-3333-333333333333');

do $$ begin
  assert (select count(*) from public.profiles) = 3, 'signup trigger creates profiles';
  assert (select display_name from public.profiles where user_id = '11111111-1111-1111-1111-111111111111') = 'Asha';
  assert (select count(*) from public.fashion_preferences) = 3, 'signup trigger creates preferences';
end $$;

-- As user A
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
insert into public.body_analyses (user_id, body_shape_estimate, confidence) values (auth.uid(), 'pear', 0.7);
do $$ begin
  assert (select count(*) from public.profiles) = 1, 'A sees only own profile';
  begin
    insert into public.body_analyses (user_id, body_shape_estimate) values ('22222222-2222-2222-2222-222222222222', 'pear');
    raise exception 'A inserted a row for B';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.admin_users values ('11111111-1111-1111-1111-111111111111');
    raise exception 'A made themselves admin';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.products (platform, product_name, category, normal_product_url, status)
      values ('meesho', 'x', 'tops', 'https://www.meesho.com/x/p/1', 'active');
    raise exception 'A wrote to the catalogue';
  exception when insufficient_privilege then null;
  end;
  assert not public.is_admin(), 'A is not admin';
end $$;

-- As user B: cannot see or change A's analysis
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
update public.body_analyses set body_shape_estimate = 'apple';
delete from public.body_analyses;
do $$ begin
  assert (select count(*) from public.body_analyses) = 0, 'B cannot see A''s analysis';
end $$;

-- As admin: can write catalogue, draft hidden from public
select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false);
insert into public.products (platform, retailer_product_id, product_name, category, normal_product_url, status)
  values ('meesho', 'p1', 'Active top', 'tops', 'https://www.meesho.com/a/p/1', 'active'),
         ('meesho', 'p2', 'Draft top', 'tops', 'https://www.meesho.com/b/p/2', 'draft');
do $$ begin
  assert public.is_admin(), 'admin recognised';
  assert (select count(*) from public.products) = 2, 'admin sees drafts';
  assert (select count(*) from public.body_analyses) = 0, 'admin cannot read user analyses';
  begin
    insert into public.products (platform, product_name, category, normal_product_url, affiliate_status)
      values ('meesho', 'bad', 'tops', 'https://www.meesho.com/c/p/3', 'approved_affiliate');
    raise exception 'approved affiliate without URL was accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.products (platform, product_name, category, normal_product_url)
      values ('meesho', 'bad', 'tops', 'javascript:alert(1)');
    raise exception 'non-https URL accepted';
  exception when check_violation then null;
  end;
end $$;

-- As anonymous visitor
set role anon;
select set_config('request.jwt.claim.sub', '', false);
do $$ begin
  assert (select count(*) from public.products) = 1, 'anon sees only active products';
  begin
    perform count(*) from public.profiles;
    raise exception 'anon could query profiles';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
-- Deleting a user removes all their data
delete from auth.users where id = '11111111-1111-1111-1111-111111111111';
do $$ begin
  assert (select count(*) from public.body_analyses) = 0, 'cascade delete';
  assert (select count(*) from public.profiles) = 2;
end $$;
\echo ALL RLS TESTS PASSED
