# BatataCore 4.9

Veja o [guia da operação privada 4.9](docs/operacao-49.md) para organizar as edições, personalizar a identidade, montar a escala de equipe, conferir entradas por posto e exportar relatórios. Aplique a migração `batatacore_49` antes de atualizar o servidor.

## Base da versão 4.8

## Evolução da arquitetura

A [arquitetura modular](docs/arquitetura.md) separa a portaria, as inscrições, o catálogo, os pagamentos, os ensaios e o Tato. Consulte o [roteiro de verificação e publicação](docs/publicacao-modular.md) antes de ativar vendas ou trocar a chave de assinatura. Esta revisão preserva o pré-lançamento e o esquema do banco.

## Operação privada da versão 4.7

Acesse o [guia do simulador, do BatataPass e da central de inteligência](docs/operacao-47.md). Esta versão usa o esquema da 4.6. O simulador gera arquivos de ensaio apenas para o proprietário e mantém a lista na aba atual. Não exige migração nem mudança de permissões.

## Base da versão 4.6

Veja o [guia do BatataPass e da operação privada](docs/operacao-46.md). Aplique a migração `batatacore_46` após a versão 4.5 e antes da nova API. Mantenha o modo exclusivo e a lista de acesso original.

## Base da versão 4.5

O [guia de operação 4.5](docs/operacao-45.md) reúne o ensaio com o Tato, a agenda por ingresso e os estudos comerciais privados. Aplique a migração `batatacore_45` após a 4.4 antes de atualizar o servidor. Preserve a lista de acesso e mantenha `BC_EVENT_RELEASE` ausente.

## Base da versão 4.4

Consulte o [guia da versão 4.4](docs/operacao-44.md) para testar a carteira, os convites, os crachás, a equipe, a virada de lote, os perfis, os figurinos do Tato e o acompanhamento ao vivo. Aplique a migração batatacore_44 após a 4.3 e antes de atualizar a API. Mantenha o modo exclusivo e preserve a ausência de BC_EVENT_RELEASE.

## Base da versão 4.3

O [guia da versão 4.3](docs/operacao-43.md) apresenta o Festival Sol de Dentro, o credenciamento por dia com fila local, as automações, o editor de blocos, o zoom e os novos ingressos. Aplique `batatacore_43` sobre a 4.2 antes de atualizar a API. Preserve o acesso exclusivo e `BC_EVENT_RELEASE` ausente.

## Base da versão 4.2

Consulte o [guia de operação 4.2](docs/operacao-42.md) e os [créditos dos vídeos](docs/midia-42.md). Aplique `batatacore_42` sobre a 4.1 antes de atualizar a API. O painel e as cópias de teste seguem exclusivos do proprietário. Mantenha `BC_EVENT_RELEASE` ausente.

## Base da versão 4.1

A [operação 4.1](docs/operacao-41.md) adiciona criação assistida pelo Tato, planta interativa, modelos de documentos por evento, acompanhamento da preparação, calendário, central de avisos e simulação de resultados por edição. O painel continua exclusivo do proprietário. Antes da API, aplique a migração `batatacore_41` sobre a 4.0. Mantenha `BC_EVENT_RELEASE` ausente.

## Base da versão 4.0

O [guia da versão 4.0](docs/operacao-40.md) explica como usar o Tato, preparar a sala, personalizar cada modalidade de ingresso e testar os setores numerados. Aplique a migração `batatacore_40` após a 3.9 e antes de atualizar a API. Preserve a configuração exclusiva.

## Base da versão 3.9

