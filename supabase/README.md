# Banco de dados do Tech Solidário

Estrutura para o Supabase (Postgres 17). Ainda não foi aplicada em nenhum projeto.

| Arquivo | O que faz |
| --- | --- |
| `migrations/..._estrutura_inicial.sql` | Tabelas, regras, permissões e o espaço privado das fotos |
| `migrations/..._cursos_e_turmas_2027.sql` | Os 4 cursos, as 4 turmas de janeiro e as 48 aulas, com inscrições fechadas |
| `tests/banco.test.mjs` | Confere as regras em um Postgres local |

Para testar, sem Docker e sem internet: `npm run test:banco`.

## Tabelas

- **cursos, turmas, aulas, atividades**: o conteúdo. A turma guarda vagas (12), mínimo (7) e o professor.
- **estudantes**: o cadastro. Liga-se sozinho à conta do Google quando o Gmail confirmado é o mesmo da matrícula.
- **inscricoes**: reservada, matriculada, espera, cancelada ou concluida.
- **consentimentos**: quem autorizou, quando e qual versão da política.
- **presencas, entregas**: acompanhamento da turma.
- **equipe**: quem acessa o painel e com qual papel.
- **historico**: quem alterou cadastros e inscrições, sem copiar os dados.

## Quem pode o quê

| | Visitante | Aluno | Professor | Comunicação | Coordenação |
| --- | --- | --- | --- | --- | --- |
| Cursos e número de vagas | vê | vê | vê | vê | edita |
| Cadastros e fotos | não | só o seu, sem editar | só das suas turmas | não | todos |
| Inscrições | não | só a sua | só das suas turmas | não | todas |
| Aulas e atividades | não | do curso em que está matriculado | edita | não | edita |
| Presença e notas | não | só as suas | registra nas suas turmas | não | todas |
| Equipe e histórico | não | não | só o próprio acesso | só o próprio acesso | todos |

Quem está na coordenação não altera nem remove o próprio acesso, para a equipe não ficar trancada do lado de fora.

## Regras que o banco garante

- A 13ª pessoa vai para a lista de espera. A turma é travada durante a contagem, para duas pessoas não ocuparem a mesma vaga.
- Cancelou antes do início das aulas: a primeira da espera recebe a vaga. O campo `chamada_em` avisa a equipe para ligar.
- Menor de 18 anos exige responsável. Matrícula exige Gmail. Telefone e endereço são obrigatórios. A foto é opcional.
- O site não grava direto: a inscrição passa por uma função de servidor (`functions/inscrever`), que confere se não é robô e guarda a foto, se houver.

## Primeira pessoa da coordenação

O painel não cria o primeiro acesso. Depois que a pessoa entrar uma vez com o Google, rode no editor SQL do Supabase, trocando o e-mail e o nome:

```sql
insert into public.equipe (user_id, nome, papel)
select id, 'Nome da pessoa', 'coordenacao' from auth.users where email = 'pessoa@gmail.com';
```

## Prazos de guarda

`dados_vencidos()` lista o que passou do prazo da página /privacidade. O servidor apaga a foto pela API de arquivos e depois chama `apagar_contato` ou exclui o cadastro. A rotina automática entra na próxima etapa.
