# Fase 2: colocar o sistema no ar

Aulas a partir de 11 de janeiro de 2027. O sistema começa do zero, sem alunos.

## Onde fica cada parte

| Parte | Onde |
| --- | --- |
| Site e inscrições | techsolidario.com.br, na Hostinger |
| Portal do aluno e painel da equipe | ead.techsolidario.com.br, na Hostinger |
| Vídeos das aulas | Canal @TechSolidario no YouTube |
| Contas, inscrições, turmas, presença e fotos | Supabase |

Hoje o subdomínio ead tem um sistema em PHP e MySQL. Ele continua no ar até o novo ser testado e só então é substituído, com cópia de segurança antes.

## Ordem de trabalho

1. **Banco de dados. Estrutura pronta e testada neste computador, ainda não aplicada no Supabase** (ver [supabase/README.md](../supabase/README.md)). Tabelas de cursos, turmas, inscrições, alunos, responsáveis, presença, atividades e aulas. Limite de 12 vagas e lista de espera decididos no banco, para duas pessoas não ocuparem a mesma vaga.
2. **Acesso.** Entrada com a conta do Google, usando o Gmail da matrícula. Perfis: aluno, professor e coordenação.
3. **Inscrição de verdade.** O formulário passa a salvar. A foto, opcional, vai para uma área fechada, e o aluno não consegue trocá-la.
4. **Portal do aluno.** Aulas com vídeos do YouTube, materiais, atividades e progresso.
5. **Painel da equipe.** Confirmar matrículas, completar o Gmail de quem criou na acolhida, fazer chamada e exportar.
6. **Testes.** Permissões, cópia de segurança, celular de verdade e uma inscrição completa.
7. **Publicação.** Primeiro o ead, depois o site, com cópia do que está no ar.

## Cuidados obrigatórios

- O cadastro guarda foto, endereço e idade, inclusive de crianças. Cada aluno só vê os próprios dados; só a equipe vê os de todos.
- A política de privacidade precisa estar publicada antes da primeira inscrição real: quais dados, para quê, por quanto tempo e como pedir a exclusão.
- A autorização do responsável fica registrada com nome, data e texto aceito.
- Vídeo "não listado" no YouTube pode ser visto por qualquer pessoa que tenha o link. Não publicar vídeo com aluno sem autorização.
- Nenhuma chave secreta vai para o GitHub, que é público.

## O que falta decidir ou liberar

- [ ] Projeto do Supabase criado e acesso liberado
- [ ] Acesso à Hostinger para publicar
- [ ] Conta do Google do projeto para ligar a entrada com Gmail
- [ ] Quem da equipe terá acesso ao painel
- [ ] Vídeos públicos ou não listados
- [x] Prazos de guarda aprovados em 16/12/2026: 90 dias para quem não conclui a matrícula, 6 meses para contato e foto, 5 anos para o certificado
- [ ] Aprovar o texto da política (página /privacidade, hoje em revisão)
- [x] Quem responde pelos dados é Pedro Pena, da coordenação do projeto (16/12/2026)
- [x] Foto e "seguir os canais" deixam de ser obrigatórios para todos (16/12/2026)
- [ ] Decidir como confirmar que quem autorizou é mesmo o responsável (art. 14, § 5º). Sugestão: ligação ou assinatura na acolhida
