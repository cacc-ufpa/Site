# Guia de conteúdo e manutenção — CACC/UFPA

Este manual documenta o **comportamento implementado no código**: os campos aceitos estão em `src/lib/schemas.ts` e as regras de exibição em `src/lib/content.ts` e `src/lib/collections.ts`. Os modelos estão em `content/<colecao>/modelo-completo.md.example`; todos são exemplos, **não são dados oficiais**.

## 1. Como funciona o site

- O site é estático, feito com Astro e Tailwind; as páginas mantêm a estética escura do CACC.
- Os arquivos `content/**/*.md` são lidos durante a compilação; o conteúdo não é atualizado em tempo real. Após o commit e o deploy, as páginas refletem os novos arquivos.
- Cada campo do frontmatter é validado na compilação. Um campo obrigatório ausente, uma data em formato errado ou um valor fora da lista permitida **faz o build falhar** com uma mensagem que indica o arquivo e o campo: corrija e rode `npm run build` de novo.
- Listas que dependem da data (próximos eventos, oportunidades abertas) são calculadas no build, no fuso de Belém. O site é recompilado todo dia à meia-noite, então um evento passa para "passados" no dia seguinte sem precisar de commit.
- Nas coleções com página interna, o nome do arquivo vira o _slug_: `content/manuais/conectar-wifi.md` → `/manuais/conectar-wifi`. Evite espaços, acentos e maiúsculas no nome.
- `---` delimita o **frontmatter YAML** (metadados). O texto abaixo é **Markdown**. Campos YAML sempre devem estar escritos com a grafia indicada.
- Imagens em `public/images/eventos/capa.jpg` são referenciadas por `/images/eventos/capa.jpg`; não use `public/` no caminho HTML.
- Modelos `.md.example` **não** entram no site; só renomeie para `.md` no momento de publicar. Esses arquivos de exemplo não devem ser copiados diretamente para a pasta publicada sem revisão.
- **Não** é um CMS com editor na web: as alterações são feitas nos arquivos do GitHub ou no projeto local. Alterar Markdown não troca a estrutura do menu, as fontes nem o layout.

### Passo a passo para uma publicação

1. Escolha a coleção e abra `modelo-completo.md.example` nela.
2. Copie para `titulo-descritivo.md` na **mesma pasta**; deixe o arquivo `.example` intacto.
3. Edite os campos do frontmatter. No YAML, listas usam `- item` e valores com caracteres especiais podem exigir aspas.
4. Preencha o corpo com Markdown, sem credenciais, dados pessoais sensíveis, conteúdos sem autorização ou fatos não conferidos.
5. Em qualquer coleção, deixe `published: false` ou `draft: true` até a revisão. Na hora de publicar: `published: true`, `draft: false` (ou apague os dois campos: o padrão é publicado).
6. Rode `npm run format` (o CI recusa arquivos fora do padrão do Prettier, inclusive `.md`) e `npm run build`, confira a página localmente e faça o commit na branch de trabalho; depois envie um PR.

## 2. Mapa das páginas

