# Tech Solidário 2027

Protótipo visual navegável da nova experiência digital do Tech Solidário, projeto gratuito de educação e inclusão digital em Serra Azul (SP).

**Fase 1: design system e protótipo.** Não há backend, banco de dados, login real nem pagamento. Os formulários e botões de ação apenas mostram um aviso.

## Como rodar

Requer Node.js 22 ou mais recente.

```bash
npm install
npm run dev       # desenvolvimento
npm run build     # verifica os tipos e gera dist/
npm run preview   # serve o build
npm run lint
```

## As áreas

| Endereço | O que é |
| --- | --- |
| `/` | Portal institucional |
| `/aluno` | Portal do aluno |
| `/admin` | Painel administrativo |
| `/design-system` | Cores, tipografia e componentes |

## Organização

```
src/
  index.css            cores, tipografia e tokens
  components/ui        componentes shadcn/ui
  components/brand     logo, teclas e laboratório de 13 computadores
  components/shared    peças usadas nas três áreas
  components/charts    gráficos (Recharts)
  components/courses   cartões de curso e inscrição
  layouts              navegação de cada área
  pages                telas: public, student e admin
  data                 todo o conteúdo e os dados de exemplo
public/img             fotos, logos de parceiros e marca
```

## Conteúdo real e conteúdo fictício

| Arquivo | Conteúdo |
| --- | --- |
| `src/data/site.ts` | Real: contatos, história, parceiros, notícias e créditos das fotos |
| `src/data/courses.ts` | Cursos, horário e limite de 12 por turma conforme o planejamento de 2027. Programa de 12 semanas do planejamento pedagógico. Inscritos fictícios |
| `src/data/campaign.ts` | Meta de R$ 48.000 e preços de referência de dezembro de 2026, sem valor de cotação; arrecadação fictícia |
| `src/data/tracking.ts` | Real: tarefas do painel de acompanhamento, com o andamento salvo no navegador |
| `src/data/student.ts` | Fictício |
| `src/data/admin.ts` | Fictício |

Números fictícios aparecem com selo na tela. Metas (13 computadores, 4 cursos) são sempre apresentadas como planejadas.

As fotos marcadas como "Foto de referência" vêm de acervos abertos, com crédito no rodapé. Devem ser trocadas por fotos do projeto, com autorização de uso de imagem.

## Antes de publicar

- Remover a faixa de protótipo e a marcação `noindex` do `index.html`.
- Trocar os dados fictícios e as fotos de referência.
- Confirmar a data de início, a lista de parceiros e orçamento.
- Implementar login, banco de dados e o envio dos formulários.
