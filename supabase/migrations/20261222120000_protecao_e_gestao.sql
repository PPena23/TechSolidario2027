-- Proteção e gestão pedagógica (P0 da auditoria de 20/12/2026).
-- 1. Só a coordenação publica aulas ou mexe em aula já publicada.
-- 2. Professor só cuida das aulas, questões, gabaritos e atividades dos cursos em que tem turma.
-- 3. O aluno não lê o conteúdo de aula bloqueada (aula, questões e atividades).
-- 4. Registro de atividade presencial pela equipe, com e sem nota.
-- 5. Progressão: aulas do mesmo encontro abrem juntas; pendência que depende da equipe não tranca o curso.
-- Aditiva: não apaga tabela nem registro.

-- 1. Quem leciona um curso: coordenação, ou professor responsável por alguma turma dele.
create or replace function interno.leciona_curso(p_curso text) returns boolean
language sql stable security definer set search_path = '' as $$
  select interno.tem_papel('coordenacao')
    or (interno.tem_papel('professor') and exists (select 1 from public.turmas t where t.curso_id = p_curso and t.professor_id = auth.uid())) $$;
grant execute on function interno.leciona_curso(text) to authenticated;

create or replace function interno.curso_da_aula(p_aula uuid) returns text
language sql stable security definer set search_path = '' as $$
  select curso_id from public.aulas where id = p_aula $$;
grant execute on function interno.curso_da_aula(uuid) to authenticated;

-- 2. Aulas
drop policy if exists "Aulas: aluno matriculado vê as publicadas" on public.aulas;
drop policy if exists "Aulas: equipe inclui" on public.aulas;
drop policy if exists "Aulas: equipe altera" on public.aulas;
create policy "Aulas: equipe do curso vê; aluno vê as publicadas já abertas" on public.aulas for select to authenticated
  using (interno.leciona_curso(curso_id)
    or (publicada and interno.estudo_o_curso(curso_id) and interno.aula_aberta((select auth.uid()), id)));
create policy "Aulas: equipe do curso inclui" on public.aulas for insert to authenticated
  with check (interno.leciona_curso(curso_id));
create policy "Aulas: equipe do curso altera" on public.aulas for update to authenticated
  using (interno.leciona_curso(curso_id)) with check (interno.leciona_curso(curso_id));

-- Publicar, despublicar ou alterar aula publicada: só a coordenação.
-- Sem usuário (servidor, migrations) passa: quem roda ali já é administrador do banco.
create or replace function interno.publicar_so_coordenacao() returns trigger language plpgsql set search_path = '' as $$
begin
  if auth.uid() is null or interno.tem_papel('coordenacao') then return new; end if;
  if tg_op = 'INSERT' and new.publicada then raise exception 'publicar_so_coordenacao'; end if;
  -- Registrar só a chave (importação de rascunho) não muda o que o aluno vê.
  if tg_op = 'UPDATE' and (to_jsonb(new) - 'chave') = (to_jsonb(old) - 'chave') then return new; end if;
  if tg_op = 'UPDATE' and (new.publicada is distinct from old.publicada or old.publicada) then raise exception 'publicar_so_coordenacao'; end if;
  return new;
end $$;
drop trigger if exists aulas_publicar on public.aulas;
create trigger aulas_publicar before insert or update on public.aulas for each row execute function interno.publicar_so_coordenacao();

-- 3. Questões, gabaritos, respostas e atividades
drop policy if exists "Questões: matriculado vê as da aula publicada" on public.questoes;
drop policy if exists "Questões: equipe cuida" on public.questoes;
create policy "Questões: equipe do curso vê; aluno vê as da aula aberta" on public.questoes for select to authenticated using (
  interno.leciona_curso(interno.curso_da_aula(aula_id))
  or exists (select 1 from public.aulas a where a.id = aula_id and a.publicada and interno.estudo_o_curso(a.curso_id)
             and interno.aula_aberta((select auth.uid()), a.id)));
create policy "Questões: equipe do curso cuida" on public.questoes for all to authenticated
  using (interno.leciona_curso(interno.curso_da_aula(aula_id))) with check (interno.leciona_curso(interno.curso_da_aula(aula_id)));

drop policy if exists "Gabaritos: só a equipe" on public.gabaritos;
create policy "Gabaritos: só a equipe do curso" on public.gabaritos for all to authenticated
  using (interno.leciona_curso(interno.curso_da_aula((select q.aula_id from public.questoes q where q.id = questao_id))))
  with check (interno.leciona_curso(interno.curso_da_aula((select q.aula_id from public.questoes q where q.id = questao_id))));

drop policy if exists "Respostas: o aluno vê as suas, a equipe vê todas" on public.respostas_questionario;
create policy "Respostas: o aluno vê as suas, o professor da turma vê as da turma" on public.respostas_questionario for select to authenticated
  using (user_id = (select auth.uid()) or interno.avalia(user_id, interno.curso_da_aula(aula_id)));

