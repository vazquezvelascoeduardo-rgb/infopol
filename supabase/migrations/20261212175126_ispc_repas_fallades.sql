-- Repàs privat compartit entre la web i l'app: només identificadors, mai enunciats.
create table public.ispc_review (
 user_id uuid not null references auth.users(id) on delete cascade,
 question_id text not null references public.ispc_questions(id),
 topic_slug text not null references public.ispc_topics(slug),
 pending boolean not null,
 answered_at bigint not null check (answered_at > 0),
 primary key (user_id, question_id)
);
create index ispc_review_topic_idx on public.ispc_review(user_id, topic_slug);
create index ispc_review_question_idx on public.ispc_review(question_id);
create index ispc_review_slug_idx on public.ispc_review(topic_slug);
alter table public.ispc_review enable row level security;
revoke all on public.ispc_review from anon;
grant select,insert,update on public.ispc_review to authenticated;
create policy "Consulta del repas propi" on public.ispc_review for select to authenticated using (
 user_id = (select auth.uid()) and exists(select 1 from public.ispc_access a where a.user_id=(select auth.uid()) and a.active)
);
create policy "Alta del repas propi" on public.ispc_review for insert to authenticated with check (
 user_id = (select auth.uid()) and exists(select 1 from public.ispc_questions q where q.id=question_id and q.topic_slug=ispc_review.topic_slug and q.reviewed)
);
create policy "Actualitzacio del repas propi" on public.ispc_review for update to authenticated using (
 user_id = (select auth.uid()) and exists(select 1 from public.ispc_access a where a.user_id=(select auth.uid()) and a.active)
) with check (
 user_id = (select auth.uid()) and exists(select 1 from public.ispc_questions q where q.id=question_id and q.topic_slug=ispc_review.topic_slug and q.reviewed)
);
create function public.ispc_save_review(entries jsonb) returns void
language sql security invoker set search_path = '' as $$
 insert into public.ispc_review(user_id,question_id,topic_slug,pending,answered_at)
 select x.user_id, x.question_id,x.topic_slug,x.pending,x.answered_at
 from jsonb_to_recordset(entries) as x(user_id uuid,question_id text,topic_slug text,pending boolean,answered_at bigint)
 join public.ispc_questions q on q.id=x.question_id and q.topic_slug=x.topic_slug and q.reviewed
 on conflict (user_id,question_id) do update
 set pending=excluded.pending,answered_at=excluded.answered_at
 where excluded.answered_at > ispc_review.answered_at;
$$;
revoke all on function public.ispc_save_review(jsonb) from public, anon;
grant execute on function public.ispc_save_review(jsonb) to authenticated;
