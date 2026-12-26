-- Dados FICTÍCIOS para o banco de HOMOLOGAÇÃO. Nunca rodar na produção.
-- Ordem: aplicar as migrations num projeto vazio e depois este arquivo.
-- Nomes, telefones e endereços são inventados. Telefones começam com 000 (não existem).

-- Trava 1: só roda num banco sem nenhuma inscrição.
do $$
begin
  if exists (select 1 from public.inscricoes) or exists (select 1 from public.estudantes) then
    raise exception 'Este banco já tem cadastros. Este arquivo é só para a homologação vazia.';
  end if;
end $$;

-- Trava 2: marca o banco como homologação (consultável pelo painel e pelos testes).
comment on schema public is 'tech-solidario: HOMOLOGACAO (dados ficticios)';

-- Turmas de teste ocultas: não contam vagas e aceitam presença em qualquer dia.
insert into public.turmas (curso_id, ciclo, inicio, fim, horario, vagas, presenca_livre)
select id, '0000-teste', current_date, current_date + 90, 'Turma de teste', 13, true from public.cursos
on conflict (curso_id, ciclo) do nothing;

-- Abre as inscrições das turmas de 2027 só neste banco.
update public.turmas set inscricoes_abertas = true where ciclo = '2027-1';

-- Inscrições pela mesma função que o site usa (vagas, espera e consentimento entram pelo caminho real).
do $$
declare
  t uuid;
  i int;
  bairros text[] := array['Centro', 'Jardim das Flores', 'Vila Nova', 'Parque Azul'];
begin
  select id into t from public.turmas where curso_id = 'informatica-do-zero' and ciclo = '2027-1';
  -- 14 pessoas: 12 vagas e 2 na lista de espera.
  for i in 1..14 loop
    perform public.inscrever(jsonb_build_object(
      'turma_id', t,
      'nome', 'Pessoa Fictícia ' || lpad(i::text, 2, '0'),
      'telefone', '000000000' || lpad(i::text, 2, '0'),
      'idade', case when i % 5 = 0 then 14 else 20 + i * 3 end,
      'responsavel', case when i % 5 = 0 then 'Responsável Fictício ' || i end,
      'endereco', 'Rua Inventada, ' || (100 + i),
      'bairro', bairros[1 + i % 4],
      'cidade', 'Serra Azul',
      'gmail', case when i <= 6 then 'ficticio.techsolidario.' || lpad(i::text, 2, '0') || '@gmail.com' end,
      'experiencia', (array['Nunca usei', 'Sei o básico', 'Uso bem e quero evoluir'])[1 + i % 3],
      'alfabetizado', true, 'consentimento', true, 'versao_politica', 'homologacao'));
  end loop;
end $$;

-- As 6 primeiras, que têm Gmail, ficam matriculadas.
update public.inscricoes set situacao = 'matriculada'
where situacao = 'reservada' and estudante_id in (select id from public.estudantes where gmail is not null);

-- Conferência rápida.
select t.curso_id, t.ciclo, i.situacao, count(*) from public.inscricoes i join public.turmas t on t.id = i.turma_id group by 1, 2, 3 order by 1, 2, 3;
