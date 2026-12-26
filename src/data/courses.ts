/**
 * Os quatro cursos de 2027, conforme o planejamento pedagógico do projeto: um por
 * noite, de segunda a quinta, das 19h15 às 21h, durante 12 semanas.
 * O conteúdo de cada aula é produzido à parte; aqui ficam o tema e a entrega.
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
  /** Foto do cartão (por exemplo, gerada no Google Flow). Sem ela, o cartão mostra o desenho do curso. */
  cardImage?: { src: string; alt: string; ilustrativa: boolean }
  tone: Tone
  area: 'Primeiros passos' | 'Programação e sites' | 'Produtividade'
  goal: string
  tools: string
  project: { title: string; items: string[] }
  /** Doze semanas: tema da aula e o que a pessoa entrega. */
  weeks: [lesson: string, delivery: string][]
  lessons: string[]
}

/** Horário único de todas as turmas. */
export const CLASS_TIME = '19h15 às 21h'
export const CLASS_START = '19h15'

/** Vagas presenciais por turma. Ao completar, a turma está formada e o resto vai para a espera. */
export const CLASS_LIMIT = 12
/** Mínimo de inscritos para a turma acontecer. */
export const CLASS_MIN = 7

/** Idade mínima para se inscrever. Também é preciso saber ler e escrever. */
export const MIN_AGE = 10
/** No Brasil, o Google só permite gerenciar a própria conta a partir desta idade. */
export const GOOGLE_MIN_AGE = 13

