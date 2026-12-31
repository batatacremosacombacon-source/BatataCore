# BatataCore 3.9 · Uso privado

## Acesso

1. Abra [Área privada](https://batata-core.vercel.app/#painel). Se ainda não tiver senha administrativa, use **Primeiro acesso**. Informe o endereço já autorizado, defina uma senha pessoal e confirme o link no e-mail. Volte ao painel e entre com a senha. O código da carteira é um acesso separado e não dá privilégios de administrador.
2. Em **Operação privada**, escolha **Criar oficina de exemplo** para iniciar uma edição com duas modalidades. Para montar outro evento, entre em **Rascunhos privados** e salve título, categoria, cidade, endereço, data futura, duração, descrição e pelo menos um lote. Cada página aceita cor, banner, estilo, chamada, apresentação, programação, acessibilidade e perguntas frequentes.
3. Escolha **Abrir edição privada** na tela de preparo. Uma revisão já aberta leva à mesma edição. Uma nova revisão cria uma cópia vazia. A operação é independente da lista de lançamento. Alterar o rascunho não afeta os ingressos de uma edição já aberta.
4. Use seu nome ou nomes fictícios. Uma inscrição por nome ativo. Lotes gratuitos têm fila em ordem de entrada. Ao cancelar uma confirmação, a próxima pessoa da mesma modalidade assume a vaga. O lote pago da oficina aceita o cupom **ARTE10**. Uma reserva paga ocupa a vaga até o administrador confirmar ou cancelar a simulação. Não há prazo bancário, Pix pagável ou movimentação financeira nessa área.
5. Em **Ingressos**, selecione a reserva, conclua o pagamento simulado quando necessário e baixe o PDF. Abra **Portaria** e leia o QR, digite o código ou selecione a reserva. Confira os dados antes de confirmar. O acesso privado permite testar a presença antes do horário. A segunda tentativa de entrada é recusada. Para validar uma entrada é preciso estar online e conectado à sala. Se houver certificado, o PDF fica disponível na carteira após a presença. Os documentos são de uso interno.
6. Em **Avisos**, filtre atividades, marque como lidas ou publique um comunicado dentro da sala para todos, confirmados, presentes ou fila. Os destinatários são definidos pelo estado atual das reservas. Para conferir, veja a carteira da reserva correspondente. Não há disparo de e-mail, SMS ou WhatsApp. Use **Atualizar sala** para conferir mudanças realizadas em outra aba.
7. Em **Indicadores**, escolha um lote, compare as barras de ocupação, fila, presença e receita simulada e baixe o CSV agregado. Somente confirmações ativas entram na receita. Para concluir, resolva pagamentos pendentes e confirme **Portaria → Encerrar evento**. Essa ação fecha novas inscrições e entradas. As reservas com presença podem dar uma nota de 1 a 5 pela carteira.
8. Use **Voltar** até o painel e **Sair**. A sessão administrativa fica apenas na memória da aba. Uma atualização de página ou saída do painel exige novo acesso. Os dados privados permanecem no banco.

## Separação de ambientes

A [demonstração completa](https://batata-core.vercel.app/#demo) usa uma oficina com nove reservas fictícias. A turma é reiniciada ao sair. Para um percurso mais curto, há o [ensaio de cinco passos](https://batata-core.vercel.app/#ensaio). A demonstração pública não acessa as reservas privadas nem emite PDFs válidos.

A migração `20261231071605_batatacore_39.sql` fixa o e-mail do único administrador central ativo encontrado na instalação. Se não existir um único candidato, o acesso fica fechado até a provisão explícita pelo responsável pelo banco. A API verifica a identidade confirmada no Supabase, o vínculo ativo, o cargo, a organização e o e-mail fixado. O papel do servidor pode consultar esse vínculo e não pode substituí-lo. Não remova a autorização original sem um plano de recuperação.

As tabelas `private_rooms`, `private_passes` e `private_news` estão no esquema `batata`, com RLS e permissões concedidas ao servidor. O acesso por proprietário é aplicado no servidor. A API serializa as mudanças por edição e recusa revisões antigas. Nenhuma inscrição privada alimenta catálogo, vendas reais, avisos comerciais ou fila de e-mail. Marca e apresentação privadas não são exibidas no perfil público no pré-lançamento.

Para testes isolados, rode `npm test`, `npm run build` e, com `BC_PRIVATE_TEST=1`, `node tools/a11y.mjs`. O servidor em loopback usa credenciais fictícias e banco em memória. Com `BC_RENDER_TEST=1` e Poppler disponível, a suíte também lê o QR do PDF privado renderizado.

A ativação comercial continua uma decisão separada. Antes de qualquer abertura, revisar a marca e as permissões, validar os provedores e a infraestrutura conforme o [guia de operação anterior](operacao-38.md). Habilitar operação comercial nunca transfere reservas privadas para eventos públicos.
