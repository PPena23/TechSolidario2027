# Como produzir as aulas no ChatGPT, passo a passo

Roteiro para escrever as 48 aulas (4 cursos × 12 semanas) no ChatGPT, com revisão do Claude antes de cada aula ir para a sala ou para o YouTube. A base de tudo é `docs/cursos-2027.md`: ementa, entregas, projeto final e regras de cada curso.

## 1. O que cada aula precisa ter

Cada aula é um pacote com seis partes:

| Parte | Para quê | Tamanho |
| --- | --- | --- |
| **Plano da aula** | O professor seguir na sala, minuto a minuto | 105 minutos (19h15 às 21h) |
| **Roteiro do vídeo** | Gravar a aula para o YouTube e para quem faltou | 8 a 12 minutos de fala |
| **Material de apoio** | Uma folha para o aluno consultar em casa | 1 a 2 páginas |
| **Exercício da sala** | A prática do dia, que gera a entrega da semana | O que cabe em 35 minutos |
| **Atividade online** | Tarefa do portal, feita durante a semana | Cerca de 30 minutos |
| **Perguntas de revisão** | Conferir se a turma entendeu, com as respostas | 3 a 5 perguntas |

Divisão sugerida dos 105 minutos (ajuste por aula, mas a soma tem que dar 105):

| Bloco | Minutos |
| --- | --- |
| Chegada, revisão da semana anterior | 10 |
| Explicação do tema | 20 |
| Demonstração na tela do professor | 15 |
| Prática guiada (exercício da sala) | 35 |
| Desafio extra para quem terminou | 15 |
| Fechamento: perguntas e a atividade online da semana | 10 |

A semana 1 de cada curso começa com a acolhida: apresentação do portal e ajuda para quem não tem Gmail. Reserve 30 minutos para isso e encurte a explicação.

## 2. Em que ordem produzir

As quatro turmas começam na mesma semana (11 a 14 de janeiro de 2027). Por isso, produza por semana, não por curso:

1. **Até 4 de janeiro:** semanas 1 a 3 dos quatro cursos (o primeiro módulo, 12 aulas).
2. **Depois:** mantenha pelo menos duas semanas de folga. Exemplo: na semana 2 das aulas, a semana 4 já está aprovada.
3. **Por último:** o projeto final de cada curso (semanas 11 e 12), que depende do que a turma realmente fez.

Comece por **Informática do Zero, semana 1**: é a mais simples e serve de modelo de tom para as outras.

## 3. Preparar o ChatGPT (uma vez só)

1. No ChatGPT, crie um **Projeto** chamado "Tech Solidário 2027".
2. Em **Arquivos do projeto**, envie o arquivo `docs/cursos-2027.md`.
3. Em **Instruções do projeto**, cole o texto abaixo, sem mudar.

```text
Você me ajuda a escrever as aulas dos cursos gratuitos do Tech Solidário, em Serra Azul (SP).
A base é o arquivo cursos-2027.md: siga a ementa, a entrega e o projeto final de cada curso. Não invente tema que não está na ementa.

Turma: 12 alunos, de 10 anos a adultos, muitos sem experiência com tecnologia. Aula presencial de 1h45 (19h15 às 21h) na Casa da Cultura, em computadores da sala, mais cerca de 30 minutos de atividade online por semana.

Regras de escrita:
- Português do Brasil, linguagem simples, frases curtas, um passo por vez. Explique toda palavra técnica na primeira vez que ela aparece.
- Exemplos do dia a dia de uma cidade pequena do interior: mercado, feira, escola, igreja, contas de casa, pequeno comércio.
- Use só programas gratuitos. Não peça para instalar nada além do que está em "Ferramentas" do curso.
- Nenhuma atividade usa dados pessoais reais (nome completo, endereço, telefone, CPF, fotos de pessoas). Use dados inventados.
- O GitHub e as ferramentas de IA exigem 13 anos ou mais. Sempre que a aula usar uma delas, dê uma alternativa para quem tem menos de 13: o professor faz na tela ou a pessoa trabalha em dupla com alguém da idade.
- Não prometa emprego, renda ou dinheiro fácil.
- Não copie trechos de livros, apostilas ou sites. Escreva com suas palavras.
- Se não tiver certeza de um passo de um programa (nome de menu, botão, versão), diga "conferir no programa" em vez de inventar.

Formato de cada aula, nesta ordem:
1. Plano da aula, em tabela de blocos com minutos (a soma dá 105).
2. Roteiro do vídeo de 8 a 12 minutos, com o que falar e o que mostrar na tela. Sem aparecer aluno.
3. Material de apoio para o aluno, de 1 a 2 páginas.
4. Exercício da sala, passo a passo, terminando na entrega da semana.
5. Desafio extra para quem terminar antes.
6. Atividade online de cerca de 30 minutos.
7. De 3 a 5 perguntas de revisão, com as respostas.
8. Alternativa para menores de 13, quando a aula usar GitHub ou IA.
9. Lista do que o professor precisa preparar antes da aula.
```