| Interface                                                      | Origem dos dados                                                                            | Observações                                                                                                                                          |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Início** `/`                                                 | `avisos`, `mural`, `eventos`, `noticias`, `oportunidades`, `projetos`, `manuais` e `acervo` | O hero fica em `src/pages/index.astro`; os dados variáveis vêm das coleções. As contribuições do mural não são editadas à mão: veja `docs/MURAL.md`. |
| **Eventos** `/eventos`                                         | `content/eventos/*.md`                                                                      | Separação entre próximos e passados. Cartões abrem `url` externa; não há página interna.                                                             |
| **Gestão** `/gestao`                                           | `content/gestao/integrantes.md`                                                             | Um arquivo de configuração.                                                                                                                          |
| **Projetos** `/projetos`                                       | `content/projetos/*.md`                                                                     | Projeto do mês e lista. Cartões abrem `url` externa; não há página interna.                                                                          |
| **Lojinha** `/lojinha`                                         | `content/lojinha/*.md` + `content/site.md`                                                  | Catálogo com modal e pedidos por WhatsApp.                                                                                                           |
| **Vida Acadêmica** `/vida-academica` e `/vida-academica/:slug` | `content/vida-academica/*.md`, `content/manuais/*.md`, `content/acervo/*.md`                | Seções Informações acadêmicas, Manuais e Acervo, nesta ordem.                                                                                        |
| **Manual** `/manuais/:slug`                                    | `content/manuais/*.md`                                                                      | Página de leitura com sumário automático; listada na seção Manuais de Vida Acadêmica.                                                                |
| **Oportunidades** `/oportunidades`                             | `content/oportunidades/*.md`                                                                | Categoria, situação e filtro de inscrições abertas. Cartões abrem `url` externa; não há página interna.                                              |
| **Notícias** `/noticias` e detalhe                             | `content/noticias/*.md`                                                                     | Categoria, data e as 3 mais recentes na home.                                                                                                        |
| **Avisos** (faixa da home)                                     | `content/avisos/*.md`                                                                       | Somente o aviso mais recente aparece em destaque.                                                                                                    |
| **Configuração do site**                                       | `content/site.md`                                                                           | Links globais e WhatsApp padrão.                                                                                                                     |

## 3. Eventos — `content/eventos/`

Template: `content/eventos/modelo-completo.md.example`.

| Campo              | Tipo                          | Uso                                                                                                                      |
| ------------------ | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `title`            | texto                         | Título do evento.                                                                                                        |
| `date`             | texto `YYYY-MM-DD`            | Data e ordenação; necessária para classificar automaticamente.                                                           |
| `time`, `location` | texto                         | Horário e local. O horário é exibido sempre como HH:MM, mesmo se digitado como "9h", "09:00h" ou "08h às 18h".           |
| `category`         | texto                         | Etiqueta: oficina, palestra, defesa etc.                                                                                 |
| `organizer`        | texto                         | Organizador.                                                                                                             |
| `image`            | caminho ou URL                | Capa; vazio usa o tratamento gráfico existente.                                                                          |
| `url`              | URL `https://...`             | Página externa aberta ao clicar no cartão (inscrição, site oficial). Vazio ou sem `http(s)://`: o cartão não é clicável. |
| `status`           | `past`, `upcoming` ou omitido | Controla listagem passada/futura.                                                                                        |

**Regra exata:** o evento é passado quando `status === "past"` **ou** quando `status !== "upcoming"` e a `date` é anterior à data atual. Portanto, `status: upcoming` **força** o evento a continuar nos próximos mesmo se a data já passou; `status: past` **força** a lista de passados. A data é comparada em formato `YYYY-MM-DD` com o dia atual no fuso `America/Belem`, o mesmo usado nos prazos das oportunidades: um evento continua entre os próximos até a meia-noite de Belém. Não há status de cancelamento implementado: não use `cancelled` esperando uma categoria própria. Para cancelar, atualize o texto e oriente os estudantes.

**Início:** o primeiro item de `proximosEventos` vira o cartão principal; os seguintes aparecem na lista à direita. O resumo do cartão principal vem do primeiro parágrafo útil do Markdown; é a única parte do corpo exibida. Escreva um parágrafo inicial curto, antes de `##`.

## 4. Projetos — `content/projetos/`

Template: `content/projetos/modelo-completo.md.example`.

- `title`: título; `author`: estudantes/equipe; `description`: texto dos cards.
- `image`: foto/capa.
- `url`: repositório ou demonstração aberta ao clicar no cartão. Vazio: cartão não clicável.
- `featured: true` coloca o projeto à frente na ordenação; não garante sozinho o título **Projeto do Mês**.
- `month_project: true` faz o projeto aparecer como **Projeto do Mês**. Use em **um único arquivo**. O site pega o primeiro que encontrar depois da ordenação, se houver mais de um.
- O corpo Markdown não é exibido. A home mostra os primeiros projetos da lista ordenada.
- `content/site.md` tem `vote_url`, usado no botão de votação do projeto do mês.

