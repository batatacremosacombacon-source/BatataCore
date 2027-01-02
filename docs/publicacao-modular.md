# Verificação e publicação da arquitetura modular

A aplicação continua em uso exclusivo. Esta revisão aproveita as tabelas, os índices únicos e os bloqueios já instalados na 4.7. A publicação do código e a abertura de inscrições são decisões separadas.

## Teste privado

Com Node 24, instale as dependências com `npm ci`.

| Comando | Verificação |
| --- | --- |
| `npm run test:core` | Compra, lotação, presença, certificado, privacidade do Tato e limites entre módulos |
| `npm run verify` | Suíte isolada em memória, sem herdar credenciais da aplicação, seguida do build de `dist` |
| `npm run test:browser` | Chrome em perfil temporário, largura de 390 px, evento fictício em memória, inscrição, Tato, queda de rede e limpeza da carteira. Para Edge, use `BC_BROWSER=msedge` |
| `npm test` com `BC_RENDER_TEST=1` | Inclui renderização dos ingressos com Poppler e leitura dos códigos |
| `node tests/postgres.mjs` | Corrida por vagas, promoção e leitura concorrente do QR. Exige `BC_TEST_DATABASE_URL` de um banco vazio `batatacore_test` em `127.0.0.1`. Descarte o banco ao terminar |

## Ambientes e acesso

- **Local**. O comando `npm run demo` usa o banco de demonstração. A chave temporária da portaria muda a cada reinício. Use apenas dados fictícios.
- **Preview**. A função lê somente `BC_SANDBOX_DATABASE_URL` e `BC_SANDBOX_DATABASE_CA` para dados de teste. Sem URL, a vitrine usa exemplos fixos. Login, compras, envio e IA externa ficam desativados. Testar o painel e os fluxos de escrita localmente.
- **Production**. Restrinja os valores reais de conexão, autenticação, meios de pagamento e assinatura ao ambiente Production na Vercel. Configure `BC_PUBLIC_ORIGIN` com a origem HTTPS canônica. Se uma variável já estiver marcada para todos os ambientes, reveja seu escopo no painel da Vercel. O código não muda as permissões do projeto.
- **Operação exclusiva**. Preserve a lista de proprietários e mantenha `BC_EVENT_RELEASE` ausente. O painel privado continua separado. Ensaios, credenciais de equipe e cartões do simulador são rejeitados pela portaria real.

## Ingressos e certificados

Antes de um piloto real, cadastre `BC_ADMISSION_KEY` como segredo aleatório de 32 bytes codificado em 64 caracteres hexadecimais e igual em todas as instâncias Production. Guarde o valor no gerenciador de segredos. A operação real recusa a inicialização sem chave válida. A API ainda exige os pré-requisitos de publicação de cada evento.

Ao substituir uma chave ou atualizar a partir dos QRs antigos, a consulta pelo código privado continua disponível. O participante precisa abrir o ingresso online e baixar um novo PDF. Oriente a equipe a reemitir anexos antigos antes da abertura da portaria. Teste um ingresso atualizado em dois leitores. Apenas a primeira leitura deve ser aceita. Em caso de cancelamento, estorno ou presença já registrada, o servidor decide o resultado mesmo se uma cópia antiga ainda estiver visível no aparelho.

A carteira salva automaticamente ingressos reais confirmados ao emitir, consultar ou abrir a carteira. A cópia de entrada usa IndexedDB e contém QR, código assinado, identificação pública do evento e uma referência derivada do código de consulta. Os dados ficam acessíveis a quem usa o aparelho. O controle de exclusão também desativa novos salvamentos. O navegador pode liberar espaço, bloquear armazenamento ou ficar sem o Service Worker. Guarde o PDF como alternativa. Cancelamentos e presenças são refletidos na próxima consulta online. A expiração local usa o fim do evento mais duas horas e a limpeza ocorre ao consultar o armazenamento. O Service Worker mantém somente os arquivos estáticos da tela offline.

## Catálogo e deploy

A página inicial inclui exemplos estáticos. A rota `/eventos` exibe a agenda e `/evento/:id` oferece um link compartilhável com os metadados do evento. A API renderiza o HTML em horário de Brasília e só inclui dados estruturados de eventos públicos reais. Exemplos usam `noindex`. O teste em HTML não depende de robôs de redes sociais.

1. Valide a prévia da branch e confira o escopo das variáveis. No projeto conectado ao Git, confirme `main` como branch de produção.
2. Ao integrar na `main`, a [integração Git da Vercel](https://vercel.com/docs/git) dispara a publicação. O `vercel.json` define `npm run verify`. Apenas um resultado aprovado segue para o build.
3. Confira `/api/v1/config` com `exclusive` e `prelaunch` ativos, agenda de exemplos, painel restrito e ausência de formulários comerciais ativos.
4. Se uma versão publicada apresentar regressão, use [Instant Rollback](https://vercel.com/docs/instant-rollback) para restaurar a implantação anterior. Essa operação é manual e preserva o estado do banco. Ao reverter entre formatos de QR, suspenda as leituras até verificar a compatibilidade da portaria.
