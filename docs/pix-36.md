# Recebimentos e preparação para Pix na versão 3.6

## Como conferir uma proposta

Em **Painel → Financeiro**, a administração central vê a conversão de propostas em contratos fechados, os valores acordados, recebidos e a receber por plano. Os valores correspondem aos serviços vendidos a organizadores. A inscrição em eventos continua gratuita.

1. Feche a proposta com o valor combinado em **Propostas recebidas**.
2. Em **Financeiro**, use **Simular Pix** para conferir o valor e a referência da proposta. A simulação não envia dados, gera QR pagável ou movimenta o saldo.
3. Após conferir o recebimento integral fora do site, escolha **Registrar recebimento** e confirme o valor. Uma proposta admite um único registro ativo. Para corrigir um lançamento, use **Corrigir registro**. A operação preserva o histórico com data e responsável e não devolve dinheiro. O valor e a etapa ficam protegidos enquanto o recebimento estiver ativo.

## Integração futura

O modelo em `src/core/pagamentos/pix.js` prepara uma cobrança imediata com valor decimal em reais, identificador alfanumérico estável de 34 caracteres e validade de 30 minutos. A referência técnica é a [API Pix do Banco Central](https://github.com/bacen/pix-api). O ensaio usa uma chave fictícia e retorna `payable: false`. Não há banco, chave real ou credenciais vinculadas.

Para habilitar cobranças será necessário escolher um prestador de serviços de pagamento, configurar a conta recebedora e homologar a integração. Armazene certificados e segredos somente no servidor. Persista uma tentativa antes de enviar a cobrança e separe o identificador de cada nova tentativa dos reenvios da mesma operação. Considere expiração e alteração da proposta.

Autentique as notificações conforme o prestador e confirme cada liquidação na API dele. Confira recebedor, identificador, situação e valor exato. Evite duplicidades por `endToEndId` em transação e concilie com lançamentos manuais. Teste notificações repetidas, atrasadas e inválidas, divergência de valor, devolução, indisponibilidade e recuperação antes de ativar o serviço.