## 5. Gestão — `content/gestao/integrantes.md`

Modelo: `content/gestao/modelo-integrantes.md.example`.

- `demo`: booleano, sinaliza dados de demonstração. Deixe `false` com informações reais revisadas.
- `intro`: texto de apresentação; `photo`: imagem da gestão, se houver.
- `members`: lista de integrantes, cada um com `name`, `role`, `bio`, `photo`, `highlight` (`true`/`false`) e `links` (`[{ label, url }]`).
- O componente lê **o primeiro arquivo** encontrado no diretório `gestao/`; por segurança, **edite o arquivo `integrantes.md` existente e não crie outro `.md` nesta pasta**.
- O texto Markdown após o frontmatter não é usado nesse módulo.

## 6. Lojinha — `content/lojinha/`

Modelo: `content/lojinha/modelo-completo.md.example`.

- `title`, `price`: nome e preço em texto (ex.: `"R$ 35,00"`). Não há conversão numérica ou cálculo de frete.
- Um preço sem número (ex.: `"Em breve"`) indica produto ainda não à venda: o cartão aparece sem seta e não abre detalhes nem pedido.
- `images`: lista dos arquivos de foto; `images[0]` vira capa do cartão.
- `sizes`: lista de tamanhos; para adesivos use `[]`.
- `availability`: texto livre que só aparece se preenchido (por exemplo, `"Pré-venda"`). **Não representa controle automático de estoque**.
- `whatsapp`: número específico do produto; quando vazio, é usado o `whatsapp` de `content/site.md`.
- O corpo Markdown é exibido na janela de detalhes. O botão **Pedir no WhatsApp** abre uma conversa; não há checkout.

## 7. Manuais — `content/manuais/`

Modelo: `content/manuais/modelo-completo.md.example`.

- `title`, `description`: nome e resumo.
- `category`: categoria do manual (ex.: `Primeiros passos`, `Sistemas acadêmicos`, `Procedimentos`).
- `updated`: última conferência em `YYYY-MM-DD`.
- `related`: lista de pares `label`/`url` mostrada após o artigo. Ex.:

  ```yaml
  related:
    - label: "Central de serviços"
      url: "https://exemplo.org"
  ```

- O corpo do Markdown é convertido em HTML na compilação. Quando houver **mais de dois títulos `##`** (três ou mais), o site mostra um **sumário lateral no desktop e expansível no celular**.
- Todos os manuais aparecem na seção **Manuais** de `/vida-academica`; cada um abre sua página em `/manuais/:slug`. Não há página que liste só os manuais.

## 8. Acervo — `content/acervo/`

Modelo: `content/acervo/modelo-completo.md.example`.

- `title` (nome do material), `type` (Livro, Curso, Vídeo, Artigo, Ferramenta, Repositório, Prática, Trilha), `category`, `description`, `url`, `image`.
- Categorias válidas para os filtros atuais (use **exatamente** a grafia):
  1. Introdução à Computação
  2. Algoritmos e Estruturas de Dados
  3. Desenvolvimento Web
  4. Inteligência Artificial
  5. Redes de Computadores
  6. Cibersegurança
  7. Sistemas Operacionais
  8. Matemática e Computação
- Os materiais aparecem na seção **Acervo** de `/vida-academica`, logo após os manuais, com filtro por categoria. Não há página própria do Acervo.
- Os cards são links para `url`. O corpo Markdown **não é utilizado**, portanto descreva brevemente em `description`.
- Sem imagem, o cartão mostra só o tipo, o título e a descrição.

## 9. Avisos — `content/avisos/`

Modelo: `content/avisos/modelo-completo.md.example`.

- `title`: título da faixa; `date`: dia de publicação `YYYY-MM-DD`.
- `important: false` → faixa **lilás**; `important: true` → faixa **cinza**, conforme o tema atual.
- O conteúdo Markdown é a mensagem da faixa. O site seleciona **o primeiro aviso depois de ordenar por data decrescente**; não há expiração automática.
- Para um aviso que deixou de ser relevante, remova/arquive o `.md` ou publique outro mais recente. Para uma matéria longa, use `noticias/`.

