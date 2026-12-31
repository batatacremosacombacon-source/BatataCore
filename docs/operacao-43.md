# BatataCore 4.3 · Guia de ensaio privado

## Criar a edição

Entre na [área privada](https://batata-core.vercel.app/#painel) pela conta reservada e abra **Operação privada**. Use **Primeiro acesso** se ainda não definiu a senha. Selecione **Criar festival de exemplo** uma vez. Cada clique cria um rascunho e uma cópia independente. Reabra a cópia para continuar.

O Festival Sol de Dentro tem programação fictícia fixa, três dias consecutivos, três palcos e 21 atrações. O primeiro dia sugerido começa às 16h de Brasília, quatro semanas depois da criação. Os 120 passes se dividem entre pista, espaço acessível e camarotes. O pagamento do camarote é simulado. Use nomes de teste.

## Percorrer o festival

1. Em **Automações**, escolha as regras antes das reservas. Há boas-vindas, meta de ocupação, fila de espera, abertura da portaria e encerramento. A avaliação acontece na transação correspondente. Se uma condição já existia quando a regra foi ativada, a próxima alteração pertinente pode acioná-la. Cada regra dispara no máximo uma vez por edição. Sem e-mails ou notificações externas.
2. Em **Festival**, escolha o dia e mova o relógio. Adicione atrações ao roteiro. Em caso de conflito de horários, remova a atração anterior para trocar. O roteiro é temporário e vale enquanto a sala estiver aberta. Não reserva lugares por atração.
3. Em **Evento**, reserve o passe. Consulte o ingresso em **Ingressos**. Abra **Mapa**, amplie a planta e selecione o camarote para testar o zoom dos lugares. Arraste com o mouse, deslize no celular ou use as setas com o mapa em foco. **Centralizar** volta a 100%.
4. Em **Portaria**, escolha a data, confira o nome e confirme a entrada pelo QR, pelo código ou pela lista. A consulta de mudanças ocorre a cada cinco segundos com a portaria ativa e visível. Para simular, é possível registrar qualquer dia antes da data real. Cada passe permite uma entrada por dia. Edições comuns têm uma só entrada.
5. Sincronize todas as abas antes de encerrar. Em **Indicadores**, confira as entradas diárias e baixe o relatório depois do encerramento. Uma pessoa presente em três dias soma uma pessoa nos indicadores gerais e três entradas distribuídas pelos dias.

## Se a conexão cair

Abra a portaria com internet e espere carregar os ingressos. Para ensaiar uma queda, use **Trabalhar sem conexão**. Mantenha a aba aberta e use os dados já carregados. A fila usa o armazenamento de sessão da aba e guarda referências internas e dias. O navegador não grava os nomes nem os códigos de ingresso nessa fila.

Ao perder a rede no modo ao vivo, o painel tenta novamente quando recupera a conexão. No modo local escolhido manualmente, use **Sincronizar agora**. Confira se a fila está vazia e se cada entrada foi aceita. Leituras simultâneas em aparelhos desconectados podem gerar conflitos. Uma leitura duplicada, cancelada ou enviada depois do encerramento não soma uma nova presença. As entradas aceitas recebem o horário de confirmação do servidor.

Evite recarregar, sair ou fechar a aba com pendências. Se precisar entrar novamente, use a mesma aba, volte à edição e confira a fila recuperada antes de sincronizar. Fechar a aba pode apagar registros provisórios. A portaria não inicia do zero sem rede. A câmera depende de permissão do dispositivo e do carregamento do leitor.

## Criar uma identidade própria

No rascunho, abra **Blocos** e use a alça ou as setas para organizar cinco seções opcionais. Confira a prévia, que omite seções vazias. Em **Documentos**, escolha Aurora ou Órbita e gere a prova em PDF. Uma nova edição preserva a composição gravada naquele rascunho.

O Tato acompanha a navegação. Use **Dançar com Tato** na vitrine ou no cartão do festival. A pausa geral e a preferência de movimento reduzido são respeitadas. Use o botão de ativação se quiser retomar as animações.

## Verificação técnica

A migração `batatacore_43` inclui as automações em `private_rooms` e os dias em `private_passes`. As presenças anteriores continuam no dia 1. A função da API tem permissão de atualização somente nas colunas necessárias. O catálogo público não recebe essas permissões. Em uma reversão de versão, mantenha as colunas e suspenda novas entradas do festival até reativar a API compatível.

O servidor de testes em `tools/a11y.mjs` aceita `BC_PRIVATE_TEST=1` e `BC_GATE_FAILURE=1` para provocar uma única falha de sincronização nos dados descartáveis locais. Deixe esses parâmetros fora da produção.