**Pré-lançamento com operação exclusiva.** Em [Área privada](https://batata-core.vercel.app/#painel) use o primeiro acesso do administrador original e abra **Operação privada**. A sala preserva edições e reservas, com pagamentos simulados e avisos dentro do painel. O [passeio público](https://batata-core.vercel.app/#demo) usa um cenário descartável no navegador.

Após a migração `batatacore_38`, aplique `batatacore_39` antes de subir a API. Verifique a identidade autorizada no banco e mantenha `BC_EVENT_RELEASE` ausente. Consulte o [guia de operação da 3.9](docs/operacao-39.md). Os recursos de propostas e inscrições públicas abaixo continuam fechados até a decisão de lançamento.

## Base da versão 3.8

**Pré-lançamento.** O visitante pode fazer um [ensaio de portaria](https://batata-core.vercel.app/#ensaio) e calcular uma estimativa sem solicitar proposta. O painel guarda edições privadas, registra ensaios e produz um PDF sem validade. A administração central acompanha entrevistas sem campos de contato.

Aplique a migração `batatacore_38` depois da 3.7 e antes de implantar a API. Mantenha `BC_EVENT_RELEASE` ausente. A [operação da 3.8](docs/operacao-38.md) descreve o primeiro piloto, os limites dos serviços e a futura abertura manual. As seções sobre inscrições e propostas abaixo descrevem o funcionamento após a liberação. O acesso por e-mail já funciona em pré-lançamento.

## Recursos anteriores

A versão 3.7 adiciona calendário mensal, avisos, conquistas, lotes com preços e datas, cupons e o painel de vendas da organização. Aplique a migração `batatacore_37` antes da API. Consulte o [roteiro de homologação e ativação](docs/ativacao-37.md) para Pix e Google. Uma vez liberado o lançamento, a inscrição gratuita funciona sem o provedor de pagamentos.

## Acesso e atendimento

Quem participa informa nome e e-mail sem criar uma conta. A carteira opcional usa código de uso único. Quem organiza pode pedir uma proposta antes de se cadastrar. O painel de cada organização exige uma conta individual liberada e confirmada.

Na conta da equipe BatataCore, abra **Propostas recebidas**, registre o valor combinado em reais e a etapa. Após conferir o e-mail do responsável, escolha **Fechada → Salvar etapa → Criar espaço para esta organização**. O sistema cria o espaço e libera aquele e-mail sem enviar uma mensagem. Oriente o responsável a usar **Painel → Primeiro acesso**. Cada e-mail pertence a uma única organização. Mudar a etapa comercial depois da ativação mantém o acesso. O total acordado considera as propostas fechadas entre os 100 pedidos mais recentes. O **Financeiro** consolida todas as propostas e permite registrar recebimentos externos após conferência.

## Contas, equipes e organizações

Aplique a migração `batatacore_36` antes de publicar a versão. Os acessos já existentes mantêm a função de administrador.

- Em [Criar conta](https://batata-core.vercel.app/#conta/criar), confirme o e-mail com o código de oito dígitos. Quem já usava a carteira pode entrar pelo mesmo e-mail. A foto, a cidade, os interesses e a preferência por lembretes são privados. O lembrete pode ser alterado em cada inscrição.
- Em **Minha conta → Cadastrar organização**, envie a solicitação. Confira a decisão nessa tela. Na administração central, entre com senha no **Painel → Novas organizações** e confira a legitimidade do pedido. Aprovar cria o espaço e vincula o e-mail confirmado. Recusar permite revisar e reenviar.
- Em **Equipe**, libere o e-mail do integrante. Avise a pessoa diretamente, pois o sistema não dispara convite. Ela acessa **Minha conta → Abrir painel** com o mesmo e-mail. A administração central exige senha. Cada e-mail está vinculado a no máximo uma equipe. Uma suspensão mantém esse vínculo.
- O administrador gerencia equipe, marca e eventos da organização. O produtor cria e edita eventos e acompanha indicadores. A recepção confere as inscrições e marca presença sem acesso aos e-mails. A API verifica o vínculo em cada operação.
- Compartilhe a página `#organizacao/<slug>`. Quem segue a organização vê as próximas datas públicas na conta.
- O [simulador de propostas](docs/pix-36.md) da versão 3.6 continua separado da integração de pagamentos da 3.7.

## Documentos, lembretes e pesquisa

No painel, **Personalizar marca e documentos** permite editar a marca, a paleta, o modelo e os textos do ingresso e do certificado com prévia ilustrativa. Os dados oficiais de presença e o QR ficam sob o controle do sistema. O modelo dos documentos fica fixo no check-in. O certificado PDF usa o endereço público de validação do BatataCore.

O lembrete é opcional para inscrições com mais de 24 horas de antecedência. O remetente agendado prioriza acessos e alterações, respeita o limite de cada lote e só assume lembretes de vagas confirmadas sem presença, nas últimas 24 horas. Não envia outro aviso nas duas horas seguintes a uma mensagem da inscrição. O participante pode desativá-lo no ingresso antes do envio. Os prazos dependem da disponibilidade e da cota do remetente.

Após o encerramento, quem teve a presença registrada pode abrir o ingresso para avaliar o encontro uma vez. **Ver métricas** mostra médias, intenção de retorno e até 50 comentários, sem trazer nome ou e-mail da inscrição. A resposta continua vinculada ao registro no banco para evitar duplicidade.

Aplique a migração aditiva `batatacore_35` antes de implantar a API em uma instalação da versão 3.4. Confira os cenários de validação em tests/experiencia.test.js.

## Carteira do participante

Em **Minha carteira**, peça o código com o mesmo e-mail usado para se inscrever. O remetente agendado entrega um código de oito dígitos. O prazo de 15 minutos começa na emissão. São permitidas cinco tentativas por código. O acesso vale por oito horas e pode ser encerrado em **Sair**. O perfil da carteira é independente do painel e editar o nome não altera ingressos ou certificados emitidos. A carteira reúne inscrições anteriores e novas pelo e-mail confirmado. Os avisos começam na versão 3.4.

Aplique a migração `batatacore_34` antes de publicar a API. O envio usa o mesmo serviço dos ingressos. Para testar em privado, execute `npm run test:a11y` e abra [a carteira simulada](http://127.0.0.1:3418/ensaio-carteira). O simulador só existe no servidor local. Ele não envia e-mails.

## Planos para organizadores

Em **Planos**, escolha o número de edições e indique se quer apoio. **Encontro** contempla uma edição. **Série** agrupa a proposta para várias datas com inscrições independentes. **Parceria** prevê uma conversa sobre a operação. O formulário encaminha plano e frequência ao painel comercial. O simulador e a API usam a mesma tabela em `web/precos.js`. A estimativa fica registrada na solicitação e o valor final é negociado, sem cobrança automática ou assinatura. Consulte [o plano comercial](docs/comercial-35.md).

## Experiência interativa

A página inicial segue a preferência de movimento do aparelho até que a pessoa use **Ativar animações** ou **Pausar animações**. A escolha fica no navegador. Toque no mascote para cumprimentá-lo. Em **Como funciona**, simule a impressão do ingresso e o check-in sem criar registros.

## Personalização e modalidades

Em **Painel → Novo evento**, informe a programação e o endereço, escolha uma das seis paletas e confira a prévia. O editor aceita JPG, PNG ou WebP de até 6 MB. O editor pode recortar pelo centro ou manter a arte completa em fundo branco. A imagem 16:9 é convertida para JPEG e regravada pela API sem metadados. A arte só é enviada ao salvar. A capa é pública durante o período de inscrições. Use imagens autorizadas.

Crie de uma a seis modalidades gratuitas. Nome, descrição opcional e vagas são definidos por modalidade. Os detalhes podem indicar um documento a conferir na recepção. O sistema não valida essa condição automaticamente. Cada e-mail só pode ter uma inscrição ativa por evento. As vagas são somadas, as filas são independentes e a posição da fila pode ser consultada com o código. Uma desistência ou um aumento de vagas promove participantes da mesma modalidade por ordem de inscrição. Nomes com inscrições ativas e vagas já ocupadas são protegidos na edição.

O ingresso e a confirmação por e-mail informam a modalidade. **Salvar na agenda** cria um arquivo ICS sem dados pessoais ou código. Importe novamente se o horário mudar. **Ver mapa** abre uma pesquisa pelo endereço informado. No painel, **Ver métricas** exibe o movimento dos últimos 7 ou 30 dias no horário de Brasília. O CSV inclui o histórico por dia e totais por modalidade, sem dados pessoais. A lista de recepção permite filtrar por nome, e-mail, modalidade e situação.

**Testes locais** • Em `npm run test:a11y`, abra [o teste de recorte](http://127.0.0.1:3418/verificar-capa) para validar o tratamento de imagens no navegador sem selecionar arquivos externos.

## Do painel à portaria

Entre em **Painel → Primeiro acesso** com o e-mail convidado e confirme o cadastro. Em **Novo evento**, confira o horário de Brasília, o local, a capacidade, a capa e a opção de certificado. **Publicar na agenda** abre as inscrições gratuitas imediatamente. Compartilhe o link da página do evento.

A inscrição confirmada libera o botão **Baixar ingresso em PDF**. O código pessoal permite consultar o ingresso em **Meu ingresso**. A fila de espera só libera o PDF quando a vaga é confirmada. O QR contém uma assinatura exclusiva da portaria. Guarde o código de consulta em sigilo. Na recepção, use a câmera ou cole o código de entrada completo com o prefixo `BC3:S1.` no painel conectado à internet. A API verifica cancelamentos e recusa presença duplicada.

A confirmação por e-mail envia o código e o QR quando há vaga. O PDF é gerado sob demanda por `POST /api/v1/tickets/pdf`, sem gravar arquivos no servidor. Para testar sem abrir inscrições reais, use `npm run demo` com dados fictícios. Com o Poppler instalado, defina `BC_RENDER_TEST=1` ao executar `npm test` para renderizar o PDF e usar o QR lido no teste da portaria.

## Marca e movimento

A seção **Sobre** permite baixar as reações em GIF e a marca em SVG. O site respeita a preferência de redução de movimento. Execute `npm run marca` para reconstruir os desenhos vetoriais, animações e recursos do PDF. As fontes Fredoka e Nunito Sans têm suas licenças em `docs` e `src/adapters/pdf`.

Aplicação para encontrar eventos, reservar uma vaga, controlar presença e emitir certificados. A mesma origem HTTP entrega a interface e a API. Interface em português, horários de Brasília e inscrições gratuitas.

## Implantação na Vercel

O build copia apenas a interface, fontes e leitor de QR para `dist`. A função `api/index.js` recebe `/api/v1/*` e usa o pool transacional do PostgreSQL. Use Node.js 24. As páginas de exemplo são ilustrativas e não aceitam inscrições. A prévia só acessa a configuração e a agenda.

1. Em uma base vazia, crie os papéis `batata_api` e `batata_catalog` com NOINHERIT, sem privilégios administrativos, e execute `db/001.sql` e as migrações de `supabase/migrations` em ordem cronológica como proprietário. Configure LOGIN com credenciais diferentes no gerenciador de segredos. Não execute `db/demo.sql` no servidor.
2. Configure `BC_DATABASE_URL` como variável sensível separada por ambiente. Use o pool transacional com TLS verificado, o papel batata_api para produção e batata_catalog para a prévia. Configure `BC_DATABASE_CA` com o PEM completo do certificado raiz fornecido pelo Supabase. Configure `BC_SUPABASE_URL`, `BC_SUPABASE_PUBLISHABLE_KEY` e `BC_PUBLIC_ORIGIN` no projeto. A URL de produção deve usar HTTPS sem barra final.
3. Ative confirmação de e-mail no Supabase Auth e permita o retorno ao painel no domínio da aplicação. A equipe cadastra o e-mail em letras minúsculas em `batata.memberships` com o identificador da organização. Apenas a organização de slug `batatacore` vê as propostas da plataforma.
4. Use **Painel → Primeiro acesso** e confirme o e-mail. A API valida a conta no Supabase e associa o identificador do usuário ao convite. Para revogar o acesso, altere `enabled` para false. A sessão fica em memória na aba e expira conforme o Supabase Auth.
5. Antes de publicar, confira o catálogo, os arquivos estáticos e o bloqueio de acesso da prévia. A versão anterior permanece no histórico do Git. Não restaure permissões de leitura pública de dados pessoais.

## Rodar uma demonstração

Use Node.js 24 com npm. Na raiz, execute os comandos abaixo.

```sh
npm ci
npm run demo
```

Abra [a página inicial](http://127.0.0.1:3417). Se as dependências já estiverem disponíveis, basta `node src/server.js --demo`. O servidor de demonstração escuta apenas em 127.0.0.1 e ignora qualquer banco externo. O PostgreSQL embarcado usa PGlite. Os dados persistem no diretório pessoal, em `.batatacore/demo-v3/pg`. Use somente dados fictícios.

O primeiro início gera duas chaves locais em `.batatacore/demo-v3/organizadores.json`, fora do repositório. Mantenha o arquivo privado. A chave de `estudio` gerencia Conexão Criativa e Café com Código. A de `coletivo` gerencia Design na Prática.

1. Selecione um evento e preencha o nome e o e-mail de teste. Guarde o código privado do ingresso. O site não envia e-mail.
2. Abra [o painel](http://127.0.0.1:3417/#painel) em outra aba e use a chave da organização correspondente. Em **Lista e check-in**, leia o QR pela câmera ou cole o código. Confirme a entrada.
3. Em **Meu ingresso**, consulte o código novamente. Se o evento oferecer certificado, imprima-o e confira a validação. Os certificados dos exemplos são ilustrativos.
4. Para testar a fila, publique uma atividade de uma vaga, inscreva duas pessoas e cancele a primeira inscrição. Consulte o código da segunda. Eventos criados manualmente respeitam a janela de check-in. Os três exemplos permitem ensaio a qualquer hora.

## Verificações

- `npm test` roda os cenários de domínio, API, QR Code e assistente em memória.
- `npm run test:a11y` abre um servidor local independente. Acesse [o verificador](http://127.0.0.1:3418/verificar). O relatório do axe-core aparece no topo de cada tela. Teste também teclado, leitor de tela, câmera e dispositivos físicos.
- `node tests/postgres.mjs` requer `BC_TEST_DATABASE_URL` para um banco vazio, descartável, em 127.0.0.1 com o nome batatacore_test. Verifica solicitações simultâneas, ordem da fila e check-in único.
- `npm run revisar -- <caminho-privado-para-snapshot.json>` produz um relatório local ao lado do snapshot do sistema anterior. O relatório contém identificadores privados. Nenhum cadastro é importado ou transmitido pela ferramenta.
- Os três vídeos MP4 em `web/filmes` são chamadas animadas, silenciosas e originais de 12 segundos. Para renderizá-las novamente, use Python 3 com Pillow e imageio-ffmpeg em `tools/filmes.py`. Se necessário, indique um arquivo de fonte de sua escolha em `BATATA_FONT`. A interface contém uma transcrição textual para cada vídeo.

## Usar um PostgreSQL externo

A aplicação precisa de um servidor Node.js. Publicar somente a pasta web não disponibiliza as rotas da API. A demonstração local e o ambiente remoto são independentes. Faça um ensaio antes de migrar qualquer dado.

1. Crie um PostgreSQL de homologação vazio. Providencie a conexão protegida do servidor, sem gravar dados de acesso no projeto. Configure as variáveis do ambiente do processo conforme `.env.example`. O Node não carrega esse arquivo automaticamente.
2. Execute `npm run migrate` com a conexão de migração em `DATABASE_URL`. A operação utiliza apenas o esquema batata e não carrega os exemplos.
3. Cadastre cada organização com um slug único. Exemplo para ambiente de teste
   ```sql
   INSERT INTO batata.organizations (slug, name)
   VALUES ('minha-escola', 'Escola de exemplo');
   ```
4. Se usar um papel de execução separado, conceda apenas USAGE no esquema batata, SELECT em organizations, SELECT e INSERT em events e requests, SELECT, INSERT e UPDATE em registrations e permissão para o bloqueio FOR UPDATE de events. Exclua o esquema batata da API pública automática. Não exponha a conexão ao navegador.
5. Configure `BC_ORGANIZERS` como objeto JSON que associa cada slug à sua chave secreta aleatória e exclusiva de pelo menos 32 caracteres. Configure `PUBLIC_ORIGIN` com a origem HTTPS, sem barra final. Defina `PORT` conforme a hospedagem. Inicie com `npm start`.
6. Teste duas organizações independentes, o acesso pelo celular e a restauração em um ambiente isolado. Confira o fluxo de contato, o texto de privacidade, o suporte ao participante e a gestão de chaves antes de abrir o serviço ao público.

## Operação das versões 3.1 a 3.3

O comando local de migração executa a base e os incrementos em ordem. Em projetos existentes, aplique apenas as migrações pendentes antes de atualizar a API. Instalações 3.2 precisam de `batatacore_33` e `batatacore_33_catalog`. O site mostra atividades ilustrativas quando não há eventos reais disponíveis.

O organizador pode recuperar a senha, editar, ampliar a capacidade e cancelar eventos futuros sem presenças. A fila mantém a ordem de chegada. A equipe BatataCore acompanha as etapas das propostas e a conversão dos 100 pedidos mais recentes. Os indicadores agregam os eventos da organização, exceto os cancelados.

O assistente próprio classifica intenções com TF-IDF e vizinhos mais próximos, no navegador. O modo externo permanece desligado. Antes de ativá-lo, atualize o aviso de privacidade e o consentimento. O adaptador opcional usa o modelo `nvidia/nemotron-3.5-lightning-free` via Vercel AI Gateway e a identidade OIDC da função. A interface mantém até quatro mensagens de contexto, oferece limpeza da conversa e permite optar pelo guia local. Somente perguntas e fichas públicas dos eventos são usadas. Se o provedor falhar, o guia local continua disponível.

Leia o [roteiro de operação do piloto](docs/piloto.md) antes de receber uma turma. A operação de e-mail exige um remetente ativo. O modo local não envia mensagens.

A base anterior e seus backups contêm informações privadas. Não devem entrar nesta árvore nem ser usados como dados de demonstração. Consulte [a estrutura da aplicação e o contrato da API](docs/arquitetura.md).