drop policy if exists "Atividades: aluno matriculado vê as da aula publicada" on public.atividades;
drop policy if exists "Atividades: equipe cuida" on public.atividades;
create policy "Atividades: equipe do curso vê; aluno vê as da aula aberta" on public.atividades for select to authenticated using (
  interno.leciona_curso(interno.curso_da_aula(aula_id))
  or exists (select 1 from public.aulas a where a.id = aula_id and a.publicada and interno.estudo_o_curso(a.curso_id)
             and interno.aula_aberta((select auth.uid()), a.id)));
create policy "Atividades: equipe do curso cuida" on public.atividades for all to authenticated
  using (interno.leciona_curso(interno.curso_da_aula(aula_id))) with check (interno.leciona_curso(interno.curso_da_aula(aula_id)));

-- Campos do esquema v2 que a atividade ainda não guardava.
alter table public.atividades
  add column if not exists instrucoes_celular text check (char_length(instrucoes_celular) <= 20000),
  add column if not exists formato_entrega text[],
  add column if not exists reposicao_no_laboratorio boolean not null default false;

-- 4. Progressão. Mudanças em relação à versão de 20/12:
--  a) aulas do mesmo encontro (0 e 1) abrem juntas quando a anterior foi concluída pelo aluno,
--     mesmo com a presença ainda esperando a validação;
--  b) entregar atividade conta como aula iniciada;
--  c) atividade obrigatória PRESENCIAL ainda sem registro não deixa a aula "em andamento" para sempre:
--     depende da equipe, então a aula fica "aguardando avaliação" e a seguinte abre.
create or replace function interno.estado_aulas(p_user uuid, p_curso text)
returns table (aula_id uuid, numero smallint, titulo text, encontro smallint, encontro_id uuid, data date,
  presenca text, solicitada_em timestamptz, iniciada_em timestamptz, concluida_em timestamptz, liberada_excecao boolean,
  obrigatorias int, entregues int, aguardando int, recuperar int, estado text)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_turma uuid := interno.turma_do_aluno(p_user, p_curso);
  v_livre boolean; v_hoje date := interno.hoje(); v_prev boolean := true;
  v_prev_encontro smallint; v_prev_fim boolean := false;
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
      (select count(*) from public.atividades x where x.aula_id = au.id and x.obrigatoria and x.modalidade = 'presencial'
        and not exists (select 1 from public.entregas e where e.atividade_id = x.id and e.user_id = p_user
                        and e.situacao in ('entregue', 'corrigida', 'recuperada', 'nao_entregue')))::int as pres_pend,
      (select count(*) from public.atividades x join public.entregas e on e.atividade_id = x.id and e.user_id = p_user
        where x.aula_id = au.id and x.avaliativa and e.situacao = 'entregue')::int as agu,
      exists (select 1 from public.atividades x join public.entregas e on e.atividade_id = x.id and e.user_id = p_user
        where x.aula_id = au.id and e.situacao <> 'pendente') as mexeu,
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
    v_lib := a.lib is not null
      or ((v_prev or (v_prev_fim and a.encontro = v_prev_encontro)) and (coalesce(v_livre, false) or a.dia is null or a.dia <= v_hoje));
    aula_id := a.id; numero := a.numero; titulo := a.titulo; encontro := a.encontro; encontro_id := a.en_id; data := a.dia;
    presenca := a.situacao; solicitada_em := a.sol; iniciada_em := a.ini; concluida_em := a.fim; liberada_excecao := a.lib is not null;
    obrigatorias := a.obr; entregues := a.ent; aguardando := a.agu; recuperar := a.rec;
    estado := case
      when not v_lib then 'bloqueada'
      when a.fim is not null and v_ok and a.ent >= a.obr and a.agu = 0 and a.rec = 0 then 'concluida'
      when v_aus or a.rec > 0 then 'recuperacao_pendente'
      when a.fim is not null and a.ent + a.pres_pend >= a.obr
        and (a.agu > 0 or a.situacao = 'solicitada' or a.pres_pend > 0) then 'aguardando_avaliacao'
      when a.ini is not null or a.situacao is not null or a.fim is not null or a.mexeu then 'em_andamento'
      else 'disponivel' end;
    -- Ausência ou nota baixa não trancam o curso: a aula seguinte abre e a pendência fica no boletim.
    v_prev := estado in ('concluida', 'aguardando_avaliacao', 'recuperacao_pendente');
    v_prev_fim := v_lib and a.fim is not null;
    v_prev_encontro := a.encontro;
    return next;
  end loop;
end $$;
revoke execute on function interno.estado_aulas(uuid, text) from public;

-- 5. A equipe registra a atividade de um aluno (presencial ou correção manual).
-- p_situacao: realizada | aguardando_correcao | corrigida | nao_realizada | recuperada | pendente
create or replace function public.registrar_entrega(p_atividade uuid, p_user uuid, p_situacao text,
  p_nota numeric default null, p_observacao text default null, p_apresentado boolean default null)
