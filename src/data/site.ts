/**
 * CONTEÚDO REAL do Tech Solidário, retirado do site atual (techsolidario.com.br)
 * e dos documentos do projeto. Nada neste arquivo é fictício; metas e
 * planejamentos estão sempre identificados como tal.
 */
/** Versão do texto de /privacidade que a pessoa aceita. Mude junto com a data da página. */
export const POLICY_VERSION = '2026-12-16'

export const contact = {
  email: 'contato@techsolidario.com.br',
  whatsapp: '(16) 99197-5558',
  whatsappUrl: 'https://wa.me/5516991975558',
  instagram: '@tech.solidario',
  instagramUrl: 'https://www.instagram.com/tech.solidario/',
  youtube: '@TechSolidario',
  youtubeUrl: 'https://www.youtube.com/@TechSolidario',
  place: 'Casa da Cultura de Serra Azul',
  city: 'Serra Azul, São Paulo',
  mapUrl: 'https://www.google.com/maps/search/?api=1&query=Casa+da+Cultura+Serra+Azul+SP',
}

export const indicators = {
  reached: { value: 130, label: 'estudantes alcançados' },
  computers: { value: 13, label: 'computadores' },
  courses: { value: 4, label: 'cursos' },
}

export type Milestone = { when: string; title: string; text: string; photo: string; alt: string }

export const history: Milestone[] = [
  {
    when: 'Maio de 2024',
    title: 'Uma sala esquecida',
    text: 'A Casa da Cultura tinha biblioteca, internet e ar-condicionado. A sala de informática tinha paredes mofadas, goteiras e quatro computadores sucateados. Na época das chuvas, chegou a alagar.',
    photo: '/img/sala/parede-antes.webp',
    alt: 'Parede descascada pela umidade ao lado de uma estante de livros, na Casa da Cultura, em maio de 2024',
  },
  {
    when: 'Julho de 2024',
    title: 'Máquinas de volta à vida',
    text: 'Com autorização da Prefeitura e das escolas municipais, equipamentos parados foram recolhidos. Voluntários e servidores recuperaram 12 computadores e refizeram a parte elétrica e a iluminação.',
    photo: '/img/sala/manutencao.webp',
    alt: 'Bancada com gabinete aberto e monitores ligados durante a recuperação dos computadores, em julho de 2024',
  },
  {
    when: '2025',
    title: 'A sala pronta para ensinar',
    text: 'Com parceiros e doações, o espaço ganhou rede sem fio, projetor, telão, teclados, mouses, câmeras de segurança e cadeiras. As aulas começaram.',
    photo: '/img/sala/sala-2025.webp',
    alt: 'Sala de informática da Casa da Cultura com fileiras de computadores montados e estantes de livros ao fundo, em maio de 2025',
  },
]

export const thanks = [
  { who: 'Prefeitura Municipal de Serra Azul', why: 'Autorizou o uso do espaço e reformou a Casa da Cultura.' },
  { who: 'Prefeita Débora Ribeiro', why: 'Apoio que manteve o projeto de pé e em crescimento.' },
  { who: 'Janaína Silva, Diretora de Cultura', why: 'Cuidado com o projeto e com a Casa da Cultura.' },
  { who: 'Servidores e voluntários', why: 'Mesas, iluminação, parte elétrica e apoio no dia a dia.' },
]

/** Apoiadores publicados hoje no site oficial do projeto. */
export const partners = [
  { name: 'Zé Bolacha', field: 'Materiais para construção', city: 'Serra Azul', img: 1 },
  { name: 'X-Treme Gym', field: 'Academia', city: 'Serra Azul', img: 2 },
  { name: 'Skina Veículos', field: 'Veículos', city: 'Luís Antônio', img: 3 },
  { name: 'Servicom', field: 'Empresa apoiadora', city: 'Ribeirão Preto', img: 4 },
  { name: 'DJ Serginho', field: 'Publicidade e eventos', city: 'Serra Azul', img: 5 },
  { name: 'Connecty', field: 'Internet', city: 'Serra Azul', img: 6 },
  { name: 'NIX', field: 'Tecnologia da informação', city: 'Ribeirão Preto', img: 7 },
  { name: 'Mercado do Nego', field: 'Mercado', city: 'Serra Azul', img: 8 },
  { name: 'Judson Engenharia', field: 'Engenharia', city: 'Serra Azul', img: 9 },
  { name: 'FM Sistemas', field: 'Sistemas', city: 'Serra Azul', img: 10 },
  { name: 'Chiku’s', field: 'Bar e restaurante', city: 'Serrana', img: 11 },
  { name: 'AgroRoque', field: 'Rações e acessórios', city: 'Serra Azul', img: 12 },
  { name: 'Agrosystem', field: 'Tecnologia para o agronegócio', city: 'Ribeirão Preto', img: 13 },
  { name: 'Papelaria e Contábil Brasil', field: 'Papelaria e contabilidade', city: 'Serra Azul', img: 14 },
]

