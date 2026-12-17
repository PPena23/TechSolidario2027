-- Tech Solidário 2027: estrutura inicial.
--
-- Regras que o próprio banco garante:
--   * no máximo 12 pessoas por turma, mesmo com duas inscrições no mesmo instante;
--   * o visitante não lê nem grava dados pessoais: a inscrição passa pelo servidor (função inscrever);
--   * o aluno só vê os próprios dados e não altera o cadastro nem a foto;
--   * só se matricula quem tem Gmail; menor de 18 anos precisa do responsável.

create schema interno;
comment on schema interno is 'Funções de apoio. Este esquema não fica exposto na API.';

-- ---------------------------------------------------------------- Equipe

create table public.equipe (
  user_id uuid primary key references auth.users (id) on delete cascade,
  nome text not null check (length(trim(nome)) >= 3),
  papel text not null check (papel in ('coordenacao', 'professor', 'comunicacao')),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
comment on column public.equipe.papel is 'comunicacao não tem acesso a dados de alunos.';

-- ---------------------------------------------------------------- Cursos, turmas e aulas

create table public.cursos (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  titulo text not null,
  ordem smallint not null default 0,
  ativo boolean not null default true
);

create table public.turmas (
  id uuid primary key default gen_random_uuid(),
  curso_id text not null references public.cursos (id),
  ciclo text not null,
  inicio date not null,
  fim date not null,
  horario text not null,
  vagas smallint not null default 12 check (vagas between 1 and 13),
  minimo smallint not null default 7 check (minimo >= 1),
  inscricoes_abertas boolean not null default false,
  professor_id uuid references public.equipe (user_id) on delete set null,
  criado_em timestamptz not null default now(),
  unique (curso_id, ciclo),
  check (fim >= inicio),
  check (minimo <= vagas)
);
create index on public.turmas (professor_id);

create table public.aulas (
  id uuid primary key default gen_random_uuid(),
  curso_id text not null references public.cursos (id) on delete cascade,
  numero smallint not null check (numero between 1 and 60),
  titulo text not null,
  entrega text not null default '',
  youtube_id text check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  material_url text check (material_url ~ '^https://'),
  publicada boolean not null default false,
  unique (curso_id, numero)
);

-- ---------------------------------------------------------------- Estudantes

-- O Gmail ignora pontos e o que vem depois do "+": jose.silva@ e josesilva@ são a mesma conta.
create function interno.chave_gmail(email text) returns text
language sql immutable set search_path = '' as $$
  select case when lower(email) ~ '^[^@\s]+@gmail\.com$'
    then replace(split_part(split_part(lower(email), '@', 1), '+', 1), '.', '') || '@gmail.com' end
$$;

create table public.estudantes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  nome text not null check (length(trim(nome)) between 3 and 120),
  telefone text check (telefone ~ '^[0-9]{10,11}$'),
  idade smallint not null check (idade between 10 and 110),
  responsavel text check (length(trim(responsavel)) between 3 and 120),
  endereco text check (length(trim(endereco)) between 3 and 200),
  bairro text check (length(trim(bairro)) between 2 and 80),
  cidade text check (length(trim(cidade)) between 2 and 80),
  gmail text check (gmail is null or interno.chave_gmail(gmail) is not null),
  gmail_chave text generated always as (interno.chave_gmail(gmail)) stored unique,
  experiencia text,
  foto_caminho text unique,
  criado_em timestamptz not null default now(),
  contato_apagado_em timestamptz,
  constraint menor_tem_responsavel check (idade >= 18 or responsavel is not null),
  constraint cadastro_completo check (
    contato_apagado_em is not null
    or (telefone is not null and endereco is not null and bairro is not null and cidade is not null)
  )
);
comment on column public.estudantes.idade is 'Idade informada no dia da inscrição (criado_em).';
comment on column public.estudantes.foto_caminho is 'Opcional. Caminho no espaço privado "fotos". O aluno não troca.';

