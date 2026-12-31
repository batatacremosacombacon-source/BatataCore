# BatataCore 4.1 · Guia do organizador

Use o [painel exclusivo](https://batata-core.vercel.app/#painel) com a conta autorizada. A demonstração pública continua descartável. O painel guarda o trabalho privado. Inscrições públicas, propostas e pagamentos reais continuam bloqueados.

## Montar e preparar uma edição

1. Escolha **Criar com Tato**. Selecione oficina, palestra, encontro cultural ou de comunidade. Dê um nome à atividade e revise as sugestões de horário, duração, lotação e preço. Você pode deixar data e endereço para depois.
2. Clique em **Revisar no editor**. O Tato prepara uma sugestão de programação, capa, cores, sigla e documentos. Ajuste as informações antes de clicar em **Salvar rascunho**. O guia usa regras locais. Não envia sua conversa a serviços de IA.
3. Em **Documentos**, escolha a textura da página e personalize separadamente o ingresso e o certificado. Os modelos são Essencial, Festival e Atlas. A sigla substitui o logo da organização na edição. Os demais textos opcionais herdam os padrões da organização quando disponíveis. Ative a emissão de certificado em Informações.
4. Em **Organizar setores**, arraste um setor para um dos 12 espaços. Também é possível tocar ou usar Tab e Enter para escolher primeiro a origem e depois o destino. Se o destino estiver ocupado, os setores trocam de posição. São permitidas até seis modalidades. O palco pode ficar em cima ou embaixo. A numeração dos lugares é independente da posição do setor.
5. Na preparação, confira as dicas do Tato, escolha uma modalidade e baixe o ingresso ou certificado de teste. A emissão de um certificado da edição privada exige confirmação de presença. Todos os documentos de ensaio são identificados e não têm validade externa.
6. Abra a edição privada para testar o percurso completo. Ela mantém sua própria cópia do rascunho. Editar o rascunho inicia nova revisão e reinicia a lista de preparação. O botão para abrir a mesma revisão retoma a respectiva sala.

## Agenda e avisos

O calendário considera o horário de Brasília. Cada edição privada e cada rascunho datado aparecem uma vez por revisão. Selecione um dia ou o mês inteiro e use **Baixar .ics** para importar uma cópia no calendário de sua preferência. As alterações posteriores exigem nova exportação. **Preparação** também mostra rascunhos sem data.

**Avisos** reúne os três itens mais recentes de cada edição e a contagem total de não lidos. Abra a sala correspondente para consultar todo o histórico e marcar a leitura. Use **Atualizar** para rever mudanças de outra janela. As notificações ficam dentro da plataforma.

## Resultado financeiro

Em uma edição, abra **Resultado**. Informe espaço, equipe, divulgação, outros custos fixos, custo unitário por confirmado e tarifa percentual sobre a receita. Use o controle de ocupação para comparar cenários. **Salvar despesas** grava os valores e a meta apenas nessa edição. O orçamento também pode ser ajustado após o encerramento.

- O realizado na simulação soma somente inscrições confirmadas após desconto. Cancelamentos, fila e pagamentos pendentes ficam de fora.
- A projeção arredonda a meta de cada lote para uma quantidade inteira e preserva todas as confirmações. Usa primeiro as pendências pelo preço reservado e completa a meta pelo preço de tabela.
- O resultado desconta despesas fixas, variáveis e tarifa sobre o total. A margem compara o resultado com a receita. Sem receita, a margem fica indefinida.
- O relatório CSV inclui as premissas e os totais por modalidade, sem nomes de participantes. Nenhuma estimativa dispara cobranças ou repasses.

## Operação técnica

Aplique `batatacore_41` após `batatacore_40`. A nova coluna `budget` em `batata.private_rooms` é independente dos dados do evento. Valores monetários usam centavos, tarifas usam centésimos de ponto percentual e a meta usa porcentagem inteira. A API confere proprietário e revisão na mesma transação de atualização da sala. Os detalhes de identidade e posição viajam nos dados do rascunho. Mantenha `BC_EVENT_RELEASE` ausente.

Execute `npm test` e `npm run build`. Com `BC_RENDER_TEST=1` e pdftoppm disponível, os testes verificam os QR de documentos renderizados. Para validar o texto dos PDFs, também habilite `BC_PDF_TEXT=1` com Python e pypdf. O leitor de câmera tenta primeiro o quadro completo, depois recortes da região do ingresso e do centro da câmera. A validação final continua no servidor.
