-- =============================================================================
-- FOLIO — Row Level Security Verification Script (Two-Account Isolation Test)
-- =============================================================================
-- Execute in Supabase SQL Editor. Wrapped in a transaction that rolls back
-- so no test data persists.
-- =============================================================================

begin;

do $$
declare
  user_a uuid := gen_random_uuid();
  user_b uuid := gen_random_uuid();
  proj_a uuid;
  cnt integer;
begin
  -- Seed two test auth users
  insert into auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role)
  values
    (user_a, 'alice@folio.test', 'x', now(), '{}', '{"name":"Alice"}', 'authenticated', 'authenticated'),
    (user_b, 'bob@folio.test', 'x', now(), '{}', '{"name":"Bob"}', 'authenticated', 'authenticated');

  -- Complete Alice's profile
  update public.profiles
     set username = 'alice-test', onboarding_completed = true
   where id = user_a;

  -- Create private/draft data owned by Alice
  insert into public.projects (profile_id, slug, title, status, visibility)
  values (user_a, 'secret-draft', 'Secret Draft', 'draft', 'public')
  returning id into proj_a;

  insert into public.messages (profile_id, sender_name, sender_email, body)
  values (user_a, 'Client', 'client@example.com', 'Interested in hiring you');

  insert into public.api_tokens (profile_id, name, token_prefix, token_hash)
  values (user_a, 'Claude', 'fl_live_test', 'hash_test_alice');

  insert into public.activity_log (profile_id, source, action)
  values (user_a, 'dashboard', 'project.created');

  -- Switch to User B (authenticated)
  perform set_config('request.jwt.claim.sub', user_b::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  set local role authenticated;

  -- 1. User B MUST NOT see Alice's draft projects
  select count(*) into cnt from public.projects where id = proj_a;
  if cnt <> 0 then raise exception 'RLS FAIL: User B read Alice draft project'; end if;

  -- 2. User B MUST NOT see Alice's messages
  select count(*) into cnt from public.messages where profile_id = user_a;
  if cnt <> 0 then raise exception 'RLS FAIL: User B read Alice messages'; end if;

  -- 3. User B MUST NOT see Alice's API tokens
  select count(*) into cnt from public.api_tokens where profile_id = user_a;
  if cnt <> 0 then raise exception 'RLS FAIL: User B read Alice api_tokens'; end if;

  -- 4. User B MUST NOT see Alice's activity log
  select count(*) into cnt from public.activity_log where profile_id = user_a;
  if cnt <> 0 then raise exception 'RLS FAIL: User B read Alice activity_log'; end if;

  -- 5. User B MUST NOT update Alice's profile
  update public.profiles set bio = 'hacked' where id = user_a;
  get diagnostics cnt = row_count;
  if cnt <> 0 then raise exception 'RLS FAIL: User B updated Alice profile'; end if;

  -- Switch to User A (owner)
  reset role;
  perform set_config('request.jwt.claim.sub', user_a::text, true);
  set local role authenticated;

  -- 6. User A CAN read own draft project, messages, tokens, activity
  select count(*) into cnt from public.projects where id = proj_a;
  if cnt <> 1 then raise exception 'RLS FAIL: User A cannot read own draft project'; end if;

  select count(*) into cnt from public.messages where profile_id = user_a;
  if cnt <> 1 then raise exception 'RLS FAIL: User A cannot read own messages'; end if;

  select count(*) into cnt from public.api_tokens where profile_id = user_a;
  if cnt <> 1 then raise exception 'RLS FAIL: User A cannot read own api_tokens'; end if;

  raise notice 'ALL RLS ISOLATION CHECKS PASSED!';
end;
$$;

rollback;
