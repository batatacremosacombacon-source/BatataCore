# BatataCore 4.9 · Operação privada

O acesso continua reservado ao proprietário. Os ingressos emitidos no ensaio têm validade só na edição privada. Convites, credenciais, escalas, avisos e cobranças de ensaio não enviam mensagens, não criam contas e não movimentam dinheiro.

## Primeira edição

No painel **Meus eventos**, escolha **Abrir operação privada** e crie uma oficina de exemplo ou um festival. Para partir de uma ideia própria, crie um rascunho e abra a edição privada quando terminar o preparo.

O painel prioriza eventos em operação, depois os que pedem atenção. A busca considera nome, local e cidade. O filtro também recupera as edições encerradas. Os totais no alto mostram todas as edições abertas e contam cada passe uma vez por edição.

## Fluxo recomendado

1. Em **Identidade**, escolha capa, chamada, paleta, estilo da página, figurino do Tato, monograma e modelos de documento. A prévia é ilustrativa. Salve e abra a página para conferir. A restauração recupera o visual do rascunho. Um PDF já baixado precisa ser gerado novamente para exibir o novo modelo.
2. Em **Evento**, registre participantes fictícios. Em **Ingressos**, confira a modalidade, o estado da reserva e o QR de ensaio.
3. Em **Convites e equipe**, adicione uma credencial de equipe. A escala organiza postos e turnos em horário de Brasília e impede sobreposição na mesma credencial. Para um horário que atravesse a meia-noite, use turnos em dias distintos. A conferência mostra os turnos da credencial ativa. Revogar a credencial retira a pessoa da escala. A escala não autoriza login nem substitui a conferência do acesso.
4. Em **Portaria**, escolha o dia e o posto de leitura. O padrão aceita todas as modalidades. No posto específico, o aplicativo e o servidor conferem a modalidade. Leia um QR, envie uma imagem ou escolha um nome, confira os dados e confirme. A lista das seis últimas leituras permanece apenas na tela atual. Se a rede cair, mantenha a aba aberta. Só a resposta do servidor confirma a entrada e descarrega a fila local.
5. Em **Relatório**, acompanhe os lotes e o movimento em janelas de 15 minutos. O relógio registra a confirmação no servidor, inclusive após sincronização. O filtro de dia altera presenças e entradas. Ocupação, fila e receita simulada são da edição inteira dentro das modalidades selecionadas. O CSV contém totais, sem nomes ou códigos dos participantes. O relatório executivo em PDF é liberado após o encerramento.

## Publicação

Aplique a migração `batatacore_49` antes de publicar a API. Ela acrescenta `presentation` em `batata.private_rooms` e restringe a edição à nova coluna, sem permissão adicional sobre os dados originais. A escala reutiliza o cadastro de credenciais. A versão 4.8 ignora a nova coluna em caso de retorno. Preserve a lista de proprietários e mantenha `BC_EVENT_RELEASE` ausente.

Execute `npm run verify` e `npm run test:browser`. Os testes de navegador criam contas e eventos fictícios em memória. A variável `BC_SCREENSHOTS=1` salva capturas locais do ensaio em `.local/`.
