# Primeiro evento piloto

## Antes de publicar

Escolha uma atividade gratuita, uma pessoa responsável e um canal de suporte. Confirme a capacidade real, o acesso ao local, o horário de Brasília e a regra de certificado. Para uma oficina pequena, combine com o parceiro quantas presenças e quantos contatos de retorno indicariam interesse em uma segunda edição. Registre a etapa comercial em Propostas recebidas.

1. Use **Primeiro acesso** com a conta convidada. Confirme o endereço pelo link do Supabase. **Esqueci minha senha** solicita um novo link para o e-mail da conta.
2. Abra o painel e confira o indicador do remetente. Use uma inscrição de teste sob seu controle para validar a chegada do e-mail com o QR em anexo antes de divulgar o evento.
3. Publique o evento com local, horário, capacidade e imagem. Confira a página pública no celular. Uma atividade publicada já aceita inscrições.
4. Confirme que a recepção sabe consultar a lista e digitar o código caso a câmera falhe. Faça os ensaios de check-in na demonstração local. A primeira presença impede alterar ou cancelar o evento real.
5. Divulgue o link da página do evento. Não publique o código de um ingresso individual. Acompanhe a ocupação e a fila. Reduzir a capacidade abaixo dos confirmados é bloqueado.

## Envio de ingressos

O Apps Script privado da organização executa a função entregar a cada cinco minutos, respeitando a cota do MailApp. O segredo fica nas propriedades do script. Apenas a impressão digital SHA-256 é cadastrada em batata.mailer. Para substituir o remetente, remova o acionador antigo, configure o novo segredo e substitua a impressão digital em ambiente privado. O site considera a conexão ativa se recebeu uma consulta nos últimos 16 minutos.

Cada registro em batata.outbox referencia uma inscrição. O serviço prepara a versão atual da mensagem, reserva até dez registros por lote e registra os resultados. Um aviso novo substitui o pendente da mesma inscrição. Se o consumidor cair, a reserva vence em 12 minutos. Após oito tentativas sem sucesso, investigue a cota, a disponibilidade e o endereço antes de reativar a mensagem. O painel conta os pendentes. A aceitação pelo serviço de e-mail não comprova a entrega na caixa de entrada. Em caso de indisponibilidade, use o código e a impressão da tela do ingresso.

## No dia e depois

O check-in pode ser registrado entre duas horas antes do início e duas horas após o final previsto. Cada ingresso vale para um evento e aceita uma única presença. Ao final, confira a proporção entre presenças e confirmações, o tamanho máximo da fila, desistências e pedidos de outra edição. Combine com o parceiro uma data de revisão dos dados pessoais.

## Próxima entrega

O ingresso em PDF terá a marca revisada, título do evento, local, data e hora, código de conferência e QR legível em papel e na tela. Valide a leitura na recepção e a invalidação em caso de cancelamento. Preserve os códigos já emitidos.
