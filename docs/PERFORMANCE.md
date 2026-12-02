# Desempenho

Como o site continua rápido na primeira visita, quando ainda não há nada no cache do navegador.

## HTML estático

Cada página é gerada como um arquivo HTML (veja [ARCHITECTURE.md](ARCHITECTURE.md)), que o Netlify serve pela sua CDN. Markdown, YAML e os schemas de conteúdo rodam só no build; o navegador não baixa nenhum deles.

## JavaScript só onde é preciso

As páginas enviam um bundle pequeno com os scripts de `src/scripts/` e o roteador de troca de página do Astro. O React só carrega na página inicial (o quadro do mural) e em `/mural/enviar` (as ferramentas de desenho); o quadro carrega depois do resto da página, já que é `client:only`.

## Imagens

- `integrations/optimize-images.ts` roda depois do build e recomprime em `dist/` cada imagem de `public/images`: no máximo 1600 px no lado maior (os cards nunca aparecem com mais de ~600 px CSS), PNG como PNG com paleta, JPEG com mozjpeg. Um arquivo só é substituído quando o resultado é menor. O repositório mantém os originais e todos os caminhos continuam iguais, então os arquivos de conteúdo não mudam. O log do build mostra o total antes e depois (de cerca de 20 MB para cerca de 5 MB).
- A foto do hero da página inicial passa pelo `astro:assets`, que gera versões WebP em quatro larguras com `srcset`, para que celulares não baixem o tamanho de desktop.
- As imagens dos cards carregam sob demanda (lazy loading).

## Links pré-carregam a página

Todo link interno pré-carrega a sua página quando o cursor passa sobre ele (`prefetch` em `astro.config.ts`), então a troca de página depois do clique normalmente não precisa de rede.

## Decisões

- **Mesmo formato e caminho para as imagens de conteúdo em vez de WebP.** Converter para WebP reduziria ainda mais os cartazes, mas mudaria o caminho de cada imagem no conteúdo; recomprimir no lugar já traz a maior parte do ganho.
- **Pré-carregar ao passar o cursor em vez de ao aparecer na tela.** Pré-carregar todo link visível baixaria a maior parte do site na página inicial, que aponta para tudo.
