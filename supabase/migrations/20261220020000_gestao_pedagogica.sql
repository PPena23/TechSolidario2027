-- Gestão pedagógica: encontros, frequência, progressão, atividades, notas, boletim, certificação e auditoria.
-- Regras completas em docs/regras-pedagogicas.md. Datas sempre no fuso America/Sao_Paulo, pelo servidor.

-- 0. Remove o primeiro rascunho (tabelas vazias, nunca usadas pelo site).
drop function if exists public.registrar_aula(uuid, text);
drop function if exists public.agenda_do_aluno(text);
drop table if exists public.frequencia;
drop table if exists public.notas;
alter table public.aulas drop column if exists atividade_vale_nota, drop column if exists desafio_vale_nota;

-- Tabelas do esquema inicial (presencas/atividades/entregas ligadas a inscricao_id) nunca foram usadas.
-- Só são trocadas se ainda tiverem o formato antigo e estiverem vazias; com qualquer registro, a migração para.
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'entregas' and column_name = 'inscricao_id') then
    if exists (select 1 from public.entregas) then raise exception 'entregas antigas têm registros: migrar antes'; end if;
    drop table public.entregas;
  end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'presencas' and column_name = 'inscricao_id') then
    if exists (select 1 from public.presencas) then raise exception 'presencas antigas têm registros: migrar antes'; end if;
    drop table public.presencas;
  end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'atividades' and column_name = 'publicada') then
    if exists (select 1 from public.atividades) then raise exception 'atividades antigas têm registros: migrar antes'; end if;
    drop table public.atividades;
  end if;
end $$;

-- 1. Turmas de teste e aulas ligadas a encontros.
alter table public.turmas add column if not exists presenca_livre boolean not null default false;
comment on column public.turmas.presenca_livre is 'Turma de teste: ignora o calendário (presença em qualquer dia).';
update public.turmas set presenca_livre = true where ciclo = '0000-teste';

alter table public.aulas
  add column if not exists encontro smallint,
  add column if not exists obrigatoria boolean not null default true,
  add column if not exists diagnostica boolean not null default false,
  add column if not exists exige_presenca boolean not null default true;
update public.aulas set encontro = greatest(numero, 1) where encontro is null;
update public.aulas set diagnostica = true where numero = 0;
alter table public.aulas alter column encontro set not null;
alter table public.aulas drop constraint if exists aulas_encontro_valido;
alter table public.aulas add constraint aulas_encontro_valido check (encontro between 1 and 60);
comment on column public.aulas.encontro is 'Encontro presencial da turma. Capítulos 0 e 1 dividem o encontro 1.';

create or replace function interno.aulas_encontro() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.encontro := coalesce(new.encontro, greatest(new.numero, 1));
  elsif new.numero is distinct from old.numero and new.encontro is not distinct from old.encontro then
    new.encontro := greatest(new.numero, 1);
  end if;
  if new.numero = 0 then new.diagnostica := true; end if;
  return new;
end $$;
drop trigger if exists aulas_encontro on public.aulas;
create trigger aulas_encontro before insert or update on public.aulas for each row execute function interno.aulas_encontro();

-- 2. Funções de apoio.
create or replace function interno.hoje() returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'America/Sao_Paulo')::date $$;

create or replace function interno.turma_do_aluno(p_user uuid, p_curso text) returns uuid
language sql stable security definer set search_path = '' as $$
  select t.id from public.inscricoes i
  join public.turmas t on t.id = i.turma_id
  join public.estudantes e on e.id = i.estudante_id
  where e.user_id = p_user and t.curso_id = p_curso and i.situacao in ('matriculada', 'concluida')
  order by t.inicio desc limit 1 $$;

