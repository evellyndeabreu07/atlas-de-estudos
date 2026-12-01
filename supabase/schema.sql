begin;
create table public.atlas_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('teacher','student')),
  teacher_id uuid references public.atlas_profiles(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 120),
  email text not null,
  check ((role='teacher' and teacher_id is null) or (role='student' and teacher_id is not null and teacher_id<>id))
);
create index atlas_class on public.atlas_profiles(teacher_id);
create table public.atlas_records (
  owner_id uuid not null references public.atlas_profiles(id) on delete cascade,
  kind text not null check (kind in ('attempts','drafts','time','access','activities','tasks','questions','materials','settings')),
  id text not null check (length(id) between 1 and 512),
  payload jsonb not null check (jsonb_typeof(payload)='object'),
  primary key(owner_id,kind,id)
);
alter table public.atlas_profiles enable row level security;
alter table public.atlas_records enable row level security;
revoke all on public.atlas_profiles,public.atlas_records from public,anon,authenticated;
grant select on public.atlas_profiles,public.atlas_records to authenticated;
grant all on public.atlas_profiles,public.atlas_records to service_role;
create policy atlas_read_profile on public.atlas_profiles for select to authenticated
  using (id=auth.uid() or teacher_id=auth.uid());
create policy atlas_read_record on public.atlas_records for select to authenticated using (
  owner_id=auth.uid() or exists(select 1 from public.atlas_profiles p where p.id=owner_id and p.teacher_id=auth.uid())
  or (kind in ('questions','materials','settings') and exists(select 1 from public.atlas_profiles p where p.id=auth.uid() and p.teacher_id=owner_id))
);

-- A student profile is provisioned in the same transaction as the Auth account.
-- Only Auth administrators can set raw_app_meta_data.
create function public.atlas_new_user() returns trigger language plpgsql security definer set search_path='' as $$
declare parent_id uuid;
begin
  if new.raw_app_meta_data->>'atlas_role'='student' then
    parent_id := (new.raw_app_meta_data->>'atlas_teacher')::uuid;
    if not exists(select 1 from public.atlas_profiles where id=parent_id and role='teacher') then
      raise exception 'Turma inválida';
    end if;
    insert into public.atlas_profiles values(new.id,'student',parent_id,new.raw_app_meta_data->>'atlas_name',new.email);
  end if;
  return new;
end $$;
revoke all on function public.atlas_new_user() from public,anon,authenticated;
create trigger atlas_on_auth_user after insert on auth.users for each row execute function public.atlas_new_user();

create function public.atlas_write(p_owner uuid,p_kind text,p_id text,p_data jsonb,p_delete boolean default false)
returns void language plpgsql security definer set search_path='' as $$
declare me public.atlas_profiles; target public.atlas_profiles; previous jsonb;
  shared boolean := p_kind in ('questions','materials','settings');
  completion text[] := array['done','completed','status','completedAt'];
begin
  select * into me from public.atlas_profiles where id=auth.uid();
  select * into target from public.atlas_profiles where id=p_owner for share;
  if me.id is null or target.id is null or shared<>(target.role='teacher') then raise exception 'Acesso negado' using errcode='42501'; end if;
  if me.role='teacher' then
    if p_owner<>me.id and target.teacher_id is distinct from me.id then raise exception 'Acesso negado' using errcode='42501'; end if;
  elsif p_owner<>me.id or shared then raise exception 'Acesso negado' using errcode='42501';
  end if;
  if p_delete then
    if me.role='student' and p_kind not in ('drafts','activities') then raise exception 'Histórico protegido' using errcode='42501'; end if;
    delete from public.atlas_records where owner_id=p_owner and kind=p_kind and id=p_id;
  elsif me.role='student' and p_kind in ('attempts','access','time') then
    insert into public.atlas_records values(p_owner,p_kind,p_id,p_data);
  elsif me.role='student' and p_kind='tasks' then
    select payload into previous from public.atlas_records where owner_id=p_owner and kind=p_kind and id=p_id for update;
    if previous is null or (previous-completion)<>(p_data-completion) then raise exception 'Tarefa protegida' using errcode='42501'; end if;
    update public.atlas_records set payload=p_data where owner_id=p_owner and kind=p_kind and id=p_id;
  else
    insert into public.atlas_records values(p_owner,p_kind,p_id,p_data)
    on conflict(owner_id,kind,id) do update set payload=excluded.payload;
  end if;
end $$;
create function public.atlas_rename(p_owner uuid,p_name text) returns void
language plpgsql security definer set search_path='' as $$
begin
  update public.atlas_profiles set name=trim(p_name) where id=p_owner and teacher_id=auth.uid() and role='student';
  if not found then raise exception 'Acesso negado' using errcode='42501'; end if;
end $$;
create function public.atlas_clear(p_owner uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not exists(select 1 from public.atlas_profiles where id=p_owner and teacher_id=auth.uid() and role='student' for update)
  then raise exception 'Acesso negado' using errcode='42501'; end if;
  delete from public.atlas_records where owner_id=p_owner and kind in ('attempts','drafts','access','time','activities');
  update public.atlas_records set payload=(payload-'completedAt')||jsonb_build_object('done',false,'completed',false,'status','pending')
  where owner_id=p_owner and kind='tasks';
end $$;
revoke all on function public.atlas_write(uuid,text,text,jsonb,boolean), public.atlas_rename(uuid,text),public.atlas_clear(uuid) from public,anon;
grant execute on function public.atlas_write(uuid,text,text,jsonb,boolean), public.atlas_rename(uuid,text),public.atlas_clear(uuid) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('atlas-materials','atlas-materials',false,10485760,array['application/pdf','image/png','image/jpeg','image/webp','text/plain']);
create policy atlas_read_file on storage.objects for select to authenticated using (
 bucket_id='atlas-materials' and exists(select 1 from public.atlas_profiles p where id=auth.uid()
 and (storage.foldername(storage.objects.name))[1]=coalesce(p.teacher_id,p.id)::text));
create policy atlas_add_file on storage.objects for insert to authenticated with check (
 bucket_id='atlas-materials' and exists(select 1 from public.atlas_profiles p where id=auth.uid() and role='teacher'
 and (storage.foldername(storage.objects.name))[1]=p.id::text));
commit;