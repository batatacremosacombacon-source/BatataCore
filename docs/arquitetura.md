# Arquitetura e contrato

Cada lado da arquitetura depende do núcleo da aplicação. A modelagem relacional fica no adaptador PostgreSQL. As regras de domínio independem do banco, de Fastify e do navegador.

```mermaid
flowchart LR
  WEB[Interface web] --> HTTP[Fastify e QR]
  HTTP --> USE[Casos de uso]
  USE --> RULES[Regras do domínio]
  USE --> PORT[Porta de persistência]
  PG[Repositório PostgreSQL] -. implementa .-> PORT
  PG --> DB[(PostgreSQL ou PGlite)]
```

- `src/server.js` conecta o ambiente, as organizações, o relógio, o banco e a API.
- `src/core/validacao.js` reúne os formatos comuns. As regras de lotação e presença ficam em `src/core/ingressos/portaria.js`.
- `src/core/eventos/servico.js` coordena os casos de uso. A porta `store` inclui consultas e a operação `atomic`, que entrega um repositório dentro de uma transação. É possível substituir o relógio e o repositório nos testes.
- `src/adapters/postgres` implementa consultas parametrizadas e transações para PostgreSQL e PGlite. No servidor externo, cada transação usa a mesma conexão até o COMMIT ou ROLLBACK.
- `src/adapters/http` valida o acesso do organizador, gera o QR, traduz erros e serve os arquivos públicos locais. A pasta web não contém chaves.
- `web` separa agenda, participante, painel, navegação e assistente. A agenda e os detalhes também têm rotas diretas em `/eventos` e `/evento/:id`. A consulta de ingressos e o envio de códigos usam corpo JSON para manter o segredo fora da URL.

## Limites dos módulos

| Módulo em `src/core` | Responsabilidade | Dependências externas na borda |
| --- | --- | --- |
| `eventos` | Edições, calendário, preparo, publicação, organizações e indicadores | Repositório de eventos, leitura do catálogo, imagens |
| `ingressos` | Reserva, fila, desistência, portaria, carteira e BatataPass | Transação, assinatura do QR e credenciais de conta |
| `certificados` | Elegibilidade e validação | Consulta de presença e geração de PDF |
| `pagamentos` | Lotes, cupons, autorização e conciliação Pix | `src/adapters/payments/mercado-pago.js` |
| `planos` | Orçamento comercial e preços | Valores recebidos do caso de uso |
| `assistente-tato` | Atalhos locais e bloqueio de dados sensíveis | `src/adapters/ai/assistant.js` |
| `ensaios` | Operação privada, automação e simulação | Tabelas privadas e documentos sem validade |

As portas são as dependências usadas pelas funções, como `store.atomic`, `clock`, `checkout` e `assistant`. A composição acontece em `api/index.js` e `src/server.js`. Uma troca de provedor que preserve o contrato exige adaptar a borda e sua configuração. O teste `tests/arquitetura.test.js` verifica a direção das dependências. Somente os módulos de `src/shared.js` são copiados para o site ou servidos localmente.

## Dados e concorrência

Uma organização tem muitos eventos. Uma inscrição pertence ao par organização e evento, validado por chave estrangeira composta. O número de vagas livres é calculado sobre inscrições confirmadas. A gravação e o cancelamento bloqueiam a linha do evento para serializar a disputa pela última vaga. Um índice parcial impede repetir um e-mail ativo no mesmo evento.

A lista de espera segue a data de criação com desempate por ID. A promoção reutiliza o mesmo código. O QR usa `BC3:S1` com o identificador da inscrição e um HMAC-SHA-256 vinculado à edição e ao ambiente. O servidor confere a assinatura antes da transação. O segredo para consultar ou cancelar continua separado do QR. Não publique fotos do ingresso. O check-in valida organização, evento, ingresso, janela de horário e presença anterior. A janela vai de duas horas antes do início a duas horas depois do término. Na mesma atualização condicional, um evento com certificado emite o código de validação após a presença. O código usa 128 bits do SHA-256 de um valor aleatório e do identificador da inscrição, no formato UUID da coluna com restrição de unicidade. Códigos anteriores continuam consultáveis. A consulta pública do certificado omite nome e e-mail.

## API v1

A base é `/api/v1`. As requisições com corpo aceitam JSON. Os erros contêm o campo `error`. As rotas administrativas exigem `Authorization: Bearer <credencial>`. Na Vercel o servidor confere o token de acesso no Supabase Auth e consulta o vínculo ativo em batata.memberships. O modo local usa chaves por organização. A interface nunca escolhe uma organização por ID na requisição.

| Método e rota | Entrada | Resultado |
| --- | --- | --- |
| GET /config | — | Indicador de demonstração |
| GET /events | — | Eventos publicados e futuros, disponibilidade e organizador |
| POST /events/:id/registrations | name, email, consent | 201 e ingresso confirmado com QR ou código de espera |
| POST /tickets/read | ticket | Situação atual, dados do evento e certificado quando existir |
| POST /tickets/cancel | ticket | Cancelamento e eventual promoção da fila |
| GET /certificates/:code | Código de validação | Evento, data, duração e organizador |
| POST /requests | name, email, type, size, consent | 201 e horário do pedido |
| POST /activate | email, password | Solicita confirmação para um convite pendente |
| POST /login | email, password | Token de acesso individual, sem token de renovação |
| POST /logout | Credencial individual | Encerra a sessão |
| GET /admin/requests | Equipe BatataCore | Últimas 100 propostas |
| GET /admin/events | Credencial do organizador | Eventos da organização, totais e presenças |
| POST /admin/events | title, category, startsAt, duration, venue, city, capacity, description, certificate | 201 e identificador do evento |
| GET /admin/events/:id/registrations | Chave do organizador | Participantes da organização naquele evento |
| POST /admin/events/:id/checkin | ticket com o código de entrada assinado completo | Nome e hora da entrada |

## Migração dos dados antigos

A fonte correta é a exportação da base em uso. O SQL do repositório legado descreve outra versão. Preserve o material bruto em armazenamento privado, valide o relatório de correspondências e confira a edição, a data e a organização de cada evento. Nunca deduza consentimento ou vínculo por semelhança textual. Não recadastre contatos como inscritos. Não replique as políticas públicas legadas.

Antes da transição, refaça a exportação se o serviço ainda receber inscrições. Confira as contagens, a importação aprovada e os controles de acesso no esquema privado. A migração de registros reais permanece separada da instalação do código.
