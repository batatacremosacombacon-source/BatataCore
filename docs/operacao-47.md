# BatataCore 4.7 · Guia de ensaio

## Simular um evento em poucos minutos

Abra o [simulador do organizador](https://batata-core.vercel.app/#painel/simulador) com o e-mail autorizado. Se ainda não definiu uma senha, clique em Primeiro acesso e confirme o link recebido. No painel, o atalho é **Simular meu evento**.

1. **Evento** — escolha o nome, a organização, a data e a hora de Brasília, a duração, as vagas, o local e a cidade. Escolha uma das nove capas. A prévia acompanha as mudanças. Marque a opção de certificado para testar o documento.
2. **Cronograma** — ajuste os títulos, os minutos e os responsáveis. Adicione pausas como atividades e use Subir ou Descer para mudar a ordem. O início de cada atividade é o fim da anterior. Ajustar última duração completa o tempo restante. A versão atual permite até 48 blocos sequenciais em um evento de até 24 horas.
3. **Inscrições** — use um nome fictício e gere o ingresso. Repita para mais participantes dentro da lotação. Cada inscrição recebe um QR exclusivo. Salve o PNG ou o PDF antes de sair. As configurações do evento ficam travadas após o primeiro ingresso.
4. **Scanner QR** — em um aparelho, clique em Ler QR deste ingresso. Essa opção decodifica a imagem de verdade. Outra opção é carregar uma foto do QR ou usar a câmera para ler a imagem em uma segunda tela. Há também entrada manual do código SIM. Confira o nome e escolha Confirmar entrada ou Cancelar leitura. Repita a leitura para conferir o bloqueio.
5. **Certificados** — antes da entrada, a aba indica que falta a presença. Depois do check-in, escolha o participante e baixe o PDF de exemplo. Se a emissão estiver desligada, apenas a presença é registrada.
6. **Resultado** — compare vagas reservadas, presenças, bloqueios e certificados disponíveis. Encerre ou recomece para descartar os dados.

O ensaio precisa de conexão para gerar os arquivos. A API do proprietário recebe os dados fictícios para renderizar documentos marcados como demonstração. A lista e a avaliação da entrada são locais. Sair, navegar para outra área ou atualizar o navegador descarta a sessão. Um PDF baixado permanece no aparelho, mas o código não funciona fora daquela sessão. Não há envio de e-mail, pagamento, publicação nem gravação na operação privada.

## Edições salvas e central de inteligência

Para guardar uma experiência, abra **Operação privada**. As edições salvas alimentam a **Central de inteligência**. O filtro permite comparar todas, abertas ou encerradas. A ocupação divide as confirmações pela capacidade total. A taxa de presença considera somente edições iniciadas ou encerradas. A central mostra a receita simulada e recomenda ações conforme a fila, a proximidade do evento, os avisos e a ocupação. Use Atualizar no menu para consultar os dados mais recentes.

## BatataPass

No [BatataPass](https://batata-core.vercel.app/#painel/passaporte), vincule um ingresso da carteira privada e registre a presença na edição. A simulação descartável não concede pontos.

- **Mapa** — escolha a UF ou a cidade para ver os eventos daquele lugar. Termine o nome da cidade com a sigla, como Recife, PE. Os locais sem sigla reconhecida ficam em Sem UF. Os contornos estaduais são uma adaptação local da [malha simplificada do IBGE](https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR?formato=application/vnd.geo+json&intrarregiao=UF&qualidade=minima). Não há geocodificação externa de participantes.
- **Níveis do Tato** — uma presença vale dez pontos. Cada cidade diferente, memória e certificado acrescenta cinco. Os cinco níveis começam em 0, 10, 35, 75 e 150 pontos. O total acompanha as presenças vinculadas.
- **Coleções** — eventos visitados são agrupados por categoria. Três visitas completam uma série.
- **Retrospectiva** — escolha o ano do evento, no horário de Brasília, e avance por cinco cenas. A reprodução automática fica disponível com as animações ativadas.

## Implantação

Use o banco da 4.6 com a mesma lista de acesso. Mantenha a publicação comercial desativada. O simulador usa POST /api/v1/admin/private/simulator para provas gráficas. Não há migração. Para voltar à versão anterior basta retornar o deployment. O servidor local de testes BC_PRIVATE_TEST=1 usa uma base em memória.