/** Primeira semana de aulas: cada curso começa no seu dia. */
export const START = '11 de janeiro de 2027'
const STARTS_ON = new Date(2027, 0, 11)
/** Dias corridos até a primeira aula. Zero ou menos: as aulas já começaram. */
export const daysToStart = (now = new Date()) => Math.round((STARTS_ON.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 864e5)
export const firstClass: Record<string, string> = { Seg: '11 de janeiro de 2027', Ter: '12 de janeiro de 2027', Qua: '13 de janeiro de 2027', Qui: '14 de janeiro de 2027' }

/** 12 encontros de 1h45. A parte online segue a proposta de 30 minutos por semana. */
export const WORKLOAD = { weeks: 12, inPerson: 21, online: 6 }

/** Proposta pedagógica para receber o certificado. */
/**
 * Regras do certificado e da nota, iguais às do servidor (`interno.situacao_certificacao` e `interno.media_ponderada`).
 * Nas aulas de 2027 só o projeto final vale nota; os exercícios e os treinos online são prática.
 * O servidor deixa de fora a categoria sem nota e redistribui o peso: projeto 30 e participação 20 viram 60% e 40%.
 * Se uma aula passar a ter outra atividade que vale nota, atualize este texto.
 */
export const certificateRules = ['Estar em pelo menos 75% das aulas', 'Entregar e apresentar o projeto final', 'Ter nota final de pelo menos 7, numa escala de 0 a 10']
export const grading: [string, number][] = [['Projeto final', 60], ['Presença nas aulas', 40]]

const base: Omit<Course, 'lessons'>[] = [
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
    photo: '/img/sala/sala-2025.webp',
    cardImage: { src: '/img/cursos/programacao-do-zero.webp', alt: 'Rapaz programa num computador da sala, com um caderno de fluxograma ao lado do teclado.', ilustrativa: true },
    alt: 'Sala de informática da Casa da Cultura, com fileiras de computadores e estantes da biblioteca ao fundo',
    tone: 'brand',
    area: 'Programação e sites',
    goal: 'Desenvolver o raciocínio lógico, entender algoritmos e construir pequenos programas.',
    tools: 'Python, com Thonny ou VS Code',
    project: { title: 'Sistema de cadastro e organização', items: ['Cadastrar informações', 'Listar e pesquisar registros', 'Apresentar os resultados'] },
    weeks: [
      ['O que é programação', 'Primeiro algoritmo'],
      ['Lógica e algoritmos', 'Sequência de instruções'],
      ['Conhecendo Python', 'Primeiro programa'],
      ['Variáveis e tipos de dados', 'Cadastro simples'],
      ['Operadores e cálculos', 'Calculadora'],
      ['Entrada e saída de dados', 'Programa interativo'],
      ['Condições: se e senão', 'Verificador de situações'],
      ['Repetições', 'Tabuada automática'],
      ['Listas e organização de dados', 'Lista de tarefas'],
      ['Funções', 'Programa organizado'],
      ['Desenvolvimento do projeto', 'Sistema em construção'],
      ['Testes e apresentação', 'Projeto final'],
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
    photo: '/img/sala/bancada-2025.webp',
    cardImage: { src: '/img/cursos/criacao-de-sites.webp', alt: 'Duas pessoas olham juntas o esboço de uma página no monitor; o celular na mesa mostra a mesma página.', ilustrativa: true },
    alt: 'Bancada da sala do projeto com monitores, teclados e mouses enfileirados',
    tone: 'teal',
    area: 'Programação e sites',
    goal: 'Construir páginas da internet que funcionam no computador e no celular.',
    tools: 'VS Code, HTML, CSS, JavaScript e GitHub Pages',
    project: { title: 'Meu primeiro site profissional', items: ['Página inicial e apresentação de produtos ou serviços', 'Seção de contato', 'Adaptação para o celular', 'Publicação na internet'] },
    weeks: [
      ['Como funcionam a internet e um site', 'Planejamento da página'],
      ['HTML: estrutura básica', 'Primeira página'],
      ['Textos, imagens e links', 'Página de apresentação'],
      ['CSS: cores, fontes e estilos', 'Página personalizada'],
      ['Layout e espaçamento', 'Página profissional'],
      ['Organização dos elementos', 'Layout completo'],
      ['O site no celular', 'Site adaptado'],
      ['JavaScript: primeiros comandos', 'Botões interativos'],
      ['Formulários', 'Formulário funcional'],
      ['Navegação e estrutura', 'Site com várias seções'],
      ['Desenvolvimento do projeto', 'Site em construção'],
      ['Publicação e apresentação', 'Site publicado'],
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
    audience: 'Iniciantes, mesmo quem nunca usou um computador',
    summary: 'Computador, Windows, digitação, internet, arquivos e ferramentas de escritório, com calma e desde o começo.',
    topics: ['Computador e Windows', 'Digitação', 'Internet', 'Arquivos e pastas', 'Ferramentas de escritório'],
    bring: 'Só a vontade de aprender. O computador é da sala.',
    photo: '/img/sala/sala-2024.webp',
    cardImage: { src: '/img/cursos/informatica-do-zero.webp', alt: 'Senhora sorridente aprende a usar o mouse, com um voluntário apontando para a tela.', ilustrativa: true },
    alt: 'Mesas com computadores de mesa na sala de informática, com a biblioteca ao fundo',
    tone: 'green',
    area: 'Primeiros passos',
    goal: 'Usar o computador, as ferramentas de escritório e a internet com autonomia e segurança.',
    tools: 'Windows, navegador, e-mail, textos, planilhas e apresentações',
    project: { title: 'Meu primeiro kit digital', items: ['Currículo formatado', 'Pastas organizadas', 'Planilha de despesas', 'Apresentação pessoal'] },
    weeks: [
      ['Conhecendo o computador', 'Identificação dos componentes'],
      ['Mouse, teclado e digitação', 'Desafio de digitação'],
      ['Windows: janelas e configurações', 'Ambiente organizado'],
      ['Arquivos e pastas', 'Documentos organizados'],
      ['Internet e pesquisa', 'Pesquisa orientada'],
      ['E-mail e comunicação digital', 'E-mail com anexo'],
      ['Textos e formatação', 'Currículo profissional'],
      ['Documentos organizados', 'Documento formatado'],
      ['Planilhas e cálculos básicos', 'Planilha de despesas'],
      ['Apresentações', 'Apresentação pessoal'],
      ['Segurança digital e cidadania', 'Lista de segurança'],
      ['Projeto final', 'Kit digital pessoal'],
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
    photo: '/img/sala/montagem.webp',
    cardImage: { src: '/img/cursos/aplicativos-ia-e-automacao.webp', alt: 'Mulher monta um fluxo de automação no notebook e confere o resultado no celular.', ilustrativa: true },
    alt: 'Computadores sendo montados nas mesas da sala, com a biblioteca atrás do vidro',
    tone: 'orange',
    area: 'Produtividade',
    goal: 'Criar soluções digitais com ferramentas visuais, sem depender de programação complexa.',
    tools: 'Google Forms, Planilhas Google, AppSheet e assistentes de IA, a confirmar',
    project: { title: 'Aplicativo de organização comunitária', items: ['Uma finalidade clara: eventos, tarefas, contatos ou pequeno negócio', 'Telas que funcionam', 'Dados organizados e fictícios'] },
    weeks: [
      ['O que são aplicativos e sistemas', 'Ideia de aplicativo'],
      ['Introdução ao low code e no code', 'Protótipo de telas'],
      ['Formulários e coleta de dados', 'Formulário digital'],
      ['Planilhas como banco de dados', 'Base organizada'],
      ['Criando um aplicativo visual', 'Primeiro aplicativo'],
      ['Telas, campos e funções', 'Aplicativo interativo'],
      ['Inteligência artificial descomplicada', 'Pesquisa e criação assistida'],
      ['IA aplicada a tarefas', 'Fluxo de trabalho com IA'],
      ['Automação de processos', 'Processo automatizado'],
      ['Integração e testes', 'Aplicativo aprimorado'],
      ['Desenvolvimento do projeto', 'Solução em construção'],
      ['Apresentação e avaliação', 'Aplicativo demonstrável'],
    ],
  },
]

export const courses: Course[] = base.map((c) => ({ ...c, lessons: c.weeks.map(([l]) => l) }))

export const courseBySlug = (slug?: string) => courses.find((c) => c.slug === slug)

/** Inscritos por turma: FICTÍCIOS. Alimentam a página inicial e o painel. */
export const signups: Record<string, { taken: number; waiting: number }> = {
  'programacao-do-zero': { taken: 9, waiting: 0 },
  'criacao-de-sites': { taken: 5, waiting: 0 },
  'informatica-do-zero': { taken: CLASS_LIMIT, waiting: 6 },
  'aplicativos-ia-e-automacao': { taken: 11, waiting: 0 },
}
