-- Editor de aulas: conteúdo pedagógico, questionários com gabarito protegido e ordenação.

alter table public.aulas
  add column subtitulo text,
  add column slug text check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  add column duracao_presencial smallint check (duracao_presencial between 0 and 600),
  add column duracao_online smallint check (duracao_online between 0 and 600),
  add column conteudo text,
  add column desafio text,
  add column dicionario text,
  add column encerramento text,
  add column atualizado_em timestamptz not null default now();

-- Dois números trocam de lugar num único comando (ordenação).
alter table public.aulas drop constraint aulas_curso_id_numero_key;
alter table public.aulas add constraint aulas_curso_id_numero_key unique (curso_id, numero) deferrable initially immediate;
create unique index aulas_slug_unico on public.aulas (curso_id, slug) where slug is not null;

-- Perguntas: o aluno matriculado vê enunciado e alternativas, nunca a resposta certa.
create table public.questoes (
  id uuid primary key default gen_random_uuid(),
  aula_id uuid not null references public.aulas (id) on delete cascade,
  ordem smallint not null default 1,
  enunciado text not null,
  alternativas text[] not null check (cardinality(alternativas) between 2 and 6),
  conta_nota boolean not null default true
);
create index questoes_aula on public.questoes (aula_id, ordem);

-- Gabarito separado: só a equipe lê.
create table public.gabaritos (
  questao_id uuid primary key references public.questoes (id) on delete cascade,
  correta smallint not null check (correta >= 0)
);

-- Resultado de cada aluno; gravado só pela função de correção.
create table public.respostas_questionario (
  aula_id uuid not null references public.aulas (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  acertos smallint not null,
  total smallint not null,
  respondido_em timestamptz not null default now(),
  primary key (aula_id, user_id)
);

alter table public.questoes enable row level security;
alter table public.gabaritos enable row level security;
alter table public.respostas_questionario enable row level security;

create policy "Questões: matriculado vê as da aula publicada" on public.questoes for select to authenticated
  using (exists (select 1 from public.aulas a where a.id = aula_id and a.publicada and interno.estudo_o_curso(a.curso_id))
         or (select interno.tem_papel('coordenacao', 'professor')));
create policy "Questões: equipe cuida" on public.questoes for all to authenticated
  using ((select interno.tem_papel('coordenacao', 'professor'))) with check ((select interno.tem_papel('coordenacao', 'professor')));
create policy "Gabaritos: só a equipe" on public.gabaritos for all to authenticated
  using ((select interno.tem_papel('coordenacao', 'professor'))) with check ((select interno.tem_papel('coordenacao', 'professor')));
create policy "Respostas: o aluno vê as suas, a equipe vê todas" on public.respostas_questionario for select to authenticated
  using (user_id = (select auth.uid()) or (select interno.tem_papel('coordenacao', 'professor')));

grant select, insert, update, delete on public.questoes, public.gabaritos to authenticated;
grant select on public.respostas_questionario to authenticated;

-- Correção automática: confere a matrícula, compara com o gabarito e grava o resultado.
create function public.corrigir_questionario(p_aula uuid, p_respostas smallint[]) returns json
language plpgsql security definer set search_path = '' as $$
declare v_acertos int := 0; v_total int := 0; r record; i int := 0;
begin
  if auth.uid() is null or not exists (
    select 1 from public.aulas a where a.id = p_aula and a.publicada and interno.estudo_o_curso(a.curso_id)) then
    raise exception 'sem_acesso';
  end if;
  for r in select q.conta_nota, g.correta from public.questoes q join public.gabaritos g on g.questao_id = q.id
           where q.aula_id = p_aula order by q.ordem, q.id loop
    i := i + 1;
    if r.conta_nota then
      v_total := v_total + 1;
      if p_respostas[i] = r.correta then v_acertos := v_acertos + 1; end if;
    end if;
  end loop;
  insert into public.respostas_questionario (aula_id, user_id, acertos, total)
  values (p_aula, auth.uid(), v_acertos, v_total)
  on conflict (aula_id, user_id) do update set acertos = excluded.acertos, total = excluded.total, respondido_em = now();
  return json_build_object('acertos', v_acertos, 'total', v_total);
end $$;
revoke execute on function public.corrigir_questionario(uuid, smallint[]) from public, anon;
grant execute on function public.corrigir_questionario(uuid, smallint[]) to authenticated;