create table public.inscricoes (
  id uuid primary key default gen_random_uuid(),
  turma_id uuid not null references public.turmas (id),
  estudante_id uuid not null references public.estudantes (id) on delete cascade,
  situacao text not null check (situacao in ('reservada', 'matriculada', 'espera', 'cancelada', 'concluida')),
  alfabetizado boolean not null check (alfabetizado),
  criado_em timestamptz not null default clock_timestamp(),
  chamada_em timestamptz,
  unique (turma_id, estudante_id)
);
create index on public.inscricoes (estudante_id);
create index on public.inscricoes (turma_id, situacao, criado_em);
comment on column public.inscricoes.chamada_em is 'Quando saiu da lista de espera. A equipe precisa avisar a pessoa.';

-- Prova de quem autorizou, quando e qual texto leu.
create table public.consentimentos (
  id uuid primary key default gen_random_uuid(),
  estudante_id uuid not null references public.estudantes (id) on delete cascade,
  versao_politica text not null,
  aceito_por text not null,
  como_responsavel boolean not null,
  aceito_em timestamptz not null default now(),
  revogado_em timestamptz
);
create index on public.consentimentos (estudante_id);

-- ---------------------------------------------------------------- Acompanhamento

create table public.presencas (
  inscricao_id uuid not null references public.inscricoes (id) on delete cascade,
  aula_id uuid not null references public.aulas (id) on delete cascade,
  presente boolean not null,
  registrado_em timestamptz not null default now(),
  primary key (inscricao_id, aula_id)
);
create index on public.presencas (aula_id);

create table public.atividades (
  id uuid primary key default gen_random_uuid(),
  aula_id uuid not null references public.aulas (id) on delete cascade,
  titulo text not null,
  instrucoes text not null default '',
  publicada boolean not null default false
);
create index on public.atividades (aula_id);

create table public.entregas (
  atividade_id uuid not null references public.atividades (id) on delete cascade,
  inscricao_id uuid not null references public.inscricoes (id) on delete cascade,
  resposta text not null default '' check (length(resposta) <= 5000),
  entregue_em timestamptz not null default now(),
  nota numeric(4, 1) check (nota between 0 and 10),
  comentario text,
  primary key (atividade_id, inscricao_id)
);
create index on public.entregas (inscricao_id);

-- Quem mexeu em quê. Não copia os dados pessoais.
create table public.historico (
  id bigint generated always as identity primary key,
  tabela text not null,
  registro_id uuid not null,
  acao text not null,
  por uuid,
  em timestamptz not null default now()
);

-- ---------------------------------------------------------------- Quem pode o quê

