/**
 * Os quatro cursos de segunda a quinta vêm da grade real do projeto.
 * Dias e horários são a referência da grade atual, A CONFIRMAR para o novo ciclo.
 * A lista de aulas é proposta de protótipo.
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
  learn: string[]
  bring: string
  photo: string
  alt: string
  tone: Tone
  area: 'Primeiros passos' | 'Trabalho e renda' | 'Criação'
  lessons: string[]
}

export const courses: Course[] = [
  {
    slug: 'informatica-com-ia',
    title: 'Informática Completa com Inteligência Artificial',
    short: 'Informática com IA',
    day: 'Segunda-feira',
    dayShort: 'Seg',
    time: '19h30 às 21h',
    level: 'Para quem nunca usou computador',
    audience: 'Iniciantes de qualquer idade',
    summary: 'Do primeiro clique até textos, planilhas e o uso da inteligência artificial nas tarefas do dia a dia.',
    learn: [
      'Ligar, usar e cuidar do computador com tranquilidade',
      'Guardar e encontrar seus arquivos',
      'Usar a internet e o e-mail com segurança',
      'Escrever textos e montar planilhas simples',
      'Pedir ajuda a assistentes como ChatGPT e Claude',
    ],
    bring: 'Só a vontade de aprender. O computador é da sala.',
    photo: '/img/referencia/informatica.webp',
    alt: 'Mulher de cabelos grisalhos digitando em um notebook sobre a mesa',
    tone: 'brand',
    area: 'Primeiros passos',
    lessons: [
      'Conhecendo o computador', 'Windows, arquivos e pastas', 'Digitando e escrevendo', 'Internet, e-mail e segurança',
      'Textos com boa apresentação', 'Planilhas do zero', 'Apresentações simples', 'O que é inteligência artificial',
      'Conversando com um assistente', 'IA nas tarefas do dia a dia', 'Golpes: como reconhecer', 'Meu projeto final',
    ],
  },
  {
    slug: 'marketing-digital',
    title: 'Marketing Digital com Suas Redes Sociais',
    short: 'Marketing Digital',
    day: 'Terça-feira',
    dayShort: 'Ter',
    time: '19h30 às 21h',
    level: 'Para quem já usa o celular',
    audience: 'Pequenos negócios e quem quer criar conteúdo',
    summary: 'Como as redes funcionam e como divulgar seu trabalho com ideias, textos e imagens feitos por você.',
    learn: [
      'Entender como uma publicação chega às pessoas',
      'Arrumar o perfil do seu negócio',
      'Criar textos e imagens com ajuda da IA',
      'Planejar a semana de publicações',
    ],
    bring: 'Seu celular, se tiver.',
    photo: '/img/referencia/redes-sociais.webp',
    alt: 'Mãos de uma mulher usando o celular ao ar livre',
    tone: 'orange',
    area: 'Trabalho e renda',
    lessons: [
      'Como as redes funcionam', 'Um perfil que explica o que você faz', 'Fotos boas com o celular', 'Textos que puxam conversa',
      'Ideias com ajuda da IA', 'Calendário da semana', 'Atendimento pelo WhatsApp', 'Minha primeira campanha',
    ],
  },
  {
    slug: 'aplicativos-low-code',
    title: 'Sistemas e Aplicativos com Low Code',
    short: 'Aplicativos com Low Code',
    day: 'Quarta-feira',
    dayShort: 'Qua',
    time: '19h30 às 21h',
    level: 'Para quem já usa bem o computador',
    audience: 'Adultos que querem criar aplicativos simples',
    summary: 'Construa sites e aplicativos com ferramentas visuais e de inteligência artificial, sem programação tradicional.',
    learn: [
      'Transformar uma ideia em telas',
      'Montar um aplicativo com ferramentas visuais',
      'Testar com pessoas e corrigir',
      'Colocar o projeto no ar',
    ],
    bring: 'Uma ideia de aplicativo. Pode ser bem simples.',
    photo: '/img/referencia/aplicativos.webp',
    alt: 'Grupo de pessoas com notebooks em volta de uma mesa acompanha uma explicação',
    tone: 'teal',
    area: 'Criação',
    lessons: [
      'O que é low code', 'Da ideia ao desenho', 'Primeira tela', 'Botões, formulários e listas', 'Guardando informações',
      'Conversando com a IA para criar', 'Testar e corrigir', 'Publicar', 'Cuidados com dados', 'Apresentação dos projetos',
    ],
  },
  {
    slug: 'universo-youtube',
    title: 'Universo YouTube',
    short: 'Universo YouTube',
    day: 'Quinta-feira',
    dayShort: 'Qui',
    time: '19h30 às 21h',
    level: 'Para quem já usa o celular',
    audience: 'Quem quer começar um canal',
    summary: 'Como a plataforma funciona, como gravar e editar com ferramentas gratuitas e como dar os primeiros passos.',
    learn: [
      'Escolher um tema e planejar os vídeos',
      'Gravar com o que você já tem',
      'Editar com programas gratuitos',
      'Entender as regras de monetização',
    ],
    bring: 'Seu celular, se tiver.',
    photo: '/img/referencia/video.webp',
    alt: 'Caderno de roteiro, claquete e câmera sobre uma mesa de madeira',
    tone: 'green',
    area: 'Criação',
    lessons: [
      'Como o YouTube funciona', 'Sobre o que falar', 'Roteiro de um vídeo', 'Gravando com o celular',
      'Som e luz', 'Edição gratuita', 'Título e capa', 'Publicar e acompanhar',
    ],
  },
]

export const courseBySlug = (slug?: string) => courses.find((c) => c.slug === slug)