## 4. Pedir uma aula

Abra uma conversa nova dentro do projeto para cada aula e cole o pedido abaixo, trocando o que está entre colchetes. Os dados de cada semana estão na tabela "Ementa" do curso, em `docs/cursos-2027.md`.

```text
Escreva a aula da semana [número] do curso [nome do curso].
Módulo: [nome do módulo].
Aula: [título da aula].
O que se vê: [texto da coluna "O que se vê"].
Entrega da semana: [texto da coluna "Entrega"].
Na semana anterior a turma viu: [resumo de uma linha, ou "é a primeira aula"].
Observações minhas: [algo que você quer, ou "nenhuma"].
Siga o formato das instruções do projeto.
```

Exemplo preenchido:

```text
Escreva a aula da semana 1 do curso Programação do Zero.
Módulo: Pensar como programador.
Aula: O que é programação.
O que se vê: O que é um programa, onde ele está no dia a dia e como escrever um passo a passo sem falhas.
Entrega da semana: Primeiro algoritmo.
Na semana anterior a turma viu: é a primeira aula. Reserve 30 minutos para a acolhida (portal e criação de Gmail).
Observações minhas: nenhuma.
Siga o formato das instruções do projeto.
```

## 5. Revisão comigo

1. Copie a resposta inteira do ChatGPT e salve em `docs/aulas/[curso]/semana-[NN].md`. As pastas dos cursos são `programacao-do-zero`, `criacao-de-sites`, `informatica-do-zero` e `aplicativos-ia-e-automacao`. Exemplo: `docs/aulas/informatica-do-zero/semana-01.md`.
2. Me peça: "revise a aula semana 01 de Informática do Zero".
3. Eu confiro a aula pela lista da seção 6 e devolvo: o que está certo, o que mudar e, quando for o caso, um pedido de correção pronto para colar no ChatGPT.
4. Você cola o pedido de correção na mesma conversa da aula, salva a nova versão no mesmo arquivo e me pede para olhar de novo.
5. Quando eu disser que está aprovada, a aula vai para a sala e para a gravação. No topo do arquivo, escreva `Situação: aprovada em [data]`.

Modelo de pedido de correção:

```text
Corrija a aula seguindo estes pontos, sem mudar o resto:
1. [o que mudar]
2. [o que mudar]
Me devolva a aula completa, no mesmo formato.
```

## 6. O que eu confiro em cada aula

- **Ementa:** o tema, o módulo e a entrega são os da semana certa, e a aula prepara a próxima.
- **Tempo:** a soma do plano dá 105 minutos, e o exercício cabe nos 35 minutos de prática.
- **Linguagem:** uma criança de 10 anos e um adulto que nunca usou computador conseguem acompanhar.
- **Passos corretos:** nomes de menus, botões e comandos existem nas versões atuais dos programas. O que não dá para confirmar fica marcado para testar no computador da sala.
- **Idade:** toda atividade com GitHub ou IA tem a alternativa para menores de 13.
- **Dados:** nenhum dado pessoal real, nem no exercício, nem no vídeo.
- **Promessas:** nada de emprego garantido, renda ou dinheiro fácil.
- **Direitos:** nenhum texto, imagem ou exercício copiado de outro material.
- **Vídeo:** o roteiro não depende de aparecer aluno e funciona para quem faltou.
- **Avaliação:** a atividade online e a entrega somam para os critérios do certificado (70% das atividades, projeto final).

## 7. Cuidados com o ChatGPT

- Nunca cole no ChatGPT nome, telefone, e-mail ou foto de aluno. As aulas não precisam disso.
- O ChatGPT erra nomes de menus e botões. Antes da aula, faça o exercício você mesmo em um computador da sala.
- Guarde cada aula aprovada no repositório (`docs/aulas/`), não só no histórico do ChatGPT.
- Crianças de 10 a 12 anos precisam de uma conta Google criada e acompanhada pelo responsável (Family Link) para entrar no portal. Avise isso na inscrição de quem tem menos de 13.