## 10. Notícias — `content/noticias/`

Modelo: `content/noticias/modelo-completo.md.example`.

- `title`, `description`, `date`, `updated`, `category`, `author`, `image`, `source_url` e corpo Markdown.
- `category` forma automaticamente os filtros; mantenha padrões consistentes como `Acadêmico`, `CACC`, `Pesquisa`, `Comunidade`.
- `date` é a data da notícia para ordenação **descendente**, não uma data de agendamento; publicar no futuro **não posterga** a exibição automaticamente.
- Até três notícias mais recentes aparecem na home (imagem é opcional); as demais em `/noticias`.
- `published: false` **ou** `draft: true` ocultam o item, mesmo que o arquivo termine em `.md`. Quando pronto: `published: true`, `draft: false`.
- `source_url` é aceito somente quando começa com `http://` ou `https://`.

## 11. Oportunidades — `content/oportunidades/`

Modelo: `content/oportunidades/modelo-completo.md.example`.

- `title`, `description`, `category`, `organization`, `date`, `deadline`, `status`, `url`, `tags`. O corpo Markdown não é exibido.
- `url`: página oficial aberta ao clicar no cartão; aceita só `http://` ou `https://`. Vazio: cartão não clicável.
- A página de oportunidades possui filtro por categoria e opção **Apenas inscrições abertas**. A home exibe até três oportunidades classificadas como abertas.
- `deadline`: `YYYY-MM-DD`, se confirmado. **Sem prazo e sem status não significa aberta**.
- `status`: `aberta`, `encerrada`, `cancelada`, `fechada`, `sem_prazo` ou vazio (situação a confirmar).
- `encerrada`, `cancelada` e `fechada` são sempre tratadas como fechadas, mesmo com data de inscrição futura.
- Quando existe `deadline`, o sistema considera inscrições abertas até o dia indicado (inclusive), exceto nos três status fechados. Mesmo `status: aberta` com prazo passado ficará fechada.
- Sem `deadline`, apenas `status: aberta` ou `status: sem_prazo` é considerado aberto. `sem_prazo` deve ser usado apenas quando a fonte de fato não especifica data-limite.
- `tags`: lista de palavras-chave; sem garantia de que todas estejam exibidas como filtro em todos os cards.
- `published: false` ou `draft: true` ocultam a oportunidade. Confirme sempre o edital original.
- A data atual usada pelo cálculo de prazo é da zona `America/Belem`; edite a fonte se a vaga for de outro fuso e o prazo encerrar por horário.

## 12. Vida Acadêmica — `content/vida-academica/`

Modelo: `content/vida-academica/modelo-completo.md.example`.

- `title`, `description`, `category`, `updated`, `source_url` e corpo Markdown.
- Use para procedimentos, calendários, PPCs, TCC, estágio e normas que merecem página própria.
- Não substitui **Manuais**: preferencialmente, use `manuais/` quando o conteúdo for um passo a passo operacional e `vida-academica/` quando for um tema acadêmico amplo, regulamento ou referência.
- Os artigos desta pasta aparecem na seção **Informações acadêmicas** de `/vida-academica`, antes de Manuais e Acervo.
- `published: false` ou `draft: true` ocultam o item.

## 13. Configuração geral — `content/site.md`

Modelo de referência: `content/modelo-site.md.example`. **Modifique o arquivo existente.**

- `whatsapp`: número para a lojinha com DDI/DDD, sem caracteres extras; pode ser sobrescrito por produto.
- `vote_url`: endereço do formulário de votação do projeto do mês; link aparece quando preenchido.
- `instagram`, `email`, `gestao_periodo`: dados globais disponíveis para os componentes atuais. Nem todos são necessariamente exibidos em todas as páginas.
- A home (hero e composição gráfica) é controlada em `src/pages/index.astro`. **Não existe um Markdown genérico que altera o layout da página inicial**.

