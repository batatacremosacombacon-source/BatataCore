# BatataCore 4.0 · Guia de uso privado

A operação continua restrita ao proprietário fixado no banco. Mantenha `BC_EVENT_RELEASE` ausente. A agenda, as cobranças e as inscrições públicas permanecem fechadas. A [demonstração](https://batata-core.vercel.app/#demo) usa dados fictícios que somem ao sair.

## Primeira edição

1. Entre na [área privada](https://batata-core.vercel.app/#painel) com o e-mail autorizado. Use **Primeiro acesso** caso ainda precise definir a senha.
2. Abra **Operação privada** e clique em **Criar oficina de exemplo**. Esse botão salva uma nova edição. Para retomar a mesma, abra uma edição recente.
3. Escolha um nome fictício, uma modalidade e um lugar. Na modalidade com kit, experimente o cupom `ARTE10`. Na carteira, simule o pagamento para liberar o PDF.
4. Confira o setor, o número e a entrada no PDF. Leia o QR na portaria da mesma edição ou selecione o nome para preencher o código. Verifique a identidade antes de confirmar a entrada.
5. Na modalidade gratuita, ocupe todas as cadeiras e crie uma reserva na fila. Cancele uma reserva confirmada sem presença. A primeira pessoa da fila da modalidade assume o lugar.
6. Depois de resolver pagamentos pendentes, encerre a edição na portaria. A avaliação fica disponível nos ingressos com presença. O encerramento bloqueia novas reservas.

A central soma edições abertas. As edições recentes também mostram as encerradas. Para conferir mudanças feitas em outra janela, use **Atualizar sala**. O servidor rejeita alterações feitas com uma revisão antiga.

## Montar uma edição própria

No painel, abra **Novo rascunho**. No celular, expanda **Ferramentas**. Preencha data e horário de Brasília, local, categoria e descrição. Em cada modalidade, defina o preço de simulação, vagas, cor, setor, entrada e lugares por fileira. Use **Livres** para entrada geral. Uma modalidade numerada corresponde a um setor exclusivo com 2 a 12 cadeiras por fileira. A última fileira pode ser parcial. A disposição é em grade.

Confira as prévias **Página**, **Ingresso** e **Mapa**. Uma cadeira escolhida no mapa da prévia aparece na prévia do ingresso. A escolha não reserva lugares. O PDF de ensaio do rascunho usa a primeira modalidade. Para conferir cada ingresso com o lugar efetivo, salve e abra a edição privada. Alterações posteriores no rascunho preservam a cópia já aberta.

## Tato e aplicativo

Use **Falar com Tato** e pergunte pelo próximo passo, pela ocupação ou pela portaria. O guia do painel e da sala usa regras e totais da tela no navegador. Seus atalhos apenas navegam. Fechar o diálogo limpa a conversa.

Escolha **Instalar aplicativo** no painel ou no rodapé. A instalação depende do sistema e do navegador. O atalho abre o painel. A operação exige conexão. O service worker guarda apenas o aviso offline, sua folha de estilos e o ícone de 192 pixels. Guarde PDFs baixados em dispositivo protegido.

## Implantação e validação

- Aplique `batatacore_40` depois da 3.9. O campo `seat` é opcional. Uma restrição única parcial cobre lugares confirmados e pendentes por sala e modalidade. Salas anteriores seguem com entrada livre.
- A operação privada usa `admin/private`. A publicação comercial de modalidades numeradas permanece bloqueada. Antes do lançamento, implemente a reserva no fluxo público e valide expiração de pagamento, desistência e estorno.
- Rode `npm test` e `npm run build`. Para verificar a leitura real do QR renderizado, configure `BC_RENDER_TEST=1` com `pdftoppm` instalado. Para verificar também o texto do PDF, use `BC_PDF_TEXT=1` com Python e pypdf.
- `node tools/icons40.mjs` recria os ícones. O código do aplicativo está em `web/sw.js` e `web/instalar.js`.
- Para retornar à API 3.9, preserve a coluna e o índice e suspenda alterações nas edições numeradas até restaurar a versão 4.0. A versão anterior desconhece a ocupação de lugares.