export type NewsItem = { slug: string; date: string; topic: string; title: string; summary: string; body: string[]; photo: string; alt: string }

/** Textos de modelo, escritos a partir de fatos da história do projeto. */
export const news: NewsItem[] = [
  {
    slug: 'a-sala-pronta-para-ensinar',
    date: '2025',
    topic: 'Laboratório',
    title: 'A sala de informática está pronta para ensinar',
    summary: 'Rede sem fio, projetor, telão e cadeiras completam o espaço dentro da Casa da Cultura.',
    body: [
      'A sala de informática da Casa da Cultura de Serra Azul voltou a receber alunos. Depois da recuperação dos computadores, o espaço ganhou rede sem fio, projetor, telão, teclados, mouses, câmeras de segurança e cadeiras.',
      'Os equipamentos vieram de parceiros e de doações. A sala fica ao lado da biblioteca, separada por um vidro: quem estuda vê os livros, quem lê vê os computadores.',
      'As aulas são gratuitas e abertas a todas as idades.',
    ],
    photo: '/img/sala/sala-2025.webp',
    alt: 'Fileiras de computadores na sala de informática, com estantes de livros ao fundo',
  },
  {
    slug: 'doze-computadores-recuperados',
    date: 'Julho de 2024',
    topic: 'Voluntariado',
    title: 'Doze computadores voltam a funcionar',
    summary: 'Máquinas paradas nas escolas municipais foram abertas e consertadas por voluntários.',
    body: [
      'Computadores que estavam parados nas escolas municipais foram recolhidos com autorização da Secretaria de Educação e levados para a Casa da Cultura.',
      'Ali mesmo, na sala que receberia as aulas, voluntários e servidores abriram e testaram os gabinetes. Doze máquinas voltaram a funcionar.',
      'No mesmo período, a parte elétrica e a iluminação da sala foram refeitas.',
    ],
    photo: '/img/sala/manutencao.webp',
    alt: 'Gabinete aberto sobre a bancada, com monitores ligados ao fundo',
  },
  {
    slug: 'equipamentos-recolhidos',
    date: 'Maio de 2024',
    topic: 'Laboratório',
    title: 'Equipamentos parados ganham um novo destino',
    summary: 'Gabinetes, cabos e periféricos começam a ser reunidos na biblioteca da Casa da Cultura.',
    body: [
      'Gabinetes, caixas de cabos e periféricos começaram a ser reunidos em frente às estantes da biblioteca da Casa da Cultura.',
      'Foi o primeiro passo para montar a sala de informática que hoje recebe as aulas.',
    ],
    photo: '/img/sala/equipamentos-recolhidos.webp',
    alt: 'Gabinetes e caixas com cabos no chão, em frente a uma estante de livros',
  },
]

/** Créditos obrigatórios das fotos de referência (licenças abertas). */
export const photoCredits = [
  { title: 'Perth Women on Wikipedia course October 2023 (1)', author: 'Gillaween', licence: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/w/index.php?curid=139394720' },
  { title: 'Perth Women on Wikipedia course October 2023 (2)', author: 'Gillaween', licence: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/w/index.php?curid=139394721' },
  { title: 'Senior woman working on laptop at home', author: 'Shixart1985', licence: 'CC BY 2.0', url: 'https://commons.wikimedia.org/w/index.php?curid=186214240' },
  { title: 'Work in the computer lab', author: 'MCPearson', licence: 'CC BY-SA 3.0', url: 'https://commons.wikimedia.org/w/index.php?curid=25969927' },
  { title: 'Group of diverse people having a business meeting', author: 'Rawpixel Ltd', licence: 'CC BY 2.0', url: 'https://www.flickr.com/photos/147875007@N03/31917962768' },
  { title: 'Film production scenario setting advertising', author: 'rawpixel', licence: 'CC0', url: 'https://www.rawpixel.com/image/11189358/film-production-scenario-setting-advertising' },
  { title: 'Untitled (mãos digitando)', author: 'rawpixel', licence: 'CC0', url: 'https://www.rawpixel.com/image/5944938/free-public-domain-cc0-photo' },
]

/** Página oficial do Google para recuperar a senha ou a conta. */
export const GOOGLE_RECOVERY_URL = 'https://accounts.google.com/signin/recovery'
