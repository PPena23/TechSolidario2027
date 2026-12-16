/**
 * Texto das páginas de curso: por que aprender, onde usar, ementa e projeto final.
 * Sem promessa de emprego ou renda e sem depoimento inventado.
 */
export type CoursePage = {
  pitch: string
  why: { title: string; text: string; reasons: [title: string, text: string][] }
  demo: { title: string; lead: string }
  uses: [place: string, example: string][]
  /** Quatro módulos de três semanas. */
  modules: [string, string, string, string]
  /** O que se vê em cada uma das 12 aulas, na mesma ordem de `weeks`. */
  details: string[]
  project: { lead: string; keep: string }
  faq: [question: string, answer: string][]
  next: { slug: string; text: string }
}

export const coursePages: Record<string, CoursePage> = {
  'programacao-do-zero': {
    pitch: 'Aprenda a dar instruções ao computador e termine o curso com um programa feito por você.',
    why: {
      title: 'Por que aprender a programar',
      text: 'O aplicativo do banco, o caixa do mercado e o jogo no celular seguem instruções que alguém escreveu. Programar é aprender a escrever as suas.',
      reasons: [
        ['Você aprende a resolver problemas', 'Todo programa começa dividindo um problema grande em passos pequenos. Esse jeito de pensar serve para muito mais que o computador.'],
        ['Você deixa de só usar e passa a criar', 'Em vez de procurar um aplicativo que faça o que você precisa, você começa a construir o seu.'],
        ['Você descobre se gosta da área', 'É uma forma gratuita de experimentar antes de decidir por um curso técnico ou uma faculdade.'],
      ],
    },
    demo: { title: 'Mude os valores e veja o programa responder', lead: 'Este código divide a conta de uma festa. Na quinta semana, você já escreve cálculos como este.' },
    uses: [
      ['Em casa', 'Dividir as contas do mês entre a família e saber quanto cabe a cada pessoa.'],
      ['No trabalho', 'Calcular descontos, conferir valores e organizar uma lista de clientes sem refazer tudo à mão.'],
      ['Nos estudos', 'Entender melhor a matemática, montar uma tabuada automática e resolver exercícios passo a passo.'],
      ['Na comunidade', 'Cadastrar os livros de uma biblioteca ou os participantes de um evento e encontrar cada um em segundos.'],
    ],
    modules: ['Pensar como programador', 'Fazer o computador calcular e conversar', 'Decidir, repetir e guardar', 'Montar o seu sistema'],
    details: [
      'O que é um programa, onde ele está no dia a dia e como escrever um passo a passo sem falhas.',
      'Ordem das instruções, decisões e desafios resolvidos no papel antes de ir para a tela.',
      'Abrir o editor, escrever a primeira linha de código e entender as mensagens de erro.',
      'Guardar nomes, números e respostas para usar depois no programa.',
      'Somar, dividir, calcular porcentagem e comparar valores.',
      'Fazer perguntas a quem usa o programa e mostrar respostas claras.',
      'Fazer o programa escolher o que fazer em cada situação.',
      'Repetir uma tarefa muitas vezes sem copiar o código.',
      'Guardar vários itens juntos, incluir, remover e procurar.',
      'Separar o programa em partes que podem ser usadas de novo.',
      'Planejar o sistema de cadastro e juntar tudo o que foi visto.',
      'Encontrar e corrigir erros e mostrar o sistema para a turma.',
    ],
    project: { lead: 'Você escolhe o que quer organizar: livros, contatos, produtos ou receitas. Depois cria um programa que cadastra, lista e encontra cada item.', keep: 'O código é seu. Pode continuar melhorando depois do curso e mostrar quando quiser explicar o que sabe fazer.' },
    faq: [
      ['Preciso saber muita matemática?', 'Não. Somar, subtrair, multiplicar e dividir já bastam para começar. O mais importante é pensar em etapas.'],
      ['Preciso saber inglês?', 'Não. Alguns comandos são palavras em inglês, como “print”, e você aprende o que cada um faz durante as aulas.'],
      ['Nunca usei computador. Posso começar por aqui?', 'O melhor é começar pelo curso Informática do Zero. Aqui a turma já usa teclado, mouse e pastas.'],
    ],
    next: { slug: 'criacao-de-sites', text: 'Use a lógica que aprendeu para criar páginas que respondem a quem visita.' },
  },
  'criacao-de-sites': {
    pitch: 'Construa um site do zero, veja funcionando no celular e publique na internet com o seu nome.',
    why: {
      title: 'Por que aprender a criar sites',
      text: 'Um site é um endereço seu na internet. Ele mostra quem você é, o que você faz e como falar com você, a qualquer hora do dia.',
      reasons: [
        ['Você vê o resultado na hora', 'Muda uma cor, troca uma foto, e a página muda na sua frente. É um ótimo jeito de aprender código.'],
        ['Você controla o que publica', 'Nas redes sociais, o espaço segue as regras da plataforma. No seu site, você decide o que aparece e em que ordem.'],
        ['Você tem algo para mostrar', 'O endereço do site cabe em um currículo, em um cartão e em uma mensagem.'],
      ],
    },
    demo: { title: 'Monte uma página agora', lead: 'Escreva um nome, escolha uma cor e veja o site mudar. No curso, você aprende a fazer isso com código.' },
    uses: [
      ['No seu negócio', 'Mostrar os bolos, os serviços de costura ou o cardápio da semana, com um botão que abre o WhatsApp.'],
      ['No trabalho', 'Atualizar textos e fotos do site de uma empresa e conversar melhor com quem cuida da parte técnica.'],
      ['Nos estudos', 'Apresentar um trabalho da escola em forma de página, com imagens, links e fontes.'],
      ['Na comunidade', 'Divulgar a festa do bairro, o time de futebol ou uma campanha de doação.'],
    ],
    modules: ['Colocar a página em pé', 'Deixar bonito e organizado', 'Funcionar em qualquer tela', 'Publicar o seu site'],
    details: [
      'O que acontece quando você abre um site e como desenhar a página no papel.',
      'As partes de uma página e as primeiras marcações no editor de código.',
      'Títulos, parágrafos, fotos com descrição e botões que levam a outro lugar.',
      'Escolher cores que combinam e letras fáceis de ler.',
      'Dar respiro aos elementos e alinhar tudo na página.',
      'Colocar itens lado a lado, criar uma vitrine e montar o topo do site.',
      'Ajustar a página para telas pequenas e testar no seu próprio celular.',
      'Fazer a página reagir quando alguém clica em um botão.',
      'Criar campos de contato e avisar quando algo foi preenchido errado.',
      'Montar um menu e ligar as partes do site entre si.',
      'Escolher o tema, reunir textos e fotos e construir o projeto.',
      'Colocar o site no ar, testar o endereço e apresentar para a turma.',
    ],
    project: { lead: 'Você escolhe o tema: um negócio da família, um serviço, um grupo do bairro ou a sua própria apresentação. O site sai do papel e vai para a internet.', keep: 'Você sai com um endereço para enviar no WhatsApp, colocar no currículo e mostrar para a família.' },
    faq: [
      ['Preciso saber desenhar?', 'Não. Você aprende regras simples de cor, espaço e alinhamento que deixam a página organizada.'],
      ['Vou pagar para publicar o site?', 'Não para o projeto do curso. A publicação usa um serviço gratuito. Um endereço próprio, como seunome.com.br, é opcional e pago à parte.'],
      ['Preciso fazer o curso de programação antes?', 'Não. Basta já usar o computador: digitar, salvar arquivos e navegar na internet.'],
    ],
    next: { slug: 'programacao-do-zero', text: 'Aprofunde a lógica e crie programas que calculam, guardam e pesquisam.' },
  },
  'informatica-do-zero': {
    pitch: 'Perca o medo do computador e resolva por conta própria o que hoje você pede para alguém fazer.',
    why: {
      title: 'Por que aprender informática',
      text: 'Segunda via de conta, consulta marcada, currículo, documento do governo: muita coisa passou para a internet. Saber usar o computador é ter autonomia.',
      reasons: [
        ['Você para de depender dos outros', 'Enviar um documento ou imprimir um boleto deixa de ser um favor que você precisa pedir.'],
        ['Você se protege de golpes', 'Aprende a desconfiar de links e mensagens, a criar boas senhas e a cuidar dos seus dados.'],
        ['Você aprende no seu tempo', 'Começa por ligar a máquina e segurar o mouse. Ninguém precisa saber nada antes.'],
      ],
    },
    demo: { title: 'Veja uma planilha fazer a conta por você', lead: 'Troque os valores das despesas. O total muda sozinho. Na nona semana, você monta a sua.' },
    uses: [
      ['Em casa', 'Controlar as despesas do mês, guardar as fotos da família em pastas e imprimir a segunda via de uma conta.'],
      ['No trabalho', 'Fazer um currículo bem apresentado, enviar por e-mail e preencher uma ficha ou planilha.'],
      ['Nos estudos', 'Pesquisar em fontes confiáveis, escrever um trabalho e montar uma apresentação.'],
      ['Nos serviços públicos', 'Encontrar o site oficial, agendar um atendimento e enviar um documento digital com segurança.'],
    ],
    modules: ['Conhecer a máquina', 'Organizar, pesquisar e se comunicar', 'Escrever e calcular', 'Apresentar e se proteger'],
    details: [
      'Para que serve cada parte, como ligar e como desligar do jeito certo.',
      'Posição das mãos, cliques, acentos e jogos para ganhar confiança.',
      'Abrir, mover e fechar janelas e deixar a tela do seu jeito.',
      'Salvar, encontrar, mover e apagar sem perder nada importante.',
      'Fazer boas perguntas na busca e reconhecer um site confiável.',
      'Escrever, responder e enviar uma foto ou um documento pelo Gmail.',
      'Digitar, corrigir e deixar o texto bem apresentado.',
      'Títulos, listas, tabelas, impressão e arquivo em PDF.',
      'Preencher células e deixar o computador somar por você.',
      'Juntar texto e imagem em uma apresentação curta sobre você.',
      'Senhas fortes, golpes comuns e respeito na internet.',
      'Reunir tudo em um kit e mostrar para a turma o que aprendeu.',
    ],
    project: { lead: 'Você reúne em uma pasta quatro trabalhos feitos por você durante o curso, prontos para usar na vida real.', keep: 'O currículo serve para procurar trabalho, e a planilha pode ser usada já no mês seguinte.' },
    faq: [
      ['Já passei da idade de aprender?', 'Não. O curso começa do primeiro clique, com calma, e a equipe repete quantas vezes for preciso.'],
      ['E se eu apertar alguma coisa errada?', 'Faz parte. O computador da sala é para treinar, e quase tudo pode ser desfeito. Isso também se aprende na aula.'],
      ['Não tenho computador em casa. Posso fazer?', 'Pode. O computador da aula é da sala, e o reforço online também abre no celular.'],
    ],
    next: { slug: 'aplicativos-ia-e-automacao', text: 'Depois de ganhar confiança, use formulários, aplicativos e inteligência artificial no dia a dia.' },
  },
  'aplicativos-ia-e-automacao': {
    pitch: 'Crie um aplicativo com ferramentas visuais e deixe a tecnologia cuidar das tarefas repetidas.',
    why: {
      title: 'Por que aprender aplicativos, IA e automação',
      text: 'Copiar dados, mandar a mesma mensagem, procurar um papel: tarefas assim tomam horas. As ferramentas para facilitar isso já existem, e dá para aprender a usá-las.',
      reasons: [
        ['Você ganha tempo', 'O que hoje é copiado e colado todo dia pode acontecer sozinho, com você só conferindo.'],
        ['Você cria sem escrever muito código', 'Com ferramentas visuais, dá para montar telas, formulários e listas arrastando e escolhendo.'],
        ['Você usa a IA com senso crítico', 'Aprende a pedir bem, a conferir a resposta e a saber quais informações nunca deve compartilhar.'],
      ],
    },
    demo: { title: 'Preencha e veja a automação acontecer', lead: 'Um formulário simples vira linha na planilha e mensagem pronta, sem copiar nada. Na nona semana, você monta um processo assim.' },
    uses: [
      ['No seu negócio', 'Receber encomendas por formulário e ver a lista do dia pronta, sem anotar em vários papéis.'],
      ['No trabalho', 'Resumir um texto longo, escrever o rascunho de um e-mail e organizar os pedidos da equipe.'],
      ['Nos estudos', 'Pedir à IA que explique um assunto de outro jeito e conferir a resposta em fontes confiáveis.'],
      ['Na comunidade', 'Controlar a agenda de um espaço, a lista de voluntários ou as doações de uma campanha.'],
    ],
    modules: ['Da ideia ao formulário', 'O primeiro aplicativo', 'Inteligência artificial e automação', 'A sua solução'],
    details: [
      'Como um aplicativo funciona por dentro e qual problema você quer resolver.',
      'Ferramentas que criam sem programação complexa e o desenho das telas.',
      'Fazer boas perguntas, escolher o tipo de resposta e evitar dados desnecessários.',
      'Organizar linhas e colunas para que o aplicativo encontre tudo.',
      'Ligar a planilha a uma ferramenta visual e ver o aplicativo nascer.',
      'Melhorar botões, listas e filtros e deixar fácil de usar.',
      'O que a IA faz, onde ela erra e como escrever um bom pedido.',
      'Usar a IA para resumir, revisar, organizar e planejar, sempre conferindo.',
      'Fazer uma etapa disparar a outra: chegou a resposta, sai o aviso.',
      'Juntar formulário, planilha e aplicativo e testar com os colegas.',
      'Montar a solução escolhida com dados fictícios.',
      'Mostrar o aplicativo funcionando e ouvir a opinião da turma.',
    ],
    project: { lead: 'Você escolhe um problema de verdade: a agenda de eventos, as tarefas da casa, os contatos de um grupo ou os pedidos de um pequeno negócio. Depois cria um aplicativo para resolver.', keep: 'Você sai com um aplicativo que funciona no celular e com o método para criar o próximo.' },
    faq: [
      ['Preciso saber programar?', 'Não. O curso usa ferramentas visuais. Basta já usar o computador e a internet.'],
      ['A inteligência artificial faz tudo sozinha?', 'Não. Ela ajuda, mas erra. No curso, você aprende a conferir e a decidir o que usar.'],
      ['Vou pagar pelos programas?', 'Não. A proposta é usar ferramentas com versão gratuita. A lista final será confirmada antes do início das aulas.'],
    ],
    next: { slug: 'programacao-do-zero', text: 'Quer ir além das ferramentas visuais? Aprenda a escrever os seus próprios programas.' },
  },
}

for (const [slug, p] of Object.entries(coursePages)) console.assert(p.details.length === 12, `${slug}: a ementa precisa de 12 aulas`)
