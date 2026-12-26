# Regras pedagógicas do Tech Solidário

Tudo é calculado no banco (Supabase), no fuso America/Sao_Paulo. O site só mostra o resultado.
Migração: `supabase/migrations/20261220020000_gestao_pedagogica.sql`. Testes: `supabase/tests/gestao_pedagogica.sql`.

## Encontros e aulas

- Cada turma tem encontros semanais, gerados de `inicio` a `fim` (tabela `encontros`). Datas podem ser ajustadas pela equipe (feriado, reposição).
- Cada aula aponta para um encontro (`aulas.encontro`). Os capítulos 00 e 01 dividem o encontro 1: a acolhida não cria uma 13ª aula nem aumenta a carga horária.
- O capítulo 00 é obrigatório, diagnóstico e sem nota: o banco recusa atividade avaliativa nele.

## Frequência

| Situação | Quem registra | Conta como presença |
|---|---|---|
| `solicitada` | o aluno, pelo botão "Confirmar presença", só no dia do encontro | não (aguarda o professor) |
| `validada` | professor da turma ou coordenação | sim |
| `ausente` | professor da turma ou coordenação | não |
| `justificada` | professor da turma ou coordenação | não conta como presença, mas não bloqueia a aula |

- Entrar no portal não é presença. A confirmação do aluno é só uma solicitação.
- A primeira confirmação fica guardada com data e hora do servidor (`solicitada_em`) e não muda quando o professor valida ou corrige.
- Um registro por aluno e encontro (chave primária): não há duplicidade.
- Encontro que já passou sem nenhum registro é tratado como falta não registrada.
- Turmas de teste (`turmas.presenca_livre`) ignoram o calendário.

## Progressão

Estados de cada aula para cada aluno: `bloqueada`, `disponivel`, `em_andamento`, `aguardando_avaliacao`, `concluida`, `recuperacao_pendente`.

- Uma aula abre quando está publicada, a data do encontro chegou e a aula anterior saiu do caminho (concluída, aguardando avaliação ou em recuperação).
- **Concluída**: o aluno marcou a aula como feita, a presença está validada ou justificada, as atividades obrigatórias foram entregues e nada espera correção ou recuperação.
- **Aguardando avaliação**: o aluno terminou, mas a presença ainda não foi validada ou há atividade avaliativa sem correção.
- **Recuperação pendente**: falta, atividade não entregue ou nota abaixo de 70% numa atividade que permite recuperação.
- Falta ou nota baixa nunca trancam o curso: a aula seguinte abre e a pendência fica no boletim.
- O professor pode liberar uma aula antes da hora (liberação excepcional). O motivo é obrigatório e fica na auditoria.

## Atividades

Campos (tabela `atividades`): identificador (`id` e `codigo` legível), título, instruções, modalidade (presencial/online), tipo, obrigatória, avaliativa, nota máxima, categoria, peso na categoria, critérios de correção, prazo (dias após o encontro), tentativas, correção automática ou manual, se permite recuperação.

- Atividade avaliativa sempre tem categoria e nota máxima. O portal mostra "Vale nota" antes de o aluno começar.
- Diagnóstico e treino nunca valem nota e não entram na média.
- O questionário da aula com correção automática é corrigido no servidor. O gabarito nunca vai para o navegador. As tentativas são limitadas.

## Notas

Situações de cada entrega: `pendente`, `entregue` (aguarda correção), `corrigida`, `recuperada`, `nao_entregue`.

- Pendente ou entregue sem correção **não** vira zero: fica fora da média até ser corrigida.
- Só `nao_entregue`, marcada pelo professor, conta como zero.
- Na recuperação vale a maior nota entre a original e a de recuperação.

### Composição da média (0 a 10)

| Categoria | Peso |
|---|---|
| Exercícios e avaliações presenciais | 30% |
| Projeto final | 30% |
| Participação e frequência | 20% |
| Atividades e avaliações online | 20% |

- Dentro de cada categoria, as atividades corrigidas pesam conforme `peso`, em proporção da nota máxima.
- Participação e frequência: a frequência validada. Se houver atividades de participação com nota, metade frequência e metade essas atividades.
- **Média parcial**: considera só as categorias que já têm nota, com os pesos redistribuídos.
- **Média final**: só existe depois do último encontro e com todas as avaliações corrigidas. Usa a frequência sobre o total de encontros.
- **Categoria sem atividade que vale nota** fica fora da média final também, e o peso das outras é redistribuído (`interno.media_ponderada`).
- **Ciclo 2027 (decisão confirmada pelo Pedro em 26/12/2026):** nas 52 aulas, só o projeto final vale nota; os exercícios presenciais e os treinos online são prática, sem nota. Então a média fica **projeto final 60% + frequência 40%**, e o site diz isso. Se uma aula passar a ter outra atividade que vale nota, os pesos mudam sozinhos no servidor, e é preciso atualizar o texto em `src/data/courses.ts` (`grading`).

## Certificação

O aluno é apto quando cumpre as quatro condições juntas:

1. Frequência validada de pelo menos 75% dos encontros.
2. Entrega de pelo menos 70% das atividades obrigatórias.
3. Média final de pelo menos 7,0.
4. Projeto final entregue e apresentado.

Antes do fim do curso a situação é `em_andamento`. Depois, `apto` ou `nao_apto`.

## Segurança e auditoria

- O aluno só vê os próprios registros. Quem lança frequência e nota é a coordenação ou o professor responsável pela turma (`turmas.professor_id`).
- O aluno só age pelas funções do servidor: `solicitar_presenca`, `registrar_progresso`, `entregar_atividade` e `corrigir_questionario`. Ele não grava direto nas tabelas.
- Toda alteração em presenças, entregas e progresso vai para `auditoria` (antes, depois, quem e quando). Só a coordenação lê.
- Importação de conteúdo cadastra configuração pedagógica. Nunca cria presença, nota ou conclusão de aluno.

## Funções do servidor

| Função | Para quem | O que faz |
|---|---|---|
| `meu_progresso(curso)` | aluno | estado de cada aula publicada |
| `solicitar_presenca(aula)` | aluno | confirmação de presença no dia do encontro |
| `registrar_progresso(aula, 'iniciar' ou 'concluir')` | aluno | acompanhamento da aula |
| `entregar_atividade(atividade, resposta)` | aluno | entrega online com correção manual |
| `corrigir_questionario(aula, respostas)` | aluno | correção automática e registro da nota |
| `boletim(curso, aluno?)` | aluno (o próprio) ou professor da turma | boletim completo calculado no servidor |
