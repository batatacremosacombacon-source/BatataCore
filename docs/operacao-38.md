# BatataCore 3.8 · Operação em pré-lançamento

A atualização do site mantém fechadas as inscrições, a contratação de planos, o Pix e a publicação de eventos. A equipe pode entrar, preparar edições e registrar pesquisa. A conta e a solicitação de espaço de organização continuam disponíveis. **Não use e-mails reais em testes.** Todo o roteiro de qualidade deve rodar localmente, sem domínio externo ou fila de envios de produção.

## Preparar a primeira edição

1. Entre no painel como administrador ou produtor. Em **Rascunhos privados**, escolha o modelo de oficina ou abra um rascunho em branco. Uma hipótese inicial é uma oficina gratuita de 90 minutos, com 30 lugares em uma turma e um responsável por atendimento. A equipe escolhe o público depois de ouvir organizadores.
2. Defina título, modalidade, duração e capacidade. Salve mesmo com data e endereço pendentes. Antes de abrir, verifique lotação do local, acesso, documentação, descrição, política de cancelamento, autorização de imagem e comunicação acessível. Nos campos públicos use dados do evento, sem informações privadas da equipe.
3. Complete data futura em horário de Brasília, cidade e local. Baixe o PDF de teste e confira texto, marca e legibilidade no celular. Ele usa o primeiro lote, uma pessoa fictícia e um código inválido. Nunca envie esse arquivo como ingresso.
4. Abra **Ensaiar a entrada** e peça que a equipe percorra as cinco etapas. Experimente também o código errado. Ao concluir, registre o ensaio. Este registro é a declaração da equipe sobre a simulação. Antes do evento teste a câmera e um ingresso emitido em ambiente isolado com o aparelho que será utilizado.
5. Revise o volume de mensagens e salve a lista de preparação. Cada edição de conteúdo reinicia as confirmações e o ensaio. Alterações simultâneas exigem reabrir a versão atual. Arquivar preserva a edição. Duplicar cria outra versão sem data, janelas de venda, cupons, confirmações ou registros de participantes.
6. Imprima o roteiro da equipe. Combine uma mesa única para exceções e falhas de conexão. O sistema exige internet para registrar presença. Após a retomada, concilie os registros temporários em um único aparelho antes de liberar as outras filas. Encaminhe duplicidades ao responsável. Recolha os papéis e descarte com segurança após a conferência.
7. No dia seguinte ao futuro piloto autorizado, confira ocupação, ausências, tempo de entrada, dúvidas, falhas, suporte e intenção de repetir a experiência. Só conte como realizado um piloto que realmente ocorreu.

### Mensagens e infraestrutura

