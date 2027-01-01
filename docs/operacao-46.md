# BatataCore 4.6 · BatataPass privado

## Primeiro ensaio

1. No [painel](https://batata-core.vercel.app/#painel), use Primeiro acesso se ainda não tiver senha. Confirme o link no e-mail autorizado. A página inicial e as demonstrações são ilustrativas.
2. Escolha Tutorial com Tato para rever os atalhos. Em Abrir operação privada, crie um festival de exemplo, escolha um ingresso e reserve. Os pagamentos são simulações.
3. Abra Ingresso em tela cheia ou baixe o PDF. Registre a entrada na Portaria. O QR identifica o ingresso de uma edição, nunca o BatataPass.
4. Volte ao [BatataPass](https://batata-core.vercel.app/#painel/passaporte). Crie um apelido e vincule a reserva pelo nome e pela edição. Também há um atalho na carteira. Dois perfis podem ter o mesmo apelido. Confira o identificador curto.
5. Veja o histórico, filtre as cidades, baixe o certificado quando disponível e guarde uma lembrança na aba Memórias. Para limpar a lembrança, apague a anotação, marque a remoção da foto se houver e salve. Só então desvincule o ingresso se necessário.

## Benefícios

Em Conquistas, acompanhe as seis medalhas. Uma entrada libera o figurino Explorador. Duas cidades ou três dias do mesmo festival liberam Maestro. Quatro medalhas liberam Majestade. A primeira memória libera a cor Aurora. Abra Personalizar e salve para usar o novo visual. Os benefícios são visuais e recalculados após alterar vínculos ou apagar memórias.

## Privacidade e instalação

Os perfis pertencem ao proprietário autenticado, sem login de participante. Use dados fictícios nos ensaios. Cada ingresso com presença aceita uma anotação de até 280 caracteres e uma foto. O navegador recorta a foto em 16:9, e o servidor recodifica o JPEG antes de armazenar. Apenas a API privada consulta as fotos. Os arquivos originais não são arquivados. A lista de perfis não permite apagar o perfil nesta versão.

No celular, use o menu ou o rodapé para instalar o aplicativo quando disponível. É preciso conexão para abrir o painel e o BatataPass. O leitor de entrada tem as mesmas regras de sincronização da 4.5. Em Aparência, escolha o modo escuro e a paleta. Pausar animações também interrompe o filme de abertura. Luzes na orla requer reprodução manual.

## Implantação

A migração incremental adiciona perfis, índices e três campos às reservas sem vincular pessoas automaticamente. Não habilite vendas nem mude a lista de acesso. Para reverter a aplicação, restaure o deployment anterior preservando o esquema e os dados. Para testar localmente, use a base descartável do projeto com BC_PRIVATE_TEST=1 e o servidor tools/a11y.mjs.
