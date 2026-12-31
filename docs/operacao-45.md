# BatataCore 4.5

A operação continua restrita à conta proprietária. A vitrine de exemplos permanece disponível, as inscrições públicas ficam fechadas e as cobranças continuam simuladas. Os dados novos são gravados somente nas edições e nos passes privados.

## Ensaio geral

Crie o Festival Sol de Dentro em **Painel → Abrir operação privada**. Na edição, abra **Ensaio geral**. No celular, use **Área da edição** para navegar. No computador, abra **Mais ferramentas** para acessar todas as abas.

1. Em **Convites e equipe**, crie um convite com nome fictício, aceite e reserve uma vaga em Pista. Isso conclui as etapas de convite e ingresso confirmado.
2. Em **Ensaio geral**, escolha o ingresso e teste o QR. O navegador decodifica a imagem gerada pelo servidor e compara o resultado com o passe. Essa verificação é temporária, não marca presença e não usa câmera.
3. Em **Convites e equipe**, crie uma credencial com função e área de acesso. Confira o código STAFF na área de equipe. Para imprimir, selecione os documentos em **Imprimir em lote**. Cada arquivo aceita até 24 identificações do mesmo tipo, quatro por folha A4. Imprima a 100% e guarde os arquivos em local privado.
4. Na **Portaria**, escolha o dia, leia o QR do ingresso ou selecione uma reserva confirmada. Confira o nome e confirme a entrada. Teste o modo local com a sala aberta e sincronize antes de sair. O gráfico em **Ao vivo** separa os dias do passe. As quatro barras medem a última hora por intervalos de 15 minutos, no horário da confirmação no servidor. Entradas anteriores à migração continuam nos totais gerais.
5. Para completar a sexta etapa, salve um cenário em **Comercial**. O Tato também orienta por assunto no painel.

A leitura por foto funciona com uma imagem PNG, JPEG ou WebP de até 12 MB, com um único código em foco. As imagens são decodificadas no dispositivo. A validação das credenciais de equipe exige conexão. Um QR de equipe não autoriza entrada como participante. Teste a câmera, a impressão e a conexão do local antes de uso presencial.

## Carteira e agenda

Abra um ingresso confirmado na **Carteira privada**. Salve as datas em arquivo ICS. Para um festival, **Montar meu roteiro** abre as atrações dos três dias. Selecione as atrações e use **Salvar no meu passe** antes de sair. O sistema verifica sobreposições e mantém um roteiro independente por inscrição. O arquivo de atrações inclui horários e palcos, sem nome do participante ou credencial de entrada. A exportação é uma cópia pontual. Alterações futuras exigem uma nova exportação.

## Simulação comercial

Informe despesas e tarifa em **Resultado**. Em **Comercial**, compare Encontro, Série e Parceria, escolha a quantidade de edições e ajuste a ocupação e o patrocínio por edição. Informe a organização apenas se quiser que apareça no PDF. A versão salva fica na própria edição.

O saldo subtrai despesas, tarifa sobre os ingressos e o custo do plano por edição da soma de patrocínio e receita de ingressos. O custo de Parceria é uma referência inicial. As metas de 0% a 100% são avaliadas em incrementos de um ponto por modalidade. O cálculo preserva as confirmações já feitas e as reservas pendentes até a meta, com os descontos originais. Vagas futuras seguem as viradas por quantidade e o horário atual. Uma meta de 0% pode incluir ingressos já confirmados. A primeira meta sem prejuízo não garante saldo positivo nas seguintes.

Salve o cenário para baixar a proposta. O servidor confere a revisão e recalcula a projeção com os dados da edição. O PDF é interno e não constitui uma oferta, venda ou cobrança. Não há envio externo.

## Publicação

A migração aditiva `batatacore_45` inclui `proposal` em `private_rooms` e `itinerary` e `arrivals` em `private_passes`. Preserve o acesso exclusivo e não cadastre participantes de teste na produção. Em uma reversão, mantenha as colunas e considere que a versão 4.4 não registra o horário de cada dia para o gráfico.

Para testar localmente, use `npm test` e `npm run build`. A opção `BC_RENDER_TEST=1` requer Poppler e verifica os códigos renderizados nos PDFs. `BC_PDF_TEXT=1` usa Python e pypdf para conferir os textos. Os testes privados isolam os contadores de requisições por cenário sem alterar os limites de produção.
