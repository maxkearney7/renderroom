-- Creates a public.profiles row whenever someone signs up in Supabase Auth.
-- Drizzle doesn't manage auth.users (Supabase owns that schema), so this
-- trigger is hand-written rather than generated from db/schema.ts.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
