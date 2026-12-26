-- DESFAZ as migrations 20261222120000_protecao_e_gestao e 20261222130000_versoes_e_importacao.
-- Use só se algo der errado depois de aplicá-las. Roda numa transação: ou volta tudo, ou nada.
-- ATENÇÃO: apaga as versões, importações, progresso por etapa e tentativas gravados depois da aplicação.
-- As colunas novas de aulas, atividades, questoes e gabaritos ficam (não atrapalham o código antigo).
begin;

-- Funções novas
drop function if exists public.progresso_turma(uuid), public.chamada(uuid), public.minhas_turmas(), public.aula_professor(uuid, uuid),
  public.responder_questionario(uuid, text, smallint[]), public.registrar_etapa(uuid, text, boolean), public.aula_estudo(uuid),
  public.publicar_versao(uuid), public.descartar_rascunho(uuid), public.importar_aula(jsonb, text), public.previa_importacao(jsonb),
  public.registrar_presenca(uuid, uuid, text, boolean, text), public.registrar_entrega(uuid, uuid, text, numeric, text, boolean);
drop function if exists interno.conferir_aula_v2(jsonb), interno.separar_aula(jsonb);

-- Tabelas novas
drop trigger if exists aula_versoes_auditoria on public.aula_versoes;
alter table public.aulas drop column if exists versao_id;
drop table if exists public.tentativas_questionario, public.progresso_etapas, public.recursos, public.aula_versoes_privado;
alter table public.importacoes drop constraint if exists importacoes_versao_fk;
drop table if exists public.aula_versoes, public.importacoes;
drop function if exists interno.auditar_versao();
drop trigger if exists aulas_chave_fixa on public.aulas;
drop function if exists interno.chave_fixa();
drop trigger if exists aulas_publicar on public.aulas;
drop function if exists interno.publicar_so_coordenacao();
drop policy if exists "Aulas (arquivos): logado lê" on storage.objects;
drop policy if exists "Aulas (arquivos): equipe envia" on storage.objects;
delete from storage.buckets where id = 'aulas' and not exists (select 1 from storage.objects where bucket_id = 'aulas');

-- Regras de acesso antigas
drop policy if exists "Aulas: equipe do curso vê; aluno vê as publicadas já abertas" on public.aulas;
drop policy if exists "Aulas: equipe do curso inclui" on public.aulas;
drop policy if exists "Aulas: equipe do curso altera" on public.aulas;
create policy "Aulas: aluno matriculado vê as publicadas" on public.aulas for select to authenticated
  using ((publicada and interno.estudo_o_curso(curso_id)) or (select interno.tem_papel('coordenacao', 'professor')));
create policy "Aulas: equipe inclui" on public.aulas for insert to authenticated with check ((select interno.tem_papel('coordenacao', 'professor')));
create policy "Aulas: equipe altera" on public.aulas for update to authenticated
  using ((select interno.tem_papel('coordenacao', 'professor'))) with check ((select interno.tem_papel('coordenacao', 'professor')));

drop policy if exists "Questões: equipe do curso vê; aluno vê as da aula aberta" on public.questoes;
drop policy if exists "Questões: equipe do curso cuida" on public.questoes;
create policy "Questões: matriculado vê as da aula publicada" on public.questoes for select to authenticated
  using (exists (select 1 from public.aulas a where a.id = aula_id and a.publicada and interno.estudo_o_curso(a.curso_id))
         or (select interno.tem_papel('coordenacao', 'professor')));
create policy "Questões: equipe cuida" on public.questoes for all to authenticated
  using ((select interno.tem_papel('coordenacao', 'professor'))) with check ((select interno.tem_papel('coordenacao', 'professor')));

drop policy if exists "Gabaritos: só a equipe do curso" on public.gabaritos;
create policy "Gabaritos: só a equipe" on public.gabaritos for all to authenticated
  using ((select interno.tem_papel('coordenacao', 'professor'))) with check ((select interno.tem_papel('coordenacao', 'professor')));

drop policy if exists "Respostas: o aluno vê as suas, o professor da turma vê as da turma" on public.respostas_questionario;
create policy "Respostas: o aluno vê as suas, a equipe vê todas" on public.respostas_questionario for select to authenticated
  using (user_id = (select auth.uid()) or (select interno.tem_papel('coordenacao', 'professor')));

drop policy if exists "Atividades: equipe do curso vê; aluno vê as da aula aberta" on public.atividades;
drop policy if exists "Atividades: equipe do curso cuida" on public.atividades;
create policy "Atividades: aluno matriculado vê as da aula publicada" on public.atividades for select to authenticated using (
  exists (select 1 from public.aulas a where a.id = aula_id and a.publicada and interno.estudo_o_curso(a.curso_id))
  or (select interno.tem_papel('coordenacao', 'professor')));
create policy "Atividades: equipe cuida" on public.atividades for all to authenticated
  using ((select interno.tem_papel('coordenacao', 'professor'))) with check ((select interno.tem_papel('coordenacao', 'professor')));

drop function if exists interno.curso_da_aula(uuid), interno.leciona_curso(text);

-- Progressão como era em 20/12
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

commit;