O [Apps Script](https://developers.google.com/apps-script/guides/services/quotas) publica um limite de referência de 100 destinatários diários para conta pessoal, sujeito a mudanças. Em uma janela com 30 ingressos, 30 códigos de acesso, 30 lembretes e 10 reenvios, a cota já se esgota. O painel estima volume, sem consultar o saldo do Google. Meça o consumo de outras rotinas, distribua remessas e reserve folga. A automação agendada pode levar vários minutos e a entrega depende do provedor. Confira a fila, o recebimento na caixa de teste e a recuperação de falhas.

A [Vercel restringe o Hobby](https://vercel.com/legal/terms) a uso pessoal ou não comercial. Antes de operar comercialmente, providencie hospedagem que permita esse uso e confirme orçamento e limites do banco e do remetente. Contratações, compras e alterações de plano dependem de decisão do responsável.

## Como validar a oferta

Use **Validação comercial** com o administrador central. Os números são metas de estudo, sem clientes presumidos. A data inicial depende do aval para iniciar a pesquisa. A tela mostra o acumulado das fichas, sem restringir automaticamente o período. Use um código por organização e atualize a ficha ao avançar. Não crie uma segunda ficha para a mesma conversa. As categorias dispensam nomes, e-mails e texto livre. Evite granularidade que permita identificar pessoas em grupos pequenos e não divulgue recortes individuais.

| Janela proposta | Hipótese | Evidência que vale registrar |
| --- | --- | --- |
| Dias 1 a 30 | A organização perde tempo na portaria, controle de vagas ou certificados | 15 conversas, inicialmente 5 com oficinas, 5 com comunidades e 5 com ensino. Pedir relatos do último evento antes de apresentar o produto. |
| Dias 31 a 60 | Uma experiência acompanhada reduz esforço | Buscar 6 pilotos autorizados. Enquanto a operação estiver fechada, limitar a demonstrações privadas e manter o estágio correto. Cronometrar suporte e anotar dificuldades. |
| Dias 61 a 90 | O serviço se sustenta com repetição | Procurar 3 intenções de repetir. Confirmar quem decide, o orçamento, a próxima data e a aceitação de preço. Comparar segmentos e canais. |

O índice de retorno divide interesse em repetir por pilotos realizados, incluindo os encerrados sem continuidade após o piloto. A mediana de suporte considera somente pilotos. A aceitação de preço considera planos pagos com resposta. “Precisa avaliar” entra no denominador e “Sem resposta” fica de fora. A margem estimada é o preço anual menos o custo de suporte e demais custos de cada edição, multiplicados pela frequência. Valores em centavos. Vendas efetivas permanecem nos controles financeiros.

Na Série atual, seis datas a R$ 39 custam R$ 234. A hipótese progressiva usa 2 × R$ 59 + 3 × R$ 45 + 1 × R$ 39, total de R$ 292. Com 30 minutos de trabalho a R$ 40 por hora e outros R$ 4 por edição, sobram R$ 90 e R$ 148, respectivamente, antes de custos fixos. A alternativa fica restrita ao estudo. Não altere a tabela publicada apenas por intenção declarada. Se poucos relatos indicarem o mesmo problema, refine o segmento. Se o esforço superar o preço, reduza o custo de atendimento e teste outra oferta antes de escalar.

## Implantação e controles

- Aplicar `supabase/migrations/20261231033153_batatacore_38.sql` após as anteriores. As tabelas `batata.drafts` e `batata.interviews` usam RLS e permissões específicas do papel do servidor. O isolamento entre organizações é imposto pelo serviço e pelas consultas filtradas pelo identificador da organização autenticada. O papel de catálogo não recebe acesso. A recepção não acessa rascunhos. Apenas administrador da organização central acessa entrevistas.
- Validar com `npm test` e `npm run build`. Com Poppler no PATH, defina `BC_RENDER_TEST=1` para decodificar os QR dos PDFs. Para o ensaio descartável execute `node tools/a11y.mjs` e abra `http://127.0.0.1:3418/verificar#ensaio`. O servidor usa dados em memória. O modo local de desenvolvimento permite publicar em um banco de demonstração isolado.
- Na Vercel, manter `BC_EVENT_RELEASE` ausente. A prévia permanece somente para leitura. Após uma atualização, verificar `GET /api/v1/config` com `prelaunch: true`, a agenda vazia, o bloqueio de API sem sessão e ausência de mensagens de teste no banco real.
- **Somente após decisão explícita de abertura**, confirmar operação, obrigações do organizador, suporte, testes e hospedagem. Para vendas, seguir [homologação de Pix e Google](ativacao-37.md). Um piloto gratuito pode dispensar ambos. A ativação futura de `BC_EVENT_RELEASE=enabled` em produção requer nova implantação e reabre as rotas comerciais e de inscrição. Nenhum rascunho é publicado automaticamente. Um administrador deve conferir o título, marcar a confirmação e publicar manualmente após concluir os preparativos.
- Em incidente, remover a variável e reimplantar a versão protegida. A trava impede novas inscrições e cobranças. Ela não cancela eventos anteriores nem resolve pagamentos pendentes. Conferir obrigações existentes, comunicar os envolvidos pelos canais autorizados e reconciliar vendas antes de interromper integrações. Preservar as tabelas e os registros privados.