create function interno.tem_papel(variadic papeis text[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipe where user_id = auth.uid() and ativo and papel = any (papeis))
$$;

create function interno.leciona_turma(turma uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select interno.tem_papel('professor') and exists (select 1 from public.turmas where id = turma and professor_id = auth.uid())
$$;

create function interno.leciona_para(estudante uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select interno.tem_papel('professor') and exists (
    select 1 from public.inscricoes i join public.turmas t on t.id = i.turma_id
    where i.estudante_id = estudante and i.situacao in ('reservada', 'matriculada', 'concluida') and t.professor_id = auth.uid())
$$;

create function interno.sou_estudante(estudante uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.estudantes where id = estudante and user_id = auth.uid())
$$;

create function interno.estudo_o_curso(curso text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.inscricoes i join public.turmas t on t.id = i.turma_id join public.estudantes e on e.id = i.estudante_id
    where e.user_id = auth.uid() and t.curso_id = curso and i.situacao in ('matriculada', 'concluida'))
$$;

create function interno.minha_matricula(inscricao uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.inscricoes i join public.estudantes e on e.id = i.estudante_id
    where i.id = inscricao and e.user_id = auth.uid() and i.situacao in ('matriculada', 'concluida'))
$$;

create function interno.leciona_inscricao(inscricao uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select interno.leciona_turma((select turma_id from public.inscricoes where id = inscricao))
$$;

-- A aula e a atividade precisam ser do mesmo curso da inscrição.
create function interno.mesmo_curso(inscricao uuid, aula uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.inscricoes i join public.turmas t on t.id = i.turma_id join public.aulas a on a.curso_id = t.curso_id
    where i.id = inscricao and a.id = aula)
$$;

create function interno.atividade_aberta(inscricao uuid, atividade uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.atividades at join public.aulas a on a.id = at.aula_id
    where at.id = atividade and at.publicada and a.publicada and interno.mesmo_curso(inscricao, a.id))
$$;

-- ---------------------------------------------------------------- Vagas e lista de espera

-- Trava a turma antes de contar. Por isso duas pessoas não ocupam a mesma vaga.
create function interno.conferir_vaga() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  limite smallint;
  ocupadas integer;
begin
  if tg_op = 'UPDATE' and (new.turma_id <> old.turma_id or new.estudante_id <> old.estudante_id) then
    raise exception 'inscricao_fixa' using hint = 'Cancele esta inscrição e faça outra.';
  end if;
  if new.situacao in ('reservada', 'matriculada')
     and (tg_op = 'INSERT' or old.situacao not in ('reservada', 'matriculada')) then
    select vagas into limite from public.turmas where id = new.turma_id for update;
    select count(*) into ocupadas from public.inscricoes
      where turma_id = new.turma_id and id <> new.id and situacao in ('reservada', 'matriculada');
    if ocupadas >= limite then
      raise exception 'turma_cheia' using hint = 'Use a lista de espera.';
    end if;
  end if;
  if new.situacao in ('matriculada', 'concluida')
     and (select gmail from public.estudantes where id = new.estudante_id) is null then
    raise exception 'falta_gmail' using hint = 'Informe o Gmail antes de concluir a matrícula.';
  end if;
  if tg_op = 'UPDATE' and old.situacao = 'espera' and new.situacao in ('reservada', 'matriculada') then
    new.chamada_em := now();
  end if;
  return new;
end $$;
create trigger conferir_vaga before insert or update on public.inscricoes
  for each row execute function interno.conferir_vaga();

-- Abriu vaga antes do início das aulas: chama a primeira pessoa da espera.
create function interno.chamar_da_espera() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.situacao in ('reservada', 'matriculada')
     and (tg_op = 'DELETE' or new.situacao = 'cancelada')
     and exists (select 1 from public.turmas where id = old.turma_id and inicio >= (now() at time zone 'America/Sao_Paulo')::date for update) then
    update public.inscricoes set situacao = 'reservada'
    where id = (select id from public.inscricoes where turma_id = old.turma_id and situacao = 'espera' order by criado_em limit 1)
      and (select count(*) from public.inscricoes where turma_id = old.turma_id and situacao in ('reservada', 'matriculada'))
        < (select vagas from public.turmas where id = old.turma_id);
  end if;
  return null;
end $$;
create trigger chamar_da_espera after update of situacao or delete on public.inscricoes
  for each row execute function interno.chamar_da_espera();

-- O que o site mostra: só números, sem nenhum dado de pessoa.
create function interno.contar_vagas()
returns table (turma_id uuid, curso_id text, ciclo text, inicio date, horario text, vagas smallint, ocupadas integer, em_espera integer, inscricoes_abertas boolean)
language sql stable security definer set search_path = '' as $$
  select t.id, t.curso_id, t.ciclo, t.inicio, t.horario, t.vagas,
    (count(i.id) filter (where i.situacao in ('reservada', 'matriculada')))::integer,
    (count(i.id) filter (where i.situacao = 'espera'))::integer,
    t.inscricoes_abertas
  from public.turmas t
  join public.cursos c on c.id = t.curso_id and c.ativo
  left join public.inscricoes i on i.turma_id = t.id
  group by t.id
$$;
create view public.vagas with (security_invoker = true) as select * from interno.contar_vagas();

-- ---------------------------------------------------------------- Inscrição

-- Chamada só pelo servidor, depois de conferir que não é robô e de guardar a foto, se houver.
create function public.inscrever(dados jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  turma public.turmas;
  pessoa uuid;
  cadastro_novo boolean := false;
  nova public.inscricoes;
  ocupadas integer;
begin
  select * into turma from public.turmas where id = (dados ->> 'turma_id')::uuid for update;
  if not found or not turma.inscricoes_abertas then
    raise exception 'inscricoes_fechadas';
  end if;
  if coalesce(dados ->> 'versao_politica', '') = '' or (dados ->> 'consentimento')::boolean is not true then
    raise exception 'falta_consentimento';
  end if;

  -- Quem já tem cadastro faz outra inscrição sem alterar os dados guardados.
  select id into pessoa from public.estudantes
  where contato_apagado_em is null and case
    when interno.chave_gmail(dados ->> 'gmail') is not null then gmail_chave = interno.chave_gmail(dados ->> 'gmail')
    else telefone = dados ->> 'telefone' and lower(trim(nome)) = lower(trim(dados ->> 'nome')) end
  limit 1;

  if pessoa is null then
    insert into public.estudantes (nome, telefone, idade, responsavel, endereco, bairro, cidade, gmail, experiencia, foto_caminho)
    values (trim(dados ->> 'nome'), dados ->> 'telefone', (dados ->> 'idade')::smallint, nullif(trim(dados ->> 'responsavel'), ''),
      trim(dados ->> 'endereco'), trim(dados ->> 'bairro'), trim(dados ->> 'cidade'), nullif(lower(trim(dados ->> 'gmail')), ''),
      dados ->> 'experiencia', nullif(dados ->> 'foto_caminho', ''))
    returning id into pessoa;
    cadastro_novo := true;
  elsif exists (select 1 from public.inscricoes where turma_id = turma.id and estudante_id = pessoa) then
    raise exception 'ja_inscrito';
  end if;

  insert into public.consentimentos (estudante_id, versao_politica, aceito_por, como_responsavel)
  select id, dados ->> 'versao_politica', coalesce(responsavel, nome), idade < 18 from public.estudantes where id = pessoa;

  select count(*) into ocupadas from public.inscricoes where turma_id = turma.id and situacao in ('reservada', 'matriculada');
  insert into public.inscricoes (turma_id, estudante_id, situacao, alfabetizado)
  values (turma.id, pessoa, case when ocupadas < turma.vagas then 'reservada' else 'espera' end,
    coalesce((dados ->> 'alfabetizado')::boolean, false))
  returning * into nova;

  return jsonb_build_object('inscricao_id', nova.id, 'situacao', nova.situacao,
    'cadastro_novo', cadastro_novo,
    'posicao_na_espera', case when nova.situacao = 'espera' then (select count(*) from public.inscricoes where turma_id = turma.id and situacao = 'espera') end);
end $$;

-- ---------------------------------------------------------------- Entrada com o Google

-- Liga a conta ao cadastro quando o Gmail confirmado é o mesmo da matrícula, em qualquer ordem.
create function interno.ligar_conta() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email_confirmed_at is not null then
    update public.estudantes set user_id = new.id where user_id is null and gmail_chave = interno.chave_gmail(new.email);
  end if;
  return null;
end $$;
create trigger ligar_conta_ao_estudante after insert or update of email, email_confirmed_at on auth.users
  for each row execute function interno.ligar_conta();

create function interno.ligar_estudante() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.gmail is distinct from old.gmail then
    new.user_id := (select id from auth.users
      where email_confirmed_at is not null and interno.chave_gmail(email) = interno.chave_gmail(new.gmail) limit 1);
  end if;
  return new;
end $$;
create trigger ligar_estudante_a_conta before insert or update of gmail on public.estudantes
  for each row execute function interno.ligar_estudante();

-- ---------------------------------------------------------------- Histórico e prazos de guarda

create function interno.registrar_historico() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.historico (tabela, registro_id, acao, por)
  values (tg_table_name, case when tg_op = 'DELETE' then old.id else new.id end, tg_op, auth.uid());
  return null;
end $$;
create trigger historico after insert or update or delete on public.estudantes for each row execute function interno.registrar_historico();
create trigger historico after insert or update or delete on public.inscricoes for each row execute function interno.registrar_historico();

-- Lista o que passou do prazo da política. A foto só pode ser apagada pela API de arquivos,
-- por isso o servidor lê esta lista, apaga a foto e depois chama apagar_contato ou exclui o cadastro.
create function public.dados_vencidos() returns table (estudante_id uuid, acao text, foto_caminho text)
language sql stable set search_path = '' as $$
  with resumo as (
    select e.id, e.foto_caminho, e.contato_apagado_em, coalesce(max(t.inicio), e.criado_em::date) as inicio, max(t.fim) as fim,
      coalesce(bool_or(i.situacao in ('matriculada', 'concluida')), false) as estudou
    from public.estudantes e left join public.inscricoes i on i.estudante_id = e.id left join public.turmas t on t.id = i.turma_id
    group by e.id
  )
  select id, case when not estudou or fim < current_date - interval '5 years' then 'excluir' else 'apagar_contato' end, foto_caminho
  from resumo
  where (not estudou and inicio < current_date - 90)
     or (estudou and contato_apagado_em is null and fim < current_date - interval '6 months')
     or (estudou and fim < current_date - interval '5 years')
$$;

create function public.apagar_contato(estudante uuid) returns void
language sql set search_path = '' as $$
  update public.estudantes
  set contato_apagado_em = now(), telefone = null, endereco = null, bairro = null, cidade = null, gmail = null, foto_caminho = null, experiencia = null
  where id = estudante
$$;

-- ---------------------------------------------------------------- Permissões

-- Começa fechado. Cada acesso abaixo é uma escolha.
revoke all on all tables in schema public from public, anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all functions in schema interno from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;

grant usage on schema interno to anon, authenticated, service_role;
grant execute on function interno.contar_vagas() to anon, authenticated, service_role;
grant execute on function interno.chave_gmail(text) to authenticated, service_role;
grant execute on function interno.tem_papel(text[]), interno.leciona_turma(uuid), interno.leciona_para(uuid), interno.leciona_inscricao(uuid),
  interno.sou_estudante(uuid), interno.estudo_o_curso(text), interno.minha_matricula(uuid), interno.mesmo_curso(uuid, uuid),
  interno.atividade_aberta(uuid, uuid) to authenticated;

grant all on all tables in schema public to service_role;
grant execute on function public.inscrever(jsonb), public.dados_vencidos(), public.apagar_contato(uuid) to service_role;

grant select on public.cursos, public.vagas to anon, authenticated;
grant select on public.equipe, public.turmas, public.aulas, public.estudantes, public.inscricoes, public.consentimentos,
  public.presencas, public.atividades, public.entregas, public.historico to authenticated;
grant insert, update, delete on public.equipe, public.cursos, public.turmas, public.aulas, public.atividades to authenticated;
grant delete on public.estudantes, public.inscricoes to authenticated;
grant update (nome, telefone, idade, responsavel, endereco, bairro, cidade, gmail, experiencia, foto_caminho) on public.estudantes to authenticated;
grant update (situacao) on public.inscricoes to authenticated;
grant update (revogado_em) on public.consentimentos to authenticated;
grant insert, update, delete on public.presencas to authenticated;
grant insert (atividade_id, inscricao_id, resposta) on public.entregas to authenticated;
grant update (nota, comentario) on public.entregas to authenticated;

alter table public.equipe enable row level security;
alter table public.cursos enable row level security;
alter table public.turmas enable row level security;
alter table public.aulas enable row level security;
alter table public.estudantes enable row level security;
alter table public.inscricoes enable row level security;
alter table public.consentimentos enable row level security;
alter table public.presencas enable row level security;
alter table public.atividades enable row level security;
alter table public.entregas enable row level security;
alter table public.historico enable row level security;

create policy "Equipe: cada um se vê, a coordenação vê todos" on public.equipe for select to authenticated
  using (user_id = (select auth.uid()) or (select interno.tem_papel('coordenacao')));
create policy "Equipe: coordenação inclui" on public.equipe for insert to authenticated with check ((select interno.tem_papel('coordenacao')));
create policy "Equipe: coordenação altera os outros" on public.equipe for update to authenticated
  using ((select interno.tem_papel('coordenacao')) and user_id <> (select auth.uid()))
  with check ((select interno.tem_papel('coordenacao')) and user_id <> (select auth.uid()));
create policy "Equipe: coordenação remove os outros" on public.equipe for delete to authenticated
  using ((select interno.tem_papel('coordenacao')) and user_id <> (select auth.uid()));

create policy "Cursos: todos veem os ativos" on public.cursos for select to anon, authenticated using (ativo);
create policy "Cursos: coordenação cuida" on public.cursos for all to authenticated
  using ((select interno.tem_papel('coordenacao'))) with check ((select interno.tem_papel('coordenacao')));

create policy "Turmas: equipe e alunos da turma veem" on public.turmas for select to authenticated
  using ((select interno.tem_papel('coordenacao', 'professor', 'comunicacao')) or interno.estudo_o_curso(curso_id));
create policy "Turmas: coordenação inclui" on public.turmas for insert to authenticated with check ((select interno.tem_papel('coordenacao')));
create policy "Turmas: coordenação altera" on public.turmas for update to authenticated
  using ((select interno.tem_papel('coordenacao'))) with check ((select interno.tem_papel('coordenacao')));
create policy "Turmas: coordenação exclui" on public.turmas for delete to authenticated using ((select interno.tem_papel('coordenacao')));

create policy "Aulas: aluno matriculado vê as publicadas" on public.aulas for select to authenticated
  using ((publicada and interno.estudo_o_curso(curso_id)) or (select interno.tem_papel('coordenacao', 'professor')));
create policy "Aulas: equipe inclui" on public.aulas for insert to authenticated with check ((select interno.tem_papel('coordenacao', 'professor')));
create policy "Aulas: equipe altera" on public.aulas for update to authenticated
  using ((select interno.tem_papel('coordenacao', 'professor'))) with check ((select interno.tem_papel('coordenacao', 'professor')));
create policy "Aulas: coordenação exclui" on public.aulas for delete to authenticated using ((select interno.tem_papel('coordenacao')));

create policy "Estudantes: cada um vê o seu, o professor vê a turma" on public.estudantes for select to authenticated
  using (user_id = (select auth.uid()) or (select interno.tem_papel('coordenacao')) or interno.leciona_para(id));
create policy "Estudantes: coordenação corrige" on public.estudantes for update to authenticated
  using ((select interno.tem_papel('coordenacao'))) with check ((select interno.tem_papel('coordenacao')));
create policy "Estudantes: coordenação exclui" on public.estudantes for delete to authenticated using ((select interno.tem_papel('coordenacao')));

create policy "Inscrições: cada um vê a sua, o professor vê a turma" on public.inscricoes for select to authenticated
  using (interno.sou_estudante(estudante_id) or (select interno.tem_papel('coordenacao')) or interno.leciona_turma(turma_id));
create policy "Inscrições: coordenação altera" on public.inscricoes for update to authenticated
  using ((select interno.tem_papel('coordenacao'))) with check ((select interno.tem_papel('coordenacao')));
create policy "Inscrições: coordenação exclui" on public.inscricoes for delete to authenticated using ((select interno.tem_papel('coordenacao')));

create policy "Consentimentos: o próprio e a coordenação veem" on public.consentimentos for select to authenticated
  using (interno.sou_estudante(estudante_id) or (select interno.tem_papel('coordenacao')));
create policy "Consentimentos: coordenação registra a revogação" on public.consentimentos for update to authenticated
  using ((select interno.tem_papel('coordenacao'))) with check ((select interno.tem_papel('coordenacao')));

create policy "Presenças: o próprio e a equipe da turma veem" on public.presencas for select to authenticated
  using (interno.minha_matricula(inscricao_id) or (select interno.tem_papel('coordenacao')) or interno.leciona_inscricao(inscricao_id));
create policy "Presenças: equipe da turma registra" on public.presencas for insert to authenticated
  with check (((select interno.tem_papel('coordenacao')) or interno.leciona_inscricao(inscricao_id)) and interno.mesmo_curso(inscricao_id, aula_id));
create policy "Presenças: equipe da turma corrige" on public.presencas for update to authenticated
  using ((select interno.tem_papel('coordenacao')) or interno.leciona_inscricao(inscricao_id))
  with check (((select interno.tem_papel('coordenacao')) or interno.leciona_inscricao(inscricao_id)) and interno.mesmo_curso(inscricao_id, aula_id));
create policy "Presenças: equipe da turma apaga" on public.presencas for delete to authenticated
  using ((select interno.tem_papel('coordenacao')) or interno.leciona_inscricao(inscricao_id));

-- A leitura de aulas já respeita a matrícula e a publicação.
create policy "Atividades: quem vê a aula vê as publicadas" on public.atividades for select to authenticated
  using ((publicada and exists (select 1 from public.aulas a where a.id = aula_id)) or (select interno.tem_papel('coordenacao', 'professor')));
create policy "Atividades: equipe inclui" on public.atividades for insert to authenticated with check ((select interno.tem_papel('coordenacao', 'professor')));
create policy "Atividades: equipe altera" on public.atividades for update to authenticated
  using ((select interno.tem_papel('coordenacao', 'professor'))) with check ((select interno.tem_papel('coordenacao', 'professor')));
create policy "Atividades: coordenação exclui" on public.atividades for delete to authenticated using ((select interno.tem_papel('coordenacao')));

create policy "Entregas: o próprio e a equipe da turma veem" on public.entregas for select to authenticated
  using (interno.minha_matricula(inscricao_id) or (select interno.tem_papel('coordenacao')) or interno.leciona_inscricao(inscricao_id));
create policy "Entregas: o aluno entrega a sua" on public.entregas for insert to authenticated
  with check (interno.minha_matricula(inscricao_id) and interno.atividade_aberta(inscricao_id, atividade_id));
create policy "Entregas: a equipe da turma avalia" on public.entregas for update to authenticated
  using ((select interno.tem_papel('coordenacao')) or interno.leciona_inscricao(inscricao_id))
  with check ((select interno.tem_papel('coordenacao')) or interno.leciona_inscricao(inscricao_id));

create policy "Histórico: só a coordenação vê" on public.historico for select to authenticated using ((select interno.tem_papel('coordenacao')));

-- ---------------------------------------------------------------- Fotos

-- Espaço privado. O site converte a foto para JPEG pequeno antes de enviar, o que também remove a localização.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 2097152, array['image/jpeg', 'image/webp']);

-- Quem vê o cadastro vê a foto. O aluno não envia, troca nem apaga.
create policy "Fotos: quem vê o cadastro vê a foto" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and exists (select 1 from public.estudantes e where e.foto_caminho = storage.objects.name));
create policy "Fotos: coordenação envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (select interno.tem_papel('coordenacao')));
create policy "Fotos: coordenação apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (select interno.tem_papel('coordenacao')));
