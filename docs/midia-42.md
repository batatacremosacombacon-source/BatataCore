# Imagens e vídeos de exemplo · 4.2

Os três eventos são fictícios. Suas capas WebP foram geradas por IA para o BatataCore. Os vídeos são montagens ilustrativas sem áudio. As gravações de arquivo não documentam eventos do BatataCore. A cidade indicada no letreiro descreve o evento imaginado. O local de filmagem pode ser diferente.

Cada montagem tem três segundos de abertura com capa e título, oito segundos de gravação com cortes e sobreposição de texto, transições e conversão para MP4 H.264 a 1280 × 720 e 24 quadros por segundo. Os créditos também aparecem no reprodutor.

## Noite de telescópios

[Moon · Joshua Tree National Park, EUA](https://commons.wikimedia.org/wiki/File:Moon_%2830549457916%29.webm) · [Domínio público](https://commons.wikimedia.org/wiki/File:Moon_%2830549457916%29.webm). Trecho a partir de 0 s. Lua sobre as montanhas. Uma sequência acelerada mostra a Lua surgindo entre rochas.

## Cinema na maré

[Green sea turtle by drone · Adam Fish](https://commons.wikimedia.org/wiki/File%3AAerial_view_of_a_green_sea_turtle_%28Chelonia_mydas%29_swimming_in_the_reef_at_Lady_Musgrave_Island%2C_Queensland%2C_Australia.webm) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Trecho a partir de 29 s. A tartaruga na tela do cinema dá lugar a um voo sobre os recifes da ilha Lady Musgrave, Austrália.

## Luzes na orla

[Fireworks in summer · Joyful spherical creature](https://commons.wikimedia.org/wiki/File%3AFireworks_in_summer.webm) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Trecho a partir de 4 s. Fogos dourados e brancos iluminam o céu noturno. O vídeo contém flashes. A montagem final [luzes.mp4](../web/filmes/luzes.mp4), adaptada pelo BatataCore, é oferecida sob a mesma licença CC BY-SA 4.0. A reprodução exige uma ação adicional por conter flashes.

## Reprodução local

Em uma cópia de trabalho com as dependências instaladas e FFmpeg com libx264, baixe os originais das três páginas indicadas. Salve-os na ordem acima como `orbita.webm`, `mare.webm` e `luzes.webm` em uma pasta fora do repositório. Na raiz, execute `node tools/trailers42.mjs CAMINHO_FFMPEG PASTA_DOS_ORIGINAIS`. O script grava os letreiros na pasta de origem e substitui os três filmes em `web/filmes`.
