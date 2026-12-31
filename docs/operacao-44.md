# BatataCore 4.4

A operação permanece exclusiva da conta proprietária. A página inicial e os perfis de exemplo são públicos. A carteira de produção do participante continua separada da carteira privada do painel.

## Ensaio recomendado

1. No painel, abra **Operação privada** e crie o **Festival Sol de Dentro**. A edição privada é uma cópia independente do rascunho.
2. Entre em **Convites e equipe**. Crie um convite nominal com mensagem, confira a prévia e baixe o PDF. **Aceitar e reservar** preenche o nome. Conclua a reserva em Pista. Só uma reserva bem-sucedida consome o convite, inclusive se ela entrar em fila. Convites não garantem vaga nem são enviados por e-mail.
3. Em **Ingressos**, amplie o QR ou baixe o ingresso e o crachá. Ambos usam o mesmo código. A portaria aceita uma entrada por pessoa em cada dia do festival. Os documentos são de teste.
4. Crie uma **Credencial de equipe** com função e área de acesso. Confira o código STAFF em **Convites e equipe** pela câmera ou pelo campo manual. Revogue e confira novamente. A verificação exige conexão e consulta a edição selecionada. A credencial não ocupa vaga e não dá acesso ao painel. Cada edição comporta até 400 documentos entre convites e equipe.
5. Reserve quatro lugares diferentes no camarote para quatro nomes fictícios. O primeiro lote custa R$ 99. A quinta reserva custa R$ 119 e a décima terceira custa R$ 139. Use **Simular pagamento** para liberar o ingresso e comparar pendências com confirmações. Nenhuma transação bancária é iniciada.
6. Em **Ao vivo**, acompanhe os totais por modalidade e as entradas de cada dia. A tela apresenta dados agregados e consulta o servidor a cada cinco segundos enquanto visível. A entrada offline aparece depois da sincronização. Ao retomar uma edição alterada em outra aba, use **Atualizar sala**. Tela cheia depende do navegador.
7. Volte ao painel. **Carteira privada** busca por nome ou título da edição e filtra por situação. Há 12 resultados por página. O navegador lembra apenas o modo de visualização da carteira. **Organizadores** agrupa as edições pelo nome da organização e mostra a apresentação da cópia mais recente.

## Personalizar a próxima edição

- Em **Rascunhos privados**, edite a organização, a apresentação e o figurino do Tato em **Documentos**. O modo automático acompanha a capa. Há cinco figurinos e o clássico.
- Em uma modalidade paga, abra **Virada automática de lote**. O preço inicial é o primeiro lote. Adicione até duas mudanças por quantidade acumulada ou data e hora de Brasília. Dentro de cada etapa, vale o primeiro limite atingido. As etapas avançam na ordem cadastrada. Cancelamentos liberam a vaga e preservam o histórico de reservas. O cálculo ocorre na consulta e na reserva, sem serviço de agendamento. O servidor confere o lote antes de aplicar o desconto.
- Salve e crie outra edição privada. Uma alteração de rascunho preserva os ingressos da edição anterior.
- Na abertura, use as setas para trocar de cena e **Ver filme** para abrir o vídeo. O filme de fogos avisa sobre flashes e aguarda uma ação de reprodução no player. Os [créditos dos filmes](midia-42.md) permanecem disponíveis.

## Implantação e testes

Aplique a migração `batatacore_44` sobre a 4.3 antes da API. As duas colunas novas usam valores padrão. Preserve `BC_EVENT_RELEASE` ausente e a lista de proprietários existente. Para reverter a aplicação, retorne ao código anterior mantendo as colunas e suspenda reservas em edições com lotes dinâmicos até a recuperação da 4.4.

Execute `npm test` e `npm run build` em ambiente privado. Para ler QRs nos PDFs, use `BC_RENDER_TEST=1` com Poppler disponível. Para extrair os textos, use `BC_PDF_TEXT=1` com Python e pypdf. As provas de acesso usam um segundo administrador fictício. A câmera física e a capacidade operacional em um grande evento exigem ensaio presencial antes da abertura comercial.
