# BatataCore 3.7 | Ativação e operação

As tarefas de homologação abaixo ainda dependem das contas externas. O código publicado não habilita pagamentos sem configuração. O ingresso gratuito e o acesso por e-mail independem das duas integrações.

## 1. Recebedor e ambiente

1. Antes de operar comercialmente, confirme a adequação da hospedagem. A [Vercel restringe o plano Hobby](https://vercel.com/legal/terms) a uso pessoal ou não comercial. Não há mudança automática de plano.
2. O titular cria e valida a conta brasileira no Mercado Pago, cadastra a chave Pix e cria a aplicação de Checkout Transparente compatível com [Pix pela API de pagamentos](https://www.mercadopago.com.br/developers/pt/docs/checkout-api-payments/integration-configuration/integrate-pix). Confirme a disponibilidade de `POST /v1/payments` na conta. A API de Orders é outra integração.
3. Em Suas integrações, configure [Webhooks de pagamentos](https://www.mercadopago.com.br/developers/pt/docs/checkout-api-payments/additional-content/your-integrations/notifications/introduction) para `https://batata-core.vercel.app/api/v1/pix/webhook/batatacore` em produção. Em homologação, use outro host HTTPS com banco isolado. Cada organização utiliza o seu próprio identificador público no lugar de `batatacore`. A aplicação do recebedor deve enviar a assinatura e o identificador do pagamento. IPN sem assinatura é recusado.
4. Em um ambiente privado separado, forneça `BC_PIX_MODE=sandbox` e `BC_PIX_SELLERS` no cofre de segredos do servidor. Para o piloto, um objeto JSON por identificador, com credenciais distintas. Exemplo fictício de formato
```json
{"batatacore":{"collector":"ID_NUMERICO","token":"TOKEN_DE_TESTE","secret":"SEGREDO_DO_WEBHOOK"}}
```
5. O piloto aceita token de teste com prefixo TEST- e token de produção APP_USR-. Se o provedor emitir outro formato, confirme a modalidade antes de homologar. Prévias Vercel bloqueiam pagamentos e gravações. A produção recusa o modo sandbox. Não envie credenciais pelo chat, navegador público ou Git. A configuração individual é adequada apenas para operação assistida com recebedores autorizados. Antes de atender terceiros em escala, implementar autorização delegada, rotação e revogação por vendedor.
6. Confirme o Pix no ambiente de teste do provedor. Teste cadastro de lote pago, cupom, último lugar, cobrança de proposta, aprovação e retorno após fechar a aba. Verifique também expiração, pagamento tardio, evento duplicado, valor divergente, devolução e isolamento de organizações. Se o provedor não permitir essa modalidade no ambiente de teste, mantenha as vendas suspensas até uma homologação controlada.
7. Somente após homologação, revisão comercial e autorização do titular, configure as [variáveis de produção na Vercel](https://vercel.com/docs/environment-variables) com `BC_PIX_MODE=live` e as credenciais de produção. Publique novamente e confirme o recebedor no painel. Mantenha registros de suporte, políticas de cancelamento e tarifas disponíveis ao comprador.

## 2. Conferência diária

- Em **Painel → Vendas por Pix**, filtre por evento. Totais brutos excluem cobranças em análise. Confira separadamente as tarifas, extratos e os valores líquidos no provedor. Recebimentos de ingressos pertencem à organização. A conta central também recebe as próprias propostas. A plataforma não divide a liquidação nem retém comissão.
- A inscrição paga pede conta verificada. A reserva é de 35 minutos. Não há fila para lotes pagos. As vendas fecham pelo menos 36 minutos antes do início. Uma reserva não gera ingresso. A API consulta o Mercado Pago após notificação assinada, ao retomar a compra e enquanto a página do Pix estiver aberta. Em falha de entrega, use **Conferir no provedor**. Não existe varredura bancária agendada.
- A confirmação exige referência, recebedor, modalidade, ambiente, moeda e valor compatíveis. A cobrança aprovada gera um ingresso ou uma baixa da proposta. Pagamentos atrasados podem exigir análise. Se faltar saldo conciliado, compare a referência no extrato antes de resolver. Não confirme por captura de tela.
- Em **Minha conta → Pagamentos**, o comprador pode solicitar devolução do ingresso. O pedido aparece no painel. O responsável confere e executa a devolução no provedor. Confira novamente o status. A devolução integral invalida o ingresso ainda sem check-in. Devoluções parciais, disputas e ingressos já utilizados exigem acompanhamento humano. Não edite ou cancele eventos com cobranças ativas. Resolva os pagamentos primeiro.
- Para interromper vendas, bloqueie novos pedidos na operação e preserve a capacidade de consultar as cobranças abertas até o encerramento. Em emergência, retire as credenciais e faça novo deploy. Reconcilie pendências no provedor. Não reverta para uma API anterior enquanto houver lotes pagos publicados.

## 3. Entrar com Google

1. Crie o cliente OAuth do tipo Web no Google Cloud e configure a tela de consentimento com e-mail, perfil e OpenID. Use a origem `https://batata-core.vercel.app`. A URI de redirecionamento do Google deve ser a URL exibida na página de configuração do Google no Supabase, terminando em `/auth/v1/callback`.
2. Em Supabase → Authentication → URL Configuration, autorize exatamente `https://batata-core.vercel.app/api/v1/google/callback`. Configure o identificador e o segredo no [provedor Google do Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-google). Valide primeiro com usuários de teste em projeto separado.
3. Confira o botão em **Entrar**, o retorno com PKCE, o e-mail verificado, a carteira preexistente e a saída. A administração central mantém o acesso próprio com senha. A aplicação consulta o estado do provedor e oculta o botão se estiver desligado. A alternativa por código de e-mail continua disponível.

## 4. Validação local

Execute `npm test` e `npm run build`. Para testar a interface com dados efêmeros, execute `npm run test:a11y`, abra `/ensaio-carteira` e, na mesma sessão local, `/ensaio-pix`. O cupom VILA10 reduz R$ 20 para R$ 18. O QR local é fictício. Os testes usam respostas simuladas de Google e Mercado Pago.
