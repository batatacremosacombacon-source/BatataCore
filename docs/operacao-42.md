# BatataCore 4.2 · Guia do organizador

Acesse [Área privada](https://batata-core.vercel.app/#painel) com a conta reservada. Se precisar criar a primeira senha, escolha **Primeiro acesso**. A vitrine tem seis exemplos e a demonstração segue descartável. A operação persistente é exclusiva do proprietário.

## Roteiro de ensaio

1. Em **Abrir operação privada**, crie uma cópia de **Noite de telescópios** (36 vagas), **Cinema na maré** (80) ou **Luzes na orla** (240). Cada clique cria um rascunho e uma edição, com data sugerida para duas, três ou quatro semanas depois às 19h de Brasília. Use nomes fictícios. Reabra a edição existente para continuar o mesmo teste.
2. Em **Mapa**, selecione um setor. Em **Evento**, escolha a modalidade e um lugar. Cada ingresso ocupa um lugar individual. As mesas e camarotes agrupam os lugares. Para uma reserva paga, simule o pagamento em **Ingressos**. O ingresso privado tem QR e pode ser lido na portaria da própria edição.
3. Em **Tarefas**, crie, edite, conclua ou reabra até 60 itens por edição. Escolha o prazo em horário de Brasília e a antecedência. O painel reúne as pendências. O indicador é recalculado a cada 30 segundos enquanto a tela está aberta. Use **Atualizar sala** para trazer mudanças feitas em outra janela. Os lembretes são internos, sem e-mail, push ou agenda externa.
4. Em **Simulador**, altere procura, comparecimento, filas e tempo de atendimento. A procura é um percentual da capacidade do setor ou evento. A previsão assume chegadas simultâneas na abertura, filas equilibradas e serviço contínuo. Os dados da edição permanecem intactos.
5. Em **Resultado**, salve os custos. No painel, **Comparar edições** mostra receita confirmada após descontos, despesas, saldo e ocupação, com filtro de situação. As barras representam a magnitude da métrica. Saldos negativos aparecem com sinal e cor própria. Os valores são simulados.
6. Em **Conquistas**, Tato mostra as seis metas e o que falta para cada uma. Os selos refletem a situação atual, inclusive se houver cancelamento ou reabertura de tarefa.
7. Depois de conferir a portaria, encerre somente uma edição de teste que já terminou. Em **Indicadores**, baixe o relatório executivo de uma página. Ele resume a edição no momento da geração, sem nomes de participantes, códigos de ingresso, texto de tarefas ou mensagens. Uma nova exportação incorpora avaliações e custos registrados depois do encerramento.

## Personalização

No rascunho, escolha o número de lugares por grupo em **Ingressos**. Em **Documentos**, altere a ordem do participante e do evento, o alinhamento e o lado do QR no certificado. As posições são pré-definidas para evitar colisões. Confira a prévia e as provas em PDF antes de abrir uma nova edição. Edições já abertas preservam o modelo anterior.

Em **Organizar setores**, marque corredores e áreas acessíveis em células livres. Para uma vaga efetivamente reservável, configure uma modalidade de fileiras acessíveis. A planta é esquemática. Valide a circulação no local antes de um evento real.

**Aparência** fica no menu de ferramentas e no rodapé. Tema claro, escuro ou automático e tamanho de texto são locais ao navegador. Alto contraste prevalece sobre o tema e a pausa das animações vale também para as reações do Tato.

## Atualização

Aplique `batatacore_42` depois de `batatacore_41` e antes da API 4.2. A migração acrescenta `tasks` à edição privada. Preserve `BC_EVENT_RELEASE` ausente. Na reversão da aplicação, mantenha a coluna para preservar as tarefas. Confira o [registro das mídias](midia-42.md).
