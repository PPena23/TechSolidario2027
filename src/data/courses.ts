/**
 * Os quatro cursos de 2027, conforme o planejamento do projeto: um por noite,
 * de segunda a quinta, das 19h15 às 21h. A ordem dos dias é A CONFIRMAR.
 *
 * `topics` vem do planejamento e aparece no portal público.
 * `lessons` é PROVISÓRIA: só alimenta a demonstração do portal do aluno e do
 * painel, até o programa definitivo (produzido à parte) ficar pronto.
 */
export type Tone = 'brand' | 'teal' | 'orange' | 'green'
export type Course = {
  slug: string
  title: string
  short: string
  day: string
  dayShort: string
  time: string
  level: string
  audience: string
  summary: string
  topics: string[]
  bring: string
  photo: string
  alt: string
  tone: Tone
  area: 'Primeiros passos' | 'Programação e sites' | 'Produtividade'
  lessons: string[]
}

/** Horário único de todas as turmas. */
export const CLASS_TIME = '19h15 às 21h'
export const CLASS_START = '19h15'

/** Vagas presenciais por turma. Ao completar, a turma está formada e o resto vai para a espera. */
export const CLASS_LIMIT = 12

export const courses: Course[] = [
  {
    slug: 'programacao-do-zero',
    title: 'Programação do Zero',
    short: 'Programação do Zero',
    day: 'Segunda-feira',
    dayShort: 'Seg',
    time: CLASS_TIME,
    level: 'Para quem nunca programou',
    audience: 'Quem já usa o computador e quer aprender a programar',
    summary: 'Lógica de programação, fundamentos e algoritmos, até escrever os seus primeiros projetos.',
    topics: ['Lógica de programação', 'Fundamentos da programação', 'Algoritmos passo a passo', 'Seus primeiros projetos'],
    bring: 'Só a vontade de aprender. O computador é da sala.',
    photo: '/img/referencia/laboratorio.webp',
    alt: 'Estudantes lado a lado em uma bancada com computadores de mesa',
    tone: 'brand',
    area: 'Programação e sites',
    lessons: [
      'O que é programar', 'Pensando em passos', 'Guardando informações', 'Contas e comparações', 'Tomando decisões',
      'Repetindo tarefas', 'Listas', 'Dividindo o problema', 'Encontrando erros', 'Meu primeiro projeto',
    ],
  },
  {
    slug: 'criacao-de-sites',
    title: 'Criação de Sites',
    short: 'Criação de Sites',
    day: 'Terça-feira',
    dayShort: 'Ter',
    time: CLASS_TIME,
    level: 'Para quem já usa o computador',
    audience: 'Quem quer construir as próprias páginas',
    summary: 'HTML, CSS e JavaScript para construir páginas e colocar o seu site no ar.',
    topics: ['HTML: a estrutura da página', 'CSS: cores, letras e organização', 'JavaScript: páginas que respondem', 'Construção e publicação do site'],
    bring: 'Uma ideia de site. Pode ser bem simples.',
    photo: '/img/referencia/maos.webp',
    alt: 'Mãos digitando no teclado de um notebook',
    tone: 'teal',
    area: 'Programação e sites',
    lessons: [
      'Como um site funciona', 'Primeira página em HTML', 'Textos, links e imagens', 'Cores e letras com CSS', 'Organizando a página',
      'O site no celular', 'Primeiros passos em JavaScript', 'Botões e formulários', 'Publicando o site', 'Apresentação dos projetos',
    ],
  },
  {
    slug: 'informatica-do-zero',
    title: 'Informática do Zero',
    short: 'Informática do Zero',
    day: 'Quarta-feira',
    dayShort: 'Qua',
    time: CLASS_TIME,
    level: 'Para quem nunca usou computador',
    audience: 'Iniciantes de qualquer idade',
    summary: 'Computador, Windows, digitação, internet, arquivos e ferramentas de escritório, com calma e desde o começo.',
    topics: ['Computador e Windows', 'Digitação', 'Internet', 'Arquivos e pastas', 'Ferramentas de escritório'],
    bring: 'Só a vontade de aprender. O computador é da sala.',
    photo: '/img/referencia/informatica.webp',
    alt: 'Mulher de cabelos grisalhos digitando em um notebook sobre a mesa',
    tone: 'green',
    area: 'Primeiros passos',
    lessons: [
      'Conhecendo o computador', 'Windows, arquivos e pastas', 'Digitando e escrevendo', 'Internet, e-mail e segurança',
      'Textos com boa apresentação', 'Planilhas do zero', 'Apresentações simples', 'Imprimir e salvar em PDF',
      'Pesquisar na internet', 'Serviços públicos pela internet', 'Golpes: como reconhecer', 'Meu projeto final',
    ],
  },
  {
    slug: 'aplicativos-ia-e-automacao',
    title: 'Aplicativos, IA e Automação',
    short: 'Aplicativos, IA e Automação',
    day: 'Quinta-feira',
    dayShort: 'Qui',
    time: CLASS_TIME,
    level: 'Para quem já usa o computador',
    audience: 'Quem quer ganhar tempo no trabalho e nos estudos',
    summary: 'Ferramentas digitais, inteligência artificial e automações para produzir mais no dia a dia.',
    topics: ['Ferramentas digitais', 'Inteligência artificial', 'Produtividade', 'Automações'],
    bring: 'Uma tarefa repetitiva que você gostaria de facilitar.',
    photo: '/img/referencia/aplicativos.webp',
    alt: 'Grupo de pessoas com notebooks em volta de uma mesa acompanha uma explicação',
    tone: 'orange',
    area: 'Produtividade',
    lessons: [
      'Ferramentas digitais do dia a dia', 'O que é inteligência artificial', 'Conversando com um assistente', 'Textos e imagens com ajuda da IA',
      'Organizando tarefas e documentos', 'Primeira automação', 'Um aplicativo simples', 'Apresentação dos projetos',
    ],
  },
]

export const courseBySlug = (slug?: string) => courses.find((c) => c.slug === slug)

/** Inscritos por turma: FICTÍCIOS. Alimentam a página inicial e o painel. */
export const signups: Record<string, { taken: number; waiting: number }> = {
  'programacao-do-zero': { taken: 9, waiting: 0 },
  'criacao-de-sites': { taken: 7, waiting: 0 },
  'informatica-do-zero': { taken: CLASS_LIMIT, waiting: 6 },
  'aplicativos-ia-e-automacao': { taken: 11, waiting: 0 },
}
