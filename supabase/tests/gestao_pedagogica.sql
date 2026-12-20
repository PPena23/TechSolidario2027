-- Testes de frequência, progressão, notas e certificação.
-- Rodam dentro de uma transação que é desfeita no fim: nada fica gravado.
-- Usam o aluno e a turma de teste (ciclo '0000-teste'); a turma ganha datas relativas a hoje só durante o teste.
-- Resultado: uma linha por teste com ok = true/false.
begin;
create temp table resultado (n serial, teste text, ok boolean, detalhe text);

do $$
declare
  v_aluno uuid := (select user_id from public.estudantes where gmail = 'planetlan@gmail.com');
  v_prof uuid := (select user_id from public.equipe where papel = 'coordenacao' and ativo limit 1);
  v_curso text := 'informatica-do-zero';
  v_turma uuid; v_hoje date := interno.hoje();
  a0 uuid; a1 uuid; a2 uuid; a3 uuid;
  t_diag uuid; t_ex uuid; t_quiz uuid; t_proj uuid;
  e1 uuid; e2 uuid; j json; s text; n int; v numeric; ok boolean; err text;
  res text[] := '{}';
begin
  -- Cenário: encontro 1 foi há 7 dias, encontro 2 é hoje, encontro 3 é daqui a 7 dias.
  select t.id into v_turma from public.turmas t where t.curso_id = v_curso and t.ciclo = '0000-teste';
  update public.turmas set inicio = v_hoje - 7, fim = v_hoje + 70, presenca_livre = false where id = v_turma;
  delete from public.encontros where turma_id = v_turma;
  perform interno.gerar_encontros(v_turma);
  select id into e1 from public.encontros where turma_id = v_turma and numero = 1;
  select id into e2 from public.encontros where turma_id = v_turma and numero = 2;
  update public.aulas set publicada = (numero <= 4) where curso_id = v_curso;
  select id into a0 from public.aulas where curso_id = v_curso and numero = 0;
  select id into a1 from public.aulas where curso_id = v_curso and numero = 1;
  select id into a2 from public.aulas where curso_id = v_curso and numero = 2;
  select id into a3 from public.aulas where curso_id = v_curso and numero = 3;
  delete from public.questoes where aula_id in (a0, a1, a2, a3);
  delete from public.atividades where aula_id in (a0, a1, a2, a3);
  delete from public.respostas_questionario where user_id = v_aluno;

  insert into public.atividades (aula_id, codigo, titulo, modalidade, tipo, obrigatoria, avaliativa, correcao)
    values (a0, 'diagnostico', 'Diagnóstico', 'online', 'diagnostico', true, false, 'automatica') returning id into t_diag;
  insert into public.atividades (aula_id, codigo, titulo, modalidade, tipo, obrigatoria, avaliativa, nota_maxima, categoria, permite_recuperacao)
    values (a1, 'exercicio-sala', 'Exercício em sala', 'presencial', 'exercicio', true, true, 10, 'presencial', true) returning id into t_ex;
  insert into public.atividades (aula_id, codigo, titulo, modalidade, tipo, obrigatoria, avaliativa, nota_maxima, categoria, correcao, tentativas)
    values (a2, 'questionario', 'Questionário', 'online', 'questionario', true, true, 10, 'online', 'automatica', 2) returning id into t_quiz;
  insert into public.atividades (aula_id, codigo, titulo, modalidade, tipo, obrigatoria, avaliativa, nota_maxima, categoria)
    values (a3, 'projeto-final', 'Projeto final', 'presencial', 'projeto', true, true, 10, 'projeto') returning id into t_proj;
  with q as (insert into public.questoes (aula_id, ordem, enunciado, alternativas, conta_nota)
    values (a0, 1, 'Já usou computador?', array['Sim', 'Não'], false),
           (a2, 1, 'P1', array['certa', 'errada'], true), (a2, 2, 'P2', array['certa', 'errada'], true) returning id)
  insert into public.gabaritos (questao_id, correta) select id, 0 from q;

  -- Regras estruturais
  res := res || format('ok|capítulos 0 e 1 no mesmo encontro|%s', (select array_agg(encontro order by numero) from public.aulas where id in (a0, a1)));
  if (select count(distinct encontro) from public.aulas where id in (a0, a1)) <> 1 then res[array_length(res, 1)] := replace(res[array_length(res, 1)], 'ok|', 'FALHA|'); end if;
  begin
    insert into public.atividades (aula_id, codigo, titulo, modalidade, tipo, avaliativa, nota_maxima, categoria)
      values (a0, 'prova-x', 'Prova', 'online', 'prova', true, 10, 'online');
    res := res || 'FALHA|acolhida não aceita atividade com nota|aceitou';
  exception when others then res := res || ('ok|acolhida não aceita atividade com nota|' || sqlerrm); end;

  -- Aluno
  perform set_config('request.jwt.claims', json_build_object('sub', v_aluno, 'role', 'authenticated')::text, true);
  set local role authenticated;
  j := public.meu_progresso(v_curso);
  reset role;
  -- O encontro 1 passou sem presença: a acolhida vira recuperação pendente (falta), sem trancar o curso.
  res := res || format('%s|início: encontro passado sem presença vira falta; encontro futuro bloqueado|%s',
    case when (select estado from interno.estado_aulas(v_aluno, v_curso) where aula_id = a0) = 'recuperacao_pendente'
      and (select estado from interno.estado_aulas(v_aluno, v_curso) where aula_id = a3) = 'bloqueada' then 'ok' else 'FALHA' end, left(j::text, 80));

  set local role authenticated;
  begin perform public.solicitar_presenca(a0); err := 'aceitou'; exception when others then err := sqlerrm; end;
  reset role;
  res := res || format('%s|presença fora do dia é recusada|%s', case when err = 'fora_do_dia' then 'ok' else 'FALHA' end, err);

  set local role authenticated;
  j := public.corrigir_questionario(a0, array[0]::smallint[]);
  perform public.registrar_progresso(a0, 'concluir');
  reset role;
  res := res || format('%s|diagnóstico entregue sem nota|%s', case when (select situacao = 'entregue' and nota is null from public.entregas where atividade_id = t_diag and user_id = v_aluno) then 'ok' else 'FALHA' end, j);
  s := (select estado from interno.estado_aulas(v_aluno, v_curso) where aula_id = a1);
  res := res || format('%s|ausência não tranca o curso: aula 1 abre com recuperação|%s', case when s = 'recuperacao_pendente' then 'ok' else 'FALHA' end, s);

  set local role authenticated;
  j := public.solicitar_presenca(a2);
  perform public.solicitar_presenca(a2);
  reset role;
  select count(*) into n from public.presencas where encontro_id = e2 and user_id = v_aluno;
  res := res || format('%s|presença no dia fica solicitada, sem duplicar|%s linha(s) %s', case when n = 1 and j->>'situacao' = 'solicitada' then 'ok' else 'FALHA' end, n, j);

  set local role authenticated;
  j := public.corrigir_questionario(a2, array[0, 1]::smallint[]);
  j := public.corrigir_questionario(a2, array[0, 1]::smallint[]);
  begin perform public.corrigir_questionario(a2, array[0, 0]::smallint[]); err := 'aceitou'; exception when others then err := sqlerrm; end;
  perform public.registrar_progresso(a2, 'concluir');
  reset role;
  res := res || format('%s|questionário: nota 5 e no máximo 2 tentativas|%s / %s', case when (j->>'nota')::numeric = 5 and err = 'sem_tentativas' then 'ok' else 'FALHA' end, j, err);
  s := (select estado from interno.estado_aulas(v_aluno, v_curso) where aula_id = a2);
  res := res || format('%s|presença só solicitada: aula aguarda avaliação|%s', case when s = 'aguardando_avaliacao' then 'ok' else 'FALHA' end, s);
  s := (select estado from interno.estado_aulas(v_aluno, v_curso) where aula_id = a3);
  res := res || format('%s|aula de encontro futuro fica bloqueada|%s', case when s = 'bloqueada' then 'ok' else 'FALHA' end, s);

  set local role authenticated;
  update public.entregas set nota = 10 where atividade_id = t_quiz and user_id = v_aluno;
  get diagnostics n = row_count;
  begin select count(*) into v from public.gabaritos; exception when insufficient_privilege then v := 0; end;
  begin perform public.boletim(v_curso, v_prof); err := 'aceitou'; exception when others then err := sqlerrm; end;
  reset role;
  res := res || format('%s|aluno não altera nota, não lê gabarito nem boletim alheio|%s linha(s), %s gabarito(s), %s', case when n = 0 and v = 0 and err = 'sem_acesso' then 'ok' else 'FALHA' end, n, v, err);

  -- Professor (coordenação)
  perform set_config('request.jwt.claims', json_build_object('sub', v_prof, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.presencas (encontro_id, user_id, situacao, observacao) values (e1, v_aluno, 'justificada', 'Atestado');
  update public.presencas set situacao = 'validada', solicitada_em = null where encontro_id = e2 and user_id = v_aluno;
  insert into public.entregas (atividade_id, user_id, situacao, nota) values (t_ex, v_aluno, 'corrigida', 6);
  reset role;
  res := res || format('%s|validação mantém a primeira confirmação do aluno|%s', case when (select solicitada_em is not null and registrada_por = v_prof from public.presencas where encontro_id = e2 and user_id = v_aluno) then 'ok' else 'FALHA' end, (select solicitada_em from public.presencas where encontro_id = e2 and user_id = v_aluno));
  res := res || format('%s|acolhida concluída com ausência justificada|%s', case when (select estado from interno.estado_aulas(v_aluno, v_curso) where aula_id = a0) = 'concluida' then 'ok' else 'FALHA' end, (select estado from interno.estado_aulas(v_aluno, v_curso) where aula_id = a0));
  res := res || format('%s|presença validada conclui a aula 2|%s', case when (select estado from interno.estado_aulas(v_aluno, v_curso) where aula_id = a2) = 'concluida' then 'ok' else 'FALHA' end, (select estado from interno.estado_aulas(v_aluno, v_curso) where aula_id = a2));
  s := (select estado from interno.estado_aulas(v_aluno, v_curso) where aula_id = a1);
  res := res || format('%s|nota 6 de 10 pede recuperação|%s', case when s = 'recuperacao_pendente' then 'ok' else 'FALHA' end, s);

  set local role authenticated;
  update public.entregas set situacao = 'recuperada', nota_recuperacao = 8 where atividade_id = t_ex and user_id = v_aluno;
  begin update public.entregas set nota = 11 where atividade_id = t_ex and user_id = v_aluno; err := 'aceitou'; exception when others then err := sqlerrm; end;
  begin insert into public.progresso_aulas (aula_id, user_id, liberada_em) values (a3, v_aluno, now()); s := 'aceitou'; exception when others then s := sqlerrm; end;
  insert into public.progresso_aulas (aula_id, user_id, liberada_em, motivo_liberacao) values (a3, v_aluno, now(), 'Reposição combinada');
  reset role;
  res := res || format('%s|nota acima do máximo é recusada|%s', case when err = 'nota_acima_do_maximo' then 'ok' else 'FALHA' end, err);
  res := res || format('%s|liberação excepcional exige motivo e abre a aula|%s / %s', case when s = 'liberacao_sem_motivo' and (select estado from interno.estado_aulas(v_aluno, v_curso) where aula_id = a3) <> 'bloqueada' then 'ok' else 'FALHA' end, s, (select estado from interno.estado_aulas(v_aluno, v_curso) where aula_id = a3));

  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', v_aluno, 'role', 'authenticated')::text, true);
  perform public.registrar_progresso(a1, 'concluir');
  j := public.boletim(v_curso);
  reset role;
  s := (select estado from interno.estado_aulas(v_aluno, v_curso) where aula_id = a1);
  res := res || format('%s|recuperação feita e aula concluída|%s', case when s = 'concluida' then 'ok' else 'FALHA' end, s);
  -- presencial 8/10, online 5/10, participação = frequência 1 de 2 encontros = 0,5, projeto ainda sem nota (fica fora)
  -- parcial = 10 * (0,3*0,8 + 0,2*0,5 + 0,2*0,5) / 0,7 = 6,29
  res := res || format('%s|média parcial 6,29 sem transformar projeto pendente em zero|%s', case when (j->>'media_parcial')::numeric = 6.29 and j->'categorias'->'projeto'->>'media' is null then 'ok' else 'FALHA' end, j->>'media_parcial');
  res := res || format('%s|média final só no fim do curso|%s', case when j->>'media_final' is null then 'ok' else 'FALHA' end, j->>'media_final');
  res := res || format('%s|boletim: frequência, projeto e certificação|%s %s %s', case when (j->'frequencia'->>'acumulada')::numeric = 0.5 and j->>'projeto' = 'pendente' and j->'certificacao'->>'situacao' = 'em_andamento' then 'ok' else 'FALHA' end, j->'frequencia', j->>'projeto', j->'certificacao'->>'situacao');
  select count(*) into n from public.auditoria where tabela in ('presencas', 'entregas', 'progresso_aulas') and em >= now();
  res := res || format('%s|alterações de frequência e nota ficam na auditoria|%s registros', case when n >= 6 then 'ok' else 'FALHA' end, n);

  -- Cálculos puros
  res := res || format('%s|média: tudo 100%% dá 10|%s', case when interno.media_ponderada(1, 1, 1, 1) = 10 then 'ok' else 'FALHA' end, interno.media_ponderada(1, 1, 1, 1));
  res := res || format('%s|média: pesos 30/30/20/20|%s', case when interno.media_ponderada(1, 0, 0, 0) = 3 and interno.media_ponderada(0, 0, 1, 0) = 2 then 'ok' else 'FALHA' end, interno.media_ponderada(1, 0, 0, 0));
  res := res || format('%s|média: sem notas fica vazia, não zero|%s', case when interno.media_ponderada(null, null, null, null) is null then 'ok' else 'FALHA' end, coalesce(interno.media_ponderada(null, null, null, null)::text, 'vazia'));
  ok := interno.situacao_certificacao(0.75, 0.70, 7, true, true) = 'apto'
    and interno.situacao_certificacao(0.74, 0.70, 7, true, true) = 'nao_apto'
    and interno.situacao_certificacao(0.75, 0.69, 7, true, true) = 'nao_apto'
    and interno.situacao_certificacao(0.75, 0.70, 6.99, true, true) = 'nao_apto'
    and interno.situacao_certificacao(0.75, 0.70, 7, false, true) = 'nao_apto'
    and interno.situacao_certificacao(0.50, 0.70, null, false, false) = 'em_andamento';
  res := res || format('%s|certificação: 75%% frequência, 70%% entregas, média 7 e projeto apresentado|limites conferidos', case when ok then 'ok' else 'FALHA' end);

  insert into resultado (teste, ok, detalhe)
    select split_part(r, '|', 2), split_part(r, '|', 1) = 'ok', split_part(r, '|', 3) from unnest(res) r;
end $$;

select json_agg(json_build_object('ok', ok, 'teste', teste, 'detalhe', left(detalhe, 160)) order by n) from resultado;
rollback;