## 14. Regras de Markdown e design

```md
## Seção que aparece no sumário

Parágrafo com **negrito**, _itálico_ e [link](https://exemplo.org).

- Lista de itens
- Outro item

| Coluna A | Coluna B |
| -------- | -------- |
| Dado 1   | Dado 2   |
```

Para blocos de código, use três crases e o nome da linguagem (por exemplo `ts`, `bash` ou `python`). O estilo `.prose-cacc` do site mantém a identidade escura do tema.

**Cuidado com segurança:** o site injeta o HTML gerado de Markdown em algumas páginas. Não aceite HTML arbitrário de pessoas não confiáveis; revise PRs e links, sobretudo imagens e URLs externas.

## 15. Checklist antes do commit

- [ ] Usei um arquivo com nome simples (`meu-titulo.md`) na pasta correta.
- [ ] Copiei o modelo e substituí TODOS os textos fictícios, fontes e caminhos.
- [ ] Confirmei título, data e categoria; datas usam `YYYY-MM-DD` entre aspas.
- [ ] Fotos e documentos são próprios/licenciados/autorizados e os caminhos existem em `public/`.
- [ ] Fontes oficiais, editais, PPCs e oportunidades foram conferidos e estão atuais.
- [ ] `published: true` e `draft: false` (ou os dois campos ausentes) na hora de publicar.
- [ ] Evento: conferi `status: past/upcoming` ou optei por omitir para classificação automática.
- [ ] Oportunidade: conferi status e `deadline` na fonte oficial.
- [ ] Gestão, Projeto do Mês e `site.md`: atualizei somente o singleton correto.
- [ ] Rodei `npm run format` e `npm run build` e testei mobile e desktop.
- [ ] `git diff --check` passou e nenhum conteúdo anterior foi removido sem intenção.

## 16. Onde mudar a interface, se necessário

| Objetivo                                                      | Código principal                                                                       |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Cores, fontes e elementos globais                             | `src/styles.css`                                                                       |
| Estrutura comum, cabeçalho, rodapé e menu                     | `src/layouts/Base.astro`, `src/components/Header.astro`, `src/components/Footer.astro` |
| Página inicial                                                | `src/pages/index.astro`                                                                |
| Uma página específica                                         | `src/pages/` (o caminho do arquivo é o endereço)                                       |
| Campos aceitos em cada coleção                                | `src/lib/schemas.ts`                                                                   |
| Ordenação, filtros e regras por data                          | `src/lib/collections.ts` e `src/lib/content.ts`                                        |
| Cartões e linhas de lista compartilhados por todas as páginas | `src/components/cards/`                                                                |
| Páginas de leitura (notícias, manuais, vida acadêmica)        | `src/components/Article.astro`                                                         |
| Animações e filtros no navegador                              | `src/scripts/`                                                                         |

Não edite código apenas para publicar conteúdo regular: os templates Markdown são suficientes na maioria dos casos.

## Decisões

- **Não há coleção de Disciplinas.** Ela foi removida com sua página porque não havia disciplinas publicadas, só modelos. Os endereços antigos redirecionam para `/vida-academica` (as regras de redirecionamento ficam em `public/_redirects`).
- **Eventos, projetos e oportunidades levam a sites externos.** As informações completas já vivem na página do organizador (inscrição, repositório, edital); duplicá-las aqui exigia manter dois textos em sincronia. Por isso essas coleções não têm página interna e usam um único campo `url`, o mesmo do Acervo. Sem `url`, o cartão continua exibindo as informações, mas não é clicável. Os endereços das antigas páginas internas redirecionam para a listagem da coleção.
- **Manuais e Acervo são seções de Vida Acadêmica, não páginas próprias**, para que o conteúdo acadêmico fique reunido em uma só página; só cada manual mantém sua página de leitura. `/manuais` e `/acervo` redirecionam para `/vida-academica`.
