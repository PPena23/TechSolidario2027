/** ACOMPANHAMENTO REAL do projeto. O andamento fica salvo no navegador de quem marca. */
export type Group = { id: string; title: string; tasks: string[] }

export const fronts: Group[] = [
  { id: 'site', title: 'Site institucional', tasks: ['Revisar páginas e navegação', 'Revisar textos e identidade visual', 'Validar responsividade', 'Revisar SEO e publicação'] },
  { id: 'aluno', title: 'Portal do aluno', tasks: ['Validar cadastro e login', 'Validar cursos e aulas', 'Validar atividades e avaliações', 'Validar certificados e progresso'] },
  { id: 'cursos', title: 'Cursos', tasks: ['Fechar ementas', 'Definir carga horária', 'Organizar cronogramas', 'Definir vagas e turmas'] },
  { id: 'aulas', title: 'Produção de aulas', tasks: ['Criar modelo de aula', 'Produzir apostilas', 'Criar exercícios e quizzes', 'Revisar e publicar conteúdos'] },
  { id: 'campanha', title: 'Apadrinhamento', tasks: ['Validar orçamento', 'Definir recebimento dos recursos', 'Finalizar apresentação', 'Publicar acompanhamento da campanha'] },
  { id: 'empresas', title: 'Empresas e parceiros', tasks: ['Mapear empresas', 'Finalizar carta de apresentação', 'Organizar contatos', 'Acompanhar respostas'] },
  { id: 'gestao', title: 'Administração', tasks: ['Revisar módulos administrativos', 'Validar permissões', 'Testar relatórios', 'Documentar processos'] },
  { id: 'laboratorio', title: 'Infraestrutura', tasks: ['Conferir inventário', 'Validar cotações', 'Preparar laboratório', 'Instalar e testar equipamentos'] },
  { id: 'comunicacao', title: 'Comunicação', tasks: ['Definir calendário editorial', 'Preparar artes', 'Organizar redes sociais', 'Divulgar resultados'] },
  { id: 'financeiro', title: 'Financeiro e transparência', tasks: ['Definir controles financeiros', 'Organizar comprovantes', 'Criar relatórios', 'Publicar prestações de contas'] },
  { id: 'impacto', title: 'Impacto social', tasks: ['Definir indicadores', 'Atualizar dados de atendimento', 'Registrar resultados', 'Preparar relatório institucional'] },
  { id: 'seguranca', title: 'Tecnologia e segurança', tasks: ['Revisar banco de dados', 'Testar backups', 'Auditar permissões', 'Realizar testes de segurança'] },
]

/** Calendário de implantação, com início das aulas em 11 de janeiro de 2027. */
export const launch: Group[] = [
  { id: 'noar', title: 'Até 10 de janeiro: sistema no ar', tasks: ['Criar o banco de dados no Supabase', 'Ligar a entrada com a conta do Google', 'Salvar inscrições e fotos com acesso restrito', 'Publicar a política de privacidade', 'Publicar o portal do aluno em ead.techsolidario.com.br', 'Publicar o site em techsolidario.com.br', 'Testar cópia de segurança e permissões'] },
  { id: 's1', title: '14 a 20 de dezembro: planejamento', tasks: ['Fechar as quatro matrizes curriculares', 'Definir as ferramentas de cada curso', 'Criar a identidade visual dos cursos', 'Criar o padrão de roteiro das aulas', 'Abrir inscrições e divulgar as turmas'] },
  { id: 's2', title: '21 a 27 de dezembro: conteúdo', tasks: ['Criar os 48 planos de encontro', 'Elaborar os exercícios', 'Criar os projetos finais', 'Produzir as primeiras apresentações', 'Escrever os primeiros 16 roteiros dos avatares'] },
  { id: 's3', title: '28 de dezembro a 3 de janeiro: vídeos e plataforma', tasks: ['Criar o avatar oficial e sua voz', 'Produzir os primeiros 16 vídeos', 'Criar as capas dos cursos', 'Organizar os módulos na plataforma', 'Cadastrar os exercícios', 'Configurar o acompanhamento de progresso'] },
  { id: 's4', title: '4 a 10 de janeiro: testes e preparação', tasks: ['Testar os vídeos e materiais', 'Revisar os exercícios', 'Preparar computadores e programas', 'Confirmar matrículas e horários', 'Preparar a aula inaugural'] },
]
