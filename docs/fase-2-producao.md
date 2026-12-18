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

1. **Banco de dados. Estrutura aplicada no Supabase em 16/12/2026, projeto techsolidario, com as inscrições fechadas. Falta conferir as permissões no banco real** (ver [supabase/README.md](../supabase/README.md)). Tabelas de cursos, turmas, inscrições, alunos, responsáveis, presença, atividades e aulas. Limite de 12 vagas e lista de espera decididos no banco, para duas pessoas não ocuparem a mesma vaga.
2. **Acesso. Código pronto e testado com o Supabase simulado.** Página /entrar com o botão "Entrar com Google", ligada por VITE_ENTRADA_GOOGLE=sim. O portal só abre para quem tem cadastro com o mesmo Gmail; o painel, só para a equipe. Quem entra sem inscrição vê o aviso e os caminhos para se inscrever ou trocar de conta. Não ligar no site público antes de o portal mostrar os dados reais do aluno.
3. **Inscrição de verdade.** **Código pronto e testado com serviços simulados, ainda não publicado.** O formulário passa a salvar pela função `supabase/functions/inscrever`, que também confere se não é robô (Cloudflare Turnstile). A foto, opcional, vai para uma área fechada, e o aluno não consegue trocá-la.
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

- [x] Projeto do Supabase criado (techsolidario)
- [ ] Acesso do Claude ao projeto, pelo conector do Supabase
- [ ] Acesso à Hostinger para publicar
- [x] Conta do Google do projeto escolhida (16/12/2026)
- [ ] Criar as chaves da entrada com Google e colar no Supabase
- [ ] Criar o Turnstile no Cloudflare e guardar a chave secreta no Supabase (`TURNSTILE_SECRET_KEY`)
- [x] Só o coordenador do projeto entra no painel, com o papel de coordenação (16/12/2026)
- [ ] Vídeos públicos ou não listados
- [x] Prazos de guarda aprovados em 16/12/2026: 90 dias para quem não conclui a matrícula, 6 meses para contato e foto, 5 anos para o certificado
- [x] Texto da política aprovado em 16/12/2026
- [x] Quem responde pelos dados é Pedro Pena, da coordenação do projeto (16/12/2026)
- [x] Foto e "seguir os canais" deixam de ser obrigatórios para todos (16/12/2026)
- [ ] Decidir como confirmar que quem autorizou é mesmo o responsável (art. 14, § 5º). Sugestão: ligação ou assinatura na acolhida
