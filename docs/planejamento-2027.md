# Tech Solidário 2027: mapa de acompanhamento

## Decisões registradas

- Cursos presenciais na Casa da Cultura, de segunda a quinta, das 19h15 às 21h, um por noite.
- Os cursos duram 12 semanas: 21 horas na sala e cerca de 6 horas online. Início em 11 de janeiro de 2027 (segunda), e nos dias 12, 13 e 14 para os outros cursos.
- A turma começa com pelo menos 7 inscritos e fecha com 12 pessoas. Depois disso, as inscrições vão para a lista de espera. O site mostra só "12 alunos por turma"; o mínimo de 7 é controle interno e aparece no painel.
- A foto é obrigatória no cadastro, aparece no perfil do aluno e não pode ser trocada por ele.
- Para alunos a partir de 10 anos que já sabem ler e escrever. Menores de 18 precisam do responsável.
- Obrigatórios na matrícula: foto, nome, telefone com WhatsApp, endereço, idade e Gmail.
- Quem não tem Gmail reserva a vaga e cria a conta em casa (`/criar-gmail`) ou na acolhida. A matrícula só é concluída com o Gmail.
- A primeira aula começa com a acolhida: apresentação do sistema e criação do Gmail.
- Para concluir a inscrição é obrigatório seguir o canal no YouTube e o Instagram. Para menores, quem segue é o responsável.
- O sistema começa do zero, sem alunos. Os dados fictícios saem quando o banco entrar.
- Site em techsolidario.com.br, aulas em ead.techsolidario.com.br, hospedagem na Hostinger, vídeos no YouTube e banco de dados no Supabase. Plano em `docs/fase-2-producao.md`.
- Todos os gabinetes serão reaproveitados.
- A sala terá 13 computadores. O 13º fica de apoio e pode ser usado por quem precisar.
- Realização: Prefeitura Municipal de Serra Azul. Apoio: Casa da Cultura de Serra Azul.
- O conteúdo das aulas é produzido no ChatGPT e publicado depois no portal do aluno.
- Antes de abrir a arrecadação, definir formalmente quem recebe e administra os recursos.

| Dia | Curso | Temas |
| --- | --- | --- |
| Segunda | Programação do Zero | Lógica, fundamentos, algoritmos, primeiros projetos |
| Terça | Criação de Sites | HTML, CSS, JavaScript, construção e publicação |
| Quarta | Informática do Zero | Computador, Windows, digitação, internet, arquivos, escritório |
| Quinta | Aplicativos, IA e Automação | Ferramentas digitais, IA, produtividade, automações |

O programa das 12 semanas de cada curso está em `src/data/courses.ts` e aparece na página do curso. Os textos de por que aprender, onde usar, ementa detalhada e projeto final estão em `src/data/course-pages.ts`.

## Ordem de prioridade

1. Auditoria do sistema construído.
2. Correção de falhas e segurança.
3. Revisão do site institucional e do portal do aluno.
4. Ementas e cronogramas dos cursos.
5. Produção das aulas.
6. Validação da campanha Apadrinhe um Computador.
7. Contato com empresas.
8. Preparação do laboratório e início das turmas.

## Acompanhamento das 12 frentes

A versão para marcar está no painel, em `/admin/acompanhamento`.

### 01. Site institucional
- [ ] Revisar páginas e navegação
- [ ] Revisar textos e identidade visual
- [ ] Validar responsividade
- [ ] Revisar SEO e publicação

### 02. Portal do aluno
- [ ] Validar cadastro e login
- [ ] Validar cursos e aulas
- [ ] Validar atividades e avaliações
- [ ] Validar certificados e progresso

### 03. Cursos
- [ ] Fechar ementas
- [ ] Definir carga horária
- [ ] Organizar cronogramas
- [ ] Definir vagas e turmas (limite de 12 definido; dias e início definidos)

### 04. Produção de aulas (ChatGPT)
- [ ] Criar modelo de aula
- [ ] Produzir apostilas
- [ ] Criar exercícios e quizzes
- [ ] Revisar e publicar conteúdos

### 05. Apadrinhamento
- [ ] Validar orçamento
- [ ] Definir recebimento dos recursos
- [ ] Finalizar apresentação
- [ ] Publicar acompanhamento da campanha

### 06. Empresas e parceiros
- [ ] Mapear empresas
- [ ] Finalizar carta de apresentação
- [ ] Organizar contatos
- [ ] Acompanhar respostas

### 07. Administração
- [ ] Revisar módulos administrativos
- [ ] Validar permissões
- [ ] Testar relatórios
- [ ] Documentar processos

### 08. Infraestrutura
- [ ] Conferir inventário (15 SSDs: 13 em uso, 2 de reserva; os gabinetes serão reaproveitados)
- [ ] Validar cotações
- [ ] Preparar laboratório
- [ ] Instalar e testar equipamentos

### 09. Comunicação
- [ ] Definir calendário editorial
- [ ] Preparar artes
- [ ] Organizar redes sociais
- [ ] Divulgar resultados

### 10. Financeiro e transparência
- [ ] Definir controles financeiros
- [ ] Organizar comprovantes
- [ ] Criar relatórios
- [ ] Publicar prestações de contas

### 11. Impacto social
- [ ] Definir indicadores
- [ ] Atualizar dados de atendimento
- [ ] Registrar resultados
- [ ] Preparar relatório institucional

### 12. Tecnologia e segurança
- [ ] Revisar banco de dados
- [ ] Testar backups
- [ ] Auditar permissões
- [ ] Realizar testes de segurança