-- Professor autorizado: coordenação, ou professor responsável pela turma.
create or replace function interno.leciona(p_turma uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select interno.tem_papel('coordenacao')
    or (interno.tem_papel('professor') and exists (select 1 from public.turmas t where t.id = p_turma and t.professor_id = auth.uid())) $$;

create or replace function interno.avalia(p_user uuid, p_curso text) returns boolean
language sql stable security definer set search_path = '' as $$
  select interno.leciona(interno.turma_do_aluno(p_user, p_curso)) $$;

grant execute on function interno.hoje(), interno.turma_do_aluno(uuid, text), interno.leciona(uuid), interno.avalia(uuid, text) to authenticated;

-- 3. Encontros (calendário de cada turma).
create table if not exists public.encontros (
  id uuid primary key default gen_random_uuid(),
  turma_id uuid not null references public.turmas(id) on delete cascade,
  numero smallint not null check (numero between 1 and 60),
  data date not null,
  observacao text check (char_length(observacao) <= 300),
  unique (turma_id, numero)
);
alter table public.encontros enable row level security;
create policy "Encontros: aluno da turma e equipe veem" on public.encontros for select to authenticated using (
  interno.leciona(turma_id) or exists (
    select 1 from public.inscricoes i join public.estudantes e on e.id = i.estudante_id
    where i.turma_id = encontros.turma_id and e.user_id = (select auth.uid()) and i.situacao in ('matriculada', 'concluida')));
create policy "Encontros: professor da turma ajusta" on public.encontros for all to authenticated
  using (interno.leciona(turma_id)) with check (interno.leciona(turma_id));
grant select, insert, update, delete on public.encontros to authenticated;

create or replace function interno.gerar_encontros(p_turma uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  insert into public.encontros (turma_id, numero, data)
  select t.id, (row_number() over (order by d))::smallint, d::date
  from public.turmas t, generate_series(t.inicio::timestamp, t.fim::timestamp, interval '7 days') d
  where t.id = p_turma and t.inicio is not null and t.fim is not null
  on conflict (turma_id, numero) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function interno.gerar_encontros(uuid) from public;

create or replace function interno.turma_gera_encontros() returns trigger language plpgsql security definer set search_path = '' as $$
begin perform interno.gerar_encontros(new.id); return new; end $$;
drop trigger if exists turmas_encontros on public.turmas;
create trigger turmas_encontros after insert on public.turmas for each row execute function interno.turma_gera_encontros();
select interno.gerar_encontros(id) from public.turmas;

-- 4. Frequência: a primeira confirmação do aluno é guardada; o professor valida ou corrige.
create table if not exists public.presencas (
  encontro_id uuid not null references public.encontros(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  situacao text not null check (situacao in ('solicitada', 'validada', 'ausente', 'justificada')),
  solicitada_em timestamptz,
  registrada_em timestamptz not null default now(),
  registrada_por uuid default auth.uid(),
  reposicao boolean not null default false,
  observacao text check (char_length(observacao) <= 300),
  primary key (encontro_id, user_id)
);
alter table public.presencas enable row level security;
create policy "Presenças: o aluno vê as suas, o professor da turma vê todas" on public.presencas for select to authenticated using (
  user_id = (select auth.uid()) or interno.leciona((select e.turma_id from public.encontros e where e.id = encontro_id)));
create policy "Presenças: professor da turma registra" on public.presencas for all to authenticated
  using (interno.leciona((select e.turma_id from public.encontros e where e.id = encontro_id)))
  with check (interno.leciona((select e.turma_id from public.encontros e where e.id = encontro_id)));
grant select, insert, update, delete on public.presencas to authenticated;

create or replace function interno.carimbar_presenca() returns trigger language plpgsql set search_path = '' as $$
begin
  new.registrada_em := now();
  new.registrada_por := auth.uid();
  if tg_op = 'UPDATE' then new.solicitada_em := old.solicitada_em; end if; -- a primeira confirmação não muda
  return new;
end $$;
drop trigger if exists presencas_carimbo on public.presencas;
create trigger presencas_carimbo before insert or update on public.presencas for each row execute function interno.carimbar_presenca();

-- 5. Atividades (configuração pedagógica de cada aula).
create table if not exists public.atividades (
  id uuid primary key default gen_random_uuid(),
  aula_id uuid not null references public.aulas(id) on delete cascade,
  codigo text not null check (codigo ~ '^[a-z0-9][a-z0-9-]{1,60}$'),
  ordem smallint not null default 0,
  titulo text not null check (char_length(titulo) between 1 and 120),
  instrucoes text check (char_length(instrucoes) <= 20000),
  modalidade text not null check (modalidade in ('presencial', 'online')),
  tipo text not null check (tipo in ('exercicio', 'questionario', 'prova', 'projeto', 'desafio', 'participacao', 'diagnostico', 'treino')),
  obrigatoria boolean not null default false,
  avaliativa boolean not null default false,
  nota_maxima numeric(5,2) check (nota_maxima > 0),
  categoria text check (categoria in ('presencial', 'projeto', 'participacao', 'online')),
  peso numeric(5,2) not null default 1 check (peso > 0),
  criterios text check (char_length(criterios) <= 5000),
  prazo_dias smallint check (prazo_dias between 0 and 120),
  tentativas smallint not null default 1 check (tentativas between 1 and 20),
  correcao text not null default 'manual' check (correcao in ('automatica', 'manual')),
  permite_recuperacao boolean not null default false,
  unique (aula_id, codigo),
  check (not avaliativa or (categoria is not null and nota_maxima is not null)),
  check (avaliativa or categoria is null),
  check (tipo not in ('diagnostico', 'treino') or not avaliativa)
);
comment on column public.atividades.prazo_dias is 'Prazo em dias corridos depois do encontro da aula.';
alter table public.atividades enable row level security;
create policy "Atividades: aluno matriculado vê as da aula publicada" on public.atividades for select to authenticated using (
  exists (select 1 from public.aulas a where a.id = aula_id and a.publicada and interno.estudo_o_curso(a.curso_id))
  or (select interno.tem_papel('coordenacao', 'professor')));
create policy "Atividades: equipe cuida" on public.atividades for all to authenticated
  using ((select interno.tem_papel('coordenacao', 'professor'))) with check ((select interno.tem_papel('coordenacao', 'professor')));
grant select, insert, update, delete on public.atividades to authenticated;

create or replace function interno.conferir_atividade() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.avaliativa and exists (select 1 from public.aulas a where a.id = new.aula_id and a.diagnostica) then
    raise exception 'aula_diagnostica_sem_nota';
  end if;
  return new;
end $$;
drop trigger if exists atividades_conferir on public.atividades;
create trigger atividades_conferir before insert or update on public.atividades for each row execute function interno.conferir_atividade();

-- 6. Entregas e notas. Nota pendente nunca vira zero; só 'nao_entregue' conta como zero.
create table if not exists public.entregas (
  atividade_id uuid not null references public.atividades(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  situacao text not null default 'pendente' check (situacao in ('pendente', 'entregue', 'corrigida', 'recuperada', 'nao_entregue')),
  resposta text check (char_length(resposta) <= 5000),
  tentativas smallint not null default 0,
  nota numeric(5,2) check (nota >= 0),
  nota_recuperacao numeric(5,2) check (nota_recuperacao >= 0),
  apresentado boolean not null default false,
  entregue_em timestamptz,
  corrigida_em timestamptz,
  corrigida_por uuid,
  observacao text check (char_length(observacao) <= 2000),
  primary key (atividade_id, user_id),
  check (situacao <> 'corrigida' or nota is not null),
  check (situacao <> 'recuperada' or nota_recuperacao is not null)
);
alter table public.entregas enable row level security;
create policy "Entregas: o aluno vê as suas, o professor da turma vê todas" on public.entregas for select to authenticated using (
  user_id = (select auth.uid())
  or interno.avalia(user_id, (select a.curso_id from public.atividades x join public.aulas a on a.id = x.aula_id where x.id = atividade_id)));
create policy "Entregas: professor da turma corrige" on public.entregas for all to authenticated
  using (interno.avalia(user_id, (select a.curso_id from public.atividades x join public.aulas a on a.id = x.aula_id where x.id = atividade_id)))
  with check (interno.avalia(user_id, (select a.curso_id from public.atividades x join public.aulas a on a.id = x.aula_id where x.id = atividade_id)));
grant select, insert, update, delete on public.entregas to authenticated;

create or replace function interno.conferir_entrega() returns trigger language plpgsql set search_path = '' as $$
declare v_max numeric; v_rec boolean;
begin
  select nota_maxima, permite_recuperacao into v_max, v_rec from public.atividades where id = new.atividade_id;
  if new.nota > coalesce(v_max, 10) or new.nota_recuperacao > coalesce(v_max, 10) then raise exception 'nota_acima_do_maximo'; end if;
  if new.situacao = 'recuperada' and not v_rec then raise exception 'atividade_sem_recuperacao'; end if;
  if (tg_op = 'INSERT' and new.nota is not null) or (tg_op = 'UPDATE' and (new.nota, new.nota_recuperacao) is distinct from (old.nota, old.nota_recuperacao)) then
    new.corrigida_em := now();
    new.corrigida_por := case when interno.tem_papel('coordenacao', 'professor') then auth.uid() end;
  end if;
  return new;
end $$;
drop trigger if exists entregas_conferir on public.entregas;
create trigger entregas_conferir before insert or update on public.entregas for each row execute function interno.conferir_entrega();

-- 7. Progresso por aula: acompanhamento do aluno e liberação excepcional do professor.
create table if not exists public.progresso_aulas (
  aula_id uuid not null references public.aulas(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  iniciada_em timestamptz,
  concluida_em timestamptz,
  liberada_em timestamptz,
  liberada_por uuid,
  motivo_liberacao text check (char_length(motivo_liberacao) <= 300),
  primary key (aula_id, user_id)
);
alter table public.progresso_aulas enable row level security;
create policy "Progresso: o aluno vê o seu, o professor da turma vê todos" on public.progresso_aulas for select to authenticated using (
  user_id = (select auth.uid()) or interno.avalia(user_id, (select a.curso_id from public.aulas a where a.id = aula_id)));
create policy "Progresso: professor da turma libera" on public.progresso_aulas for all to authenticated
  using (interno.avalia(user_id, (select a.curso_id from public.aulas a where a.id = aula_id)))
  with check (interno.avalia(user_id, (select a.curso_id from public.aulas a where a.id = aula_id)));
grant select, insert, update, delete on public.progresso_aulas to authenticated;

create or replace function interno.conferir_liberacao() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.liberada_em is not null and (tg_op = 'INSERT' or old.liberada_em is null) then
    if coalesce(trim(new.motivo_liberacao), '') = '' then raise exception 'liberacao_sem_motivo'; end if;
    new.liberada_por := auth.uid();
  end if;
  return new;
end $$;
drop trigger if exists progresso_liberacao on public.progresso_aulas;
create trigger progresso_liberacao before insert or update on public.progresso_aulas for each row execute function interno.conferir_liberacao();

-- 8. Auditoria de frequência, notas e liberações.
create table if not exists public.auditoria (
  id bigint generated always as identity primary key,
  tabela text not null,
  acao text not null,
  antes jsonb,
  depois jsonb,
  por uuid default auth.uid(),
  em timestamptz not null default now()
);
alter table public.auditoria enable row level security;
create policy "Auditoria: só a coordenação lê" on public.auditoria for select to authenticated using ((select interno.tem_papel('coordenacao')));
grant select on public.auditoria to authenticated;

create or replace function interno.auditar() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.auditoria (tabela, acao, antes, depois)
  values (tg_table_name, tg_op, case when tg_op <> 'INSERT' then to_jsonb(old) end, case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return coalesce(new, old);
end $$;
drop trigger if exists presencas_auditoria on public.presencas;
create trigger presencas_auditoria after insert or update or delete on public.presencas for each row execute function interno.auditar();
drop trigger if exists entregas_auditoria on public.entregas;
create trigger entregas_auditoria after insert or update or delete on public.entregas for each row execute function interno.auditar();
drop trigger if exists progresso_auditoria on public.progresso_aulas;
create trigger progresso_auditoria after insert or update or delete on public.progresso_aulas for each row execute function interno.auditar();

-- 9. Estado de cada aula para um aluno.
create or replace function interno.estado_aulas(p_user uuid, p_curso text)
returns table (aula_id uuid, numero smallint, titulo text, encontro smallint, encontro_id uuid, data date,
  presenca text, solicitada_em timestamptz, iniciada_em timestamptz, concluida_em timestamptz, liberada_excecao boolean,
  obrigatorias int, entregues int, aguardando int, recuperar int, estado text)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_turma uuid := interno.turma_do_aluno(p_user, p_curso);
  v_livre boolean; v_hoje date := interno.hoje(); v_prev boolean := true;
  a record; v_ok boolean; v_aus boolean; v_lib boolean;
begin
  if v_turma is null then return; end if;
  select t.presenca_livre into v_livre from public.turmas t where t.id = v_turma;
  for a in
    select au.id, au.numero, au.titulo, au.encontro, au.exige_presenca, en.id as en_id, en.data as dia,
      pr.situacao, pr.solicitada_em as sol, pg.iniciada_em as ini, pg.concluida_em as fim, pg.liberada_em as lib,
      (select count(*) from public.atividades x where x.aula_id = au.id and x.obrigatoria)::int as obr,
      (select count(*) from public.atividades x join public.entregas e on e.atividade_id = x.id and e.user_id = p_user
        where x.aula_id = au.id and x.obrigatoria and e.situacao in ('entregue', 'corrigida', 'recuperada'))::int as ent,
      (select count(*) from public.atividades x join public.entregas e on e.atividade_id = x.id and e.user_id = p_user
        where x.aula_id = au.id and x.avaliativa and e.situacao = 'entregue')::int as agu,
      (select count(*) from public.atividades x join public.entregas e on e.atividade_id = x.id and e.user_id = p_user
        where x.aula_id = au.id and (e.situacao = 'nao_entregue'
          or (x.avaliativa and x.permite_recuperacao and e.situacao = 'corrigida' and e.nota < 0.7 * x.nota_maxima)))::int as rec
    from public.aulas au
    left join public.encontros en on en.turma_id = v_turma and en.numero = au.encontro
    left join public.presencas pr on pr.encontro_id = en.id and pr.user_id = p_user
    left join public.progresso_aulas pg on pg.aula_id = au.id and pg.user_id = p_user
    where au.curso_id = p_curso and au.publicada
    order by au.numero
  loop
    v_ok := not a.exige_presenca or coalesce(a.situacao in ('validada', 'justificada'), false);
    v_aus := a.exige_presenca and coalesce(a.situacao = 'ausente' or (a.situacao is null and a.dia < v_hoje), false);
    v_lib := a.lib is not null or (v_prev and (coalesce(v_livre, false) or a.dia is null or a.dia <= v_hoje));
    aula_id := a.id; numero := a.numero; titulo := a.titulo; encontro := a.encontro; encontro_id := a.en_id; data := a.dia;
    presenca := a.situacao; solicitada_em := a.sol; iniciada_em := a.ini; concluida_em := a.fim; liberada_excecao := a.lib is not null;
    obrigatorias := a.obr; entregues := a.ent; aguardando := a.agu; recuperar := a.rec;
    estado := case
      when not v_lib then 'bloqueada'
      when a.fim is not null and v_ok and a.ent >= a.obr and a.agu = 0 and a.rec = 0 then 'concluida'
      when v_aus or a.rec > 0 then 'recuperacao_pendente'
      when a.fim is not null and a.ent >= a.obr and (a.agu > 0 or a.situacao = 'solicitada') then 'aguardando_avaliacao'
      when a.ini is not null or a.situacao is not null or a.fim is not null then 'em_andamento'
      else 'disponivel' end;
    -- Ausência ou nota baixa não trancam o curso: a aula seguinte abre e a pendência fica no boletim.
    v_prev := estado in ('concluida', 'aguardando_avaliacao', 'recuperacao_pendente');
    return next;
  end loop;
end $$;
revoke execute on function interno.estado_aulas(uuid, text) from public;

create or replace function interno.aula_aberta(p_user uuid, p_aula uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.aulas a, interno.estado_aulas(p_user, a.curso_id) e
    where a.id = p_aula and e.aula_id = p_aula and e.estado <> 'bloqueada') $$;

-- 10. Notas: média ponderada (30/30/20/20) e certificação.
create or replace function interno.media_ponderada(p_presencial numeric, p_projeto numeric, p_participacao numeric, p_online numeric)
returns numeric language sql immutable set search_path = '' as $$
  select case when w = 0 then null else round(10 * s / w, 2) end from (select
    coalesce(0.3 * p_presencial, 0) + coalesce(0.3 * p_projeto, 0) + coalesce(0.2 * p_participacao, 0) + coalesce(0.2 * p_online, 0) as s,
    (case when p_presencial is null then 0 else 0.3 end) + (case when p_projeto is null then 0 else 0.3 end)
    + (case when p_participacao is null then 0 else 0.2 end) + (case when p_online is null then 0 else 0.2 end) as w) t $$;

create or replace function interno.situacao_certificacao(p_freq numeric, p_entregas numeric, p_media numeric, p_projeto boolean, p_encerrado boolean)
returns text language sql immutable set search_path = '' as $$
  select case
    when coalesce(p_freq, 0) >= 0.75 and coalesce(p_entregas, 0) >= 0.70 and coalesce(p_media, 0) >= 7 and coalesce(p_projeto, false) then 'apto'
    when not coalesce(p_encerrado, false) then 'em_andamento'
    else 'nao_apto' end $$;

create or replace function interno.categorias(p_user uuid, p_curso text)
returns table (categoria text, valor numeric, corrigidas int, total int)
language sql stable security definer set search_path = '' as $$
  select x.categoria,
    sum(x.peso * (case e.situacao when 'nao_entregue' then 0 when 'recuperada' then greatest(e.nota, e.nota_recuperacao) else e.nota end) / x.nota_maxima)
      filter (where e.situacao in ('corrigida', 'recuperada', 'nao_entregue'))
    / nullif(sum(x.peso) filter (where e.situacao in ('corrigida', 'recuperada', 'nao_entregue')), 0),
    (count(*) filter (where e.situacao in ('corrigida', 'recuperada', 'nao_entregue')))::int,
    count(*)::int
  from public.atividades x
  join public.aulas a on a.id = x.aula_id and a.publicada and a.curso_id = p_curso
  left join public.entregas e on e.atividade_id = x.id and e.user_id = p_user
  where x.avaliativa
  group by x.categoria $$;

-- 11. Boletim completo, calculado no servidor.
create or replace function public.boletim(p_curso text, p_user uuid default null) returns json
language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid := coalesce(p_user, auth.uid()); v_hoje date := interno.hoje(); v_turma uuid; t record;
  v_total int; v_realizados int; v_fim date; v_pres int; v_acum numeric; v_final_freq numeric;
  c_pres numeric; c_proj numeric; c_part numeric; c_online numeric; v_part numeric; v_part_final numeric;
  v_parcial numeric; v_final numeric; v_pend_aval int; v_encerrado boolean;
  v_obr int; v_obr_ent int; v_proj_tem boolean; v_proj_ok boolean; v_proj text;
begin
  if auth.uid() is null then raise exception 'sem_login'; end if;
  if v_user = auth.uid() then
    if not interno.estudo_o_curso(p_curso) then raise exception 'sem_acesso'; end if;
  elsif not interno.avalia(v_user, p_curso) then raise exception 'sem_acesso';
  end if;
  v_turma := interno.turma_do_aluno(v_user, p_curso);
  if v_turma is null then raise exception 'sem_turma'; end if;
  select * into t from public.turmas where id = v_turma;

  select count(*), count(*) filter (where data <= v_hoje), max(data) into v_total, v_realizados, v_fim from public.encontros where turma_id = v_turma;
  select count(*) into v_pres from public.presencas p join public.encontros en on en.id = p.encontro_id
    where en.turma_id = v_turma and p.user_id = v_user and p.situacao = 'validada';
  v_acum := v_pres::numeric / nullif(v_realizados, 0);
  v_final_freq := v_pres::numeric / nullif(v_total, 0);

  select max(valor) filter (where categoria = 'presencial'), max(valor) filter (where categoria = 'projeto'),
         max(valor) filter (where categoria = 'participacao'), max(valor) filter (where categoria = 'online')
    into c_pres, c_proj, c_part, c_online from interno.categorias(v_user, p_curso);
  v_part := case when c_part is null then v_acum when v_acum is null then c_part else (v_acum + c_part) / 2 end;
  v_part_final := case when c_part is null then v_final_freq when v_final_freq is null then c_part else (v_final_freq + c_part) / 2 end;
  v_parcial := interno.media_ponderada(c_pres, c_proj, v_part, c_online);

  select count(*) into v_pend_aval from public.atividades x
    join public.aulas a on a.id = x.aula_id and a.publicada and a.curso_id = p_curso
    left join public.entregas e on e.atividade_id = x.id and e.user_id = v_user
    where x.avaliativa and coalesce(e.situacao, 'pendente') not in ('corrigida', 'recuperada', 'nao_entregue');
  v_encerrado := v_fim is not null and v_fim < v_hoje;
  v_final := case when v_encerrado and v_pend_aval = 0 then interno.media_ponderada(c_pres, c_proj, v_part_final, c_online) end;

  select count(*), count(*) filter (where e.situacao in ('entregue', 'corrigida', 'recuperada')) into v_obr, v_obr_ent
    from public.atividades x join public.aulas a on a.id = x.aula_id and a.publicada and a.curso_id = p_curso
    left join public.entregas e on e.atividade_id = x.id and e.user_id = v_user
    where x.obrigatoria;

  select count(*) > 0, coalesce(bool_or(e.apresentado and e.situacao in ('entregue', 'corrigida', 'recuperada')), false),
    case when count(*) = 0 then 'sem_projeto'
      when bool_or(e.apresentado and e.situacao in ('corrigida', 'recuperada')) then 'apresentado_e_corrigido'
      when bool_or(e.apresentado) then 'apresentado'
      when bool_or(e.situacao in ('entregue', 'corrigida', 'recuperada')) then 'entregue'
      when bool_or(e.situacao = 'nao_entregue') then 'nao_entregue'
      else 'pendente' end
    into v_proj_tem, v_proj_ok, v_proj
    from public.atividades x join public.aulas a on a.id = x.aula_id and a.publicada and a.curso_id = p_curso
    left join public.entregas e on e.atividade_id = x.id and e.user_id = v_user
    where x.tipo = 'projeto';

  return json_build_object(
    'curso', p_curso,
    'turma', json_build_object('id', t.id, 'ciclo', t.ciclo, 'horario', t.horario, 'inicio', t.inicio, 'fim', t.fim),
    'presencas', (select coalesce(json_agg(json_build_object('encontro', en.numero, 'data', en.data, 'situacao', p.situacao,
        'solicitada_em', p.solicitada_em, 'registrada_em', p.registrada_em, 'reposicao', p.reposicao, 'observacao', p.observacao) order by en.numero), '[]')
      from public.encontros en left join public.presencas p on p.encontro_id = en.id and p.user_id = v_user
      where en.turma_id = v_turma and en.data <= v_hoje),
    'frequencia', json_build_object('presentes', v_pres, 'realizados', v_realizados, 'total', v_total, 'acumulada', round(v_acum, 4), 'final', round(v_final_freq, 4)),
    'atividades', (select coalesce(json_agg(json_build_object('id', x.id, 'aula', a.numero, 'titulo', x.titulo, 'modalidade', x.modalidade, 'tipo', x.tipo,
        'obrigatoria', x.obrigatoria, 'avaliativa', x.avaliativa, 'categoria', x.categoria, 'peso', x.peso, 'nota_maxima', x.nota_maxima,
        'prazo', en.data + x.prazo_dias, 'situacao', coalesce(e.situacao, 'pendente'), 'nota', e.nota, 'nota_recuperacao', e.nota_recuperacao,
        'tentativas', coalesce(e.tentativas, 0), 'entregue_em', e.entregue_em, 'corrigida_em', e.corrigida_em) order by a.numero, x.ordem), '[]')
      from public.atividades x join public.aulas a on a.id = x.aula_id and a.publicada and a.curso_id = p_curso
      left join public.encontros en on en.turma_id = v_turma and en.numero = a.encontro
      left join public.entregas e on e.atividade_id = x.id and e.user_id = v_user),
    'categorias', json_build_object(
      'presencial', json_build_object('peso', 30, 'media', round(10 * c_pres, 2)),
      'projeto', json_build_object('peso', 30, 'media', round(10 * c_proj, 2)),
      'participacao', json_build_object('peso', 20, 'media', round(10 * v_part, 2)),
      'online', json_build_object('peso', 20, 'media', round(10 * c_online, 2))),
    'media_parcial', v_parcial,
    'media_final', v_final,
    'avaliacoes_sem_correcao', v_pend_aval,
    'pendentes', (select coalesce(json_agg(json_build_object('aula', a.numero, 'titulo', x.titulo, 'prazo', en.data + x.prazo_dias) order by a.numero, x.ordem), '[]')
      from public.atividades x join public.aulas a on a.id = x.aula_id and a.publicada and a.curso_id = p_curso
      left join public.encontros en on en.turma_id = v_turma and en.numero = a.encontro
      left join public.entregas e on e.atividade_id = x.id and e.user_id = v_user
      where x.obrigatoria and coalesce(e.situacao, 'pendente') = 'pendente'),
    'recuperacoes', (select coalesce(json_agg(json_build_object('aula', s.numero, 'titulo', s.titulo, 'motivo',
        case when s.presenca = 'ausente' or s.presenca is null then 'ausencia' else 'atividade' end) order by s.numero), '[]')
      from interno.estado_aulas(v_user, p_curso) s where s.estado = 'recuperacao_pendente'),
    'progresso', (select json_build_object('concluidas', count(*) filter (where s.estado = 'concluida'), 'total', count(*),
        'aulas', coalesce(json_agg(json_build_object('aula_id', s.aula_id, 'numero', s.numero, 'titulo', s.titulo, 'data', s.data, 'estado', s.estado) order by s.numero), '[]'))
      from interno.estado_aulas(v_user, p_curso) s),
    'projeto', v_proj,
    'certificacao', json_build_object(
      'situacao', interno.situacao_certificacao(v_final_freq, v_obr_ent::numeric / nullif(v_obr, 0), v_final, v_proj_ok, v_encerrado),
      'frequencia', json_build_object('minimo', 0.75, 'valor', round(v_final_freq, 4), 'ok', coalesce(v_final_freq >= 0.75, false)),
      'entregas', json_build_object('minimo', 0.70, 'valor', round(v_obr_ent::numeric / nullif(v_obr, 0), 4), 'ok', coalesce(v_obr_ent::numeric / nullif(v_obr, 0) >= 0.70, false)),
      'aproveitamento', json_build_object('minimo', 7, 'valor', v_final, 'ok', coalesce(v_final >= 7, false)),
      'projeto', json_build_object('ok', v_proj_ok))
  );
end $$;
revoke execute on function public.boletim(text, uuid) from public, anon;
grant execute on function public.boletim(text, uuid) to authenticated;

-- 12. Ações do aluno.
create or replace function public.meu_progresso(p_curso text) returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not interno.estudo_o_curso(p_curso) then raise exception 'sem_acesso'; end if;
  return (select coalesce(json_agg(e order by e.numero), '[]') from interno.estado_aulas(auth.uid(), p_curso) e);
end $$;
revoke execute on function public.meu_progresso(text) from public, anon;
grant execute on function public.meu_progresso(text) to authenticated;

-- Confirmação de presença: só no dia do encontro; a primeira fica registrada, sem duplicar.
-- Ela vira 'solicitada'; só o professor transforma em 'validada'.
create or replace function public.solicitar_presenca(p_aula uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_curso text; e record; v_livre boolean; p record;
begin
  if v_uid is null then raise exception 'sem_login'; end if;
  select curso_id into v_curso from public.aulas where id = p_aula and publicada;
  if v_curso is null or not interno.estudo_o_curso(v_curso) then raise exception 'sem_acesso'; end if;
  select * into e from interno.estado_aulas(v_uid, v_curso) s where s.aula_id = p_aula;
  if e.estado = 'bloqueada' then raise exception 'aula_bloqueada'; end if;
  if e.encontro_id is null then raise exception 'sem_encontro'; end if;
  select t.presenca_livre into v_livre from public.turmas t where t.id = interno.turma_do_aluno(v_uid, v_curso);
  if not v_livre and e.data <> interno.hoje() then raise exception 'fora_do_dia'; end if;
  insert into public.presencas (encontro_id, user_id, situacao, solicitada_em) values (e.encontro_id, v_uid, 'solicitada', now())
    on conflict (encontro_id, user_id) do nothing;
  insert into public.progresso_aulas (aula_id, user_id, iniciada_em) values (p_aula, v_uid, now())
    on conflict (aula_id, user_id) do update set iniciada_em = coalesce(public.progresso_aulas.iniciada_em, excluded.iniciada_em);
  select situacao, solicitada_em into p from public.presencas where encontro_id = e.encontro_id and user_id = v_uid;
  return json_build_object('situacao', p.situacao, 'solicitada_em', p.solicitada_em);
end $$;
revoke execute on function public.solicitar_presenca(uuid) from public, anon;
grant execute on function public.solicitar_presenca(uuid) to authenticated;

create or replace function public.registrar_progresso(p_aula uuid, p_acao text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_curso text; r record;
begin
  if v_uid is null then raise exception 'sem_login'; end if;
  select curso_id into v_curso from public.aulas where id = p_aula and publicada;
  if v_curso is null or not interno.estudo_o_curso(v_curso) then raise exception 'sem_acesso'; end if;
  if not interno.aula_aberta(v_uid, p_aula) then raise exception 'aula_bloqueada'; end if;
  if p_acao not in ('iniciar', 'concluir') then raise exception 'acao_invalida'; end if;
  insert into public.progresso_aulas (aula_id, user_id, iniciada_em, concluida_em)
    values (p_aula, v_uid, now(), case when p_acao = 'concluir' then now() end)
    on conflict (aula_id, user_id) do update set
      iniciada_em = coalesce(public.progresso_aulas.iniciada_em, excluded.iniciada_em),
      concluida_em = coalesce(public.progresso_aulas.concluida_em, excluded.concluida_em);
  select iniciada_em, concluida_em into r from public.progresso_aulas where aula_id = p_aula and user_id = v_uid;
  return json_build_object('iniciada_em', r.iniciada_em, 'concluida_em', r.concluida_em);
end $$;
revoke execute on function public.registrar_progresso(uuid, text) from public, anon;
grant execute on function public.registrar_progresso(uuid, text) to authenticated;

-- Entrega de atividade online com correção manual.
create or replace function public.entregar_atividade(p_atividade uuid, p_resposta text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); x record; v_curso text; e record;
begin
  if v_uid is null then raise exception 'sem_login'; end if;
  select at.*, a.curso_id as curso, a.publicada into x from public.atividades at join public.aulas a on a.id = at.aula_id where at.id = p_atividade;
  if not found or not x.publicada or not interno.estudo_o_curso(x.curso) then raise exception 'sem_acesso'; end if;
  if not interno.aula_aberta(v_uid, x.aula_id) then raise exception 'aula_bloqueada'; end if;
  if x.modalidade <> 'online' or x.correcao <> 'manual' then raise exception 'entrega_nao_online'; end if;
  if coalesce(trim(p_resposta), '') = '' then raise exception 'resposta_vazia'; end if;
  select * into e from public.entregas where atividade_id = p_atividade and user_id = v_uid;
  if found and e.tentativas >= x.tentativas then raise exception 'sem_tentativas'; end if;
  insert into public.entregas (atividade_id, user_id, situacao, resposta, tentativas, entregue_em)
    values (p_atividade, v_uid, 'entregue', p_resposta, 1, now())
    on conflict (atividade_id, user_id) do update set situacao = 'entregue', resposta = excluded.resposta,
      tentativas = public.entregas.tentativas + 1, entregue_em = now(), nota = null, corrigida_em = null, corrigida_por = null;
  return json_build_object('situacao', 'entregue');
end $$;
revoke execute on function public.entregar_atividade(uuid, text) from public, anon;
grant execute on function public.entregar_atividade(uuid, text) to authenticated;

-- 13. Questionário: correção automática, tentativas e registro como entrega da atividade da aula.
create or replace function public.corrigir_questionario(p_aula uuid, p_respostas smallint[])
returns json language plpgsql security definer set search_path = '' as $$
declare v_acertos int := 0; v_total int := 0; r record; i int := 0; x record; e record; v_nota numeric;
begin
  if auth.uid() is null or not exists (
    select 1 from public.aulas a where a.id = p_aula and a.publicada and interno.estudo_o_curso(a.curso_id)) then
    raise exception 'sem_acesso';
  end if;
  if not interno.aula_aberta(auth.uid(), p_aula) then raise exception 'aula_bloqueada'; end if;
  select * into x from public.atividades where aula_id = p_aula and correcao = 'automatica'
    and tipo in ('questionario', 'prova', 'diagnostico', 'treino') order by ordem limit 1;
  select * into e from public.entregas where atividade_id = x.id and user_id = auth.uid();
  if e.tentativas >= x.tentativas then raise exception 'sem_tentativas'; end if;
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
  if x.id is not null then
    v_nota := case when x.avaliativa and v_total > 0 then round(v_acertos::numeric / v_total * x.nota_maxima, 2) end;
    insert into public.entregas (atividade_id, user_id, situacao, nota, tentativas, entregue_em)
      values (x.id, auth.uid(), case when v_nota is not null then 'corrigida' else 'entregue' end, v_nota, 1, now())
      on conflict (atividade_id, user_id) do update set situacao = excluded.situacao, nota = excluded.nota,
        tentativas = public.entregas.tentativas + 1, entregue_em = now();
  end if;
  return json_build_object('acertos', v_acertos, 'total', v_total, 'nota', v_nota, 'nota_maxima', x.nota_maxima,
    'tentativas_restantes', case when x.id is not null then x.tentativas - coalesce(e.tentativas, 0) - 1 end);
end $$;
revoke execute on function public.corrigir_questionario(uuid, smallint[]) from public, anon;
grant execute on function public.corrigir_questionario(uuid, smallint[]) to authenticated;