returns json language plpgsql security definer set search_path = '' as $$
declare x record; v_sit text; v_nota numeric; v_rec numeric; e record;
begin
  if auth.uid() is null then raise exception 'sem_login'; end if;
  select at.*, a.curso_id as curso into x from public.atividades at join public.aulas a on a.id = at.aula_id where at.id = p_atividade;
  if not found or not interno.avalia(p_user, x.curso) then raise exception 'sem_acesso'; end if;
  if p_nota is not null and not x.avaliativa and p_situacao <> 'pendente' then raise exception 'atividade_sem_nota'; end if;
  select * into e from public.entregas where atividade_id = p_atividade and user_id = p_user;
  v_nota := e.nota; v_rec := e.nota_recuperacao;
  case p_situacao
    when 'realizada' then v_sit := case when x.avaliativa and p_nota is not null then 'corrigida' else 'entregue' end; v_nota := p_nota;
    when 'aguardando_correcao' then
      if not x.avaliativa then raise exception 'atividade_sem_nota'; end if;
      v_sit := 'entregue'; v_nota := null;
    when 'corrigida' then
      if not x.avaliativa then raise exception 'atividade_sem_nota'; end if;
      if p_nota is null then raise exception 'falta_nota'; end if;
      v_sit := 'corrigida'; v_nota := p_nota;
    when 'nao_realizada' then v_sit := 'nao_entregue'; v_nota := null;
    when 'recuperada' then
      if not x.avaliativa or not x.permite_recuperacao then raise exception 'atividade_sem_recuperacao'; end if;
      if p_nota is null then raise exception 'falta_nota'; end if;
      v_sit := 'recuperada'; v_rec := p_nota;
    when 'pendente' then v_sit := 'pendente'; v_nota := null; v_rec := null;
    else raise exception 'situacao_invalida';
  end case;
  insert into public.entregas (atividade_id, user_id, situacao, nota, nota_recuperacao, apresentado, entregue_em, observacao)
    values (p_atividade, p_user, v_sit, v_nota, v_rec, coalesce(p_apresentado, false),
            case when v_sit in ('entregue', 'corrigida', 'recuperada') then now() end, p_observacao)
    on conflict (atividade_id, user_id) do update set situacao = excluded.situacao, nota = excluded.nota,
      nota_recuperacao = excluded.nota_recuperacao,
      apresentado = coalesce(p_apresentado, public.entregas.apresentado),
      entregue_em = coalesce(public.entregas.entregue_em, excluded.entregue_em),
      observacao = coalesce(excluded.observacao, public.entregas.observacao);
  return (select json_build_object('situacao', situacao, 'nota', nota, 'nota_recuperacao', nota_recuperacao, 'corrigida_em', corrigida_em)
          from public.entregas where atividade_id = p_atividade and user_id = p_user);
end $$;
revoke execute on function public.registrar_entrega(uuid, uuid, text, numeric, text, boolean) from public, anon;
grant execute on function public.registrar_entrega(uuid, uuid, text, numeric, text, boolean) to authenticated;

-- 6. Chamada: o professor da turma registra ou corrige a presença de um aluno matriculado.
create or replace function public.registrar_presenca(p_encontro uuid, p_user uuid, p_situacao text,
  p_reposicao boolean default false, p_observacao text default null)
returns json language plpgsql security definer set search_path = '' as $$
declare v_turma uuid;
begin
  if auth.uid() is null then raise exception 'sem_login'; end if;
  select turma_id into v_turma from public.encontros where id = p_encontro;
  if v_turma is null or not interno.leciona(v_turma) then raise exception 'sem_acesso'; end if;
  if not exists (select 1 from public.inscricoes i join public.estudantes e on e.id = i.estudante_id
                 where i.turma_id = v_turma and e.user_id = p_user and i.situacao in ('matriculada', 'concluida')) then
    raise exception 'aluno_fora_da_turma';
  end if;
  if p_situacao not in ('validada', 'ausente', 'justificada') then raise exception 'situacao_invalida'; end if;
  insert into public.presencas (encontro_id, user_id, situacao, reposicao, observacao)
    values (p_encontro, p_user, p_situacao, coalesce(p_reposicao, false), p_observacao)
    on conflict (encontro_id, user_id) do update set situacao = excluded.situacao, reposicao = excluded.reposicao,
      observacao = coalesce(excluded.observacao, public.presencas.observacao);
  return (select json_build_object('situacao', situacao, 'solicitada_em', solicitada_em, 'registrada_em', registrada_em)
          from public.presencas where encontro_id = p_encontro and user_id = p_user);
end $$;
revoke execute on function public.registrar_presenca(uuid, uuid, text, boolean, text) from public, anon;
grant execute on function public.registrar_presenca(uuid, uuid, text, boolean, text) to authenticated;
