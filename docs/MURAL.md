# Mural

Um quadro branco compartilhado na página inicial (`/#mural`) onde os estudantes deixam um desenho ou uma assinatura. Ninguém edita a contribuição de outra pessoa, cada uma é moderada antes de aparecer e os moderadores podem removê-la depois.

## Fluxo de contribuição

1. **Criar** em `/mural/enviar`: desenhar na página (`DrawingPad`) ou enviar uma imagem (`WhiteboardConverter`), que é convertida para o estilo de quadro branco (fundo removido, cores ajustadas à paleta de marcadores). Os dois produzem um PNG recortado nos pixels visíveis.
2. **Posicionar** no quadro da página inicial: "Colocar no mural" guarda o PNG na memória e troca de página sem recarregar (`navigate` de `astro:transitions/client`), para que ele sobreviva à viagem; recarregar a página o descarta. Ele chega selecionado em um lugar livre aleatório; o autor o arrasta e o redimensiona pelos cantos.
3. **Enviar**: "Confirmar" pede nome, ano de ingresso, consentimento e a caixa "Não sou um robô" do reCAPTCHA v2, valida os campos (`invalidFields` em `src/lib/mural-submission.ts`) e envia o PNG com a sua posição e o token do reCAPTCHA para o Netlify Forms (formulário `mural`). Nada chega ao repositório ainda.
4. **Moderar** (veja abaixo). Depois de aprovada, a contribuição vira um commit e aparece no próximo deploy.

## Conversão para quadro branco

As imagens enviadas passam por `src/lib/whiteboard.ts` no navegador, em um de dois modos:

- **Desenho** mantém o traço. O fundo é a cor mediana da borda da imagem. Pixels parecidos com o fundo ligados à borda são removidos conforme o controle de nível. Pixels cercados por traços só são removidos quando quase coincidem com o papel (dentro de um "o", por exemplo), então preenchimentos claros dentro de um contorno ficam.
- **Imagem pronta** traça as bordas, para fotos e imagens prontas.

Cada pixel mantido recebe uma cor de marcador. Cinzas viram preto. Qualquer outra cor fica com o marcador de matiz mais próximo, e a luminosidade só separa matizes parecidos (marrom de laranja). Assim, tons apagados e pastéis mantêm a cor em vez de virar preto.

## Modelo de dados

Cada contribuição aprovada são dois arquivos:

- `public/images/mural/<slug>.png`, a imagem.
- `content/mural/<slug>.md`, só com frontmatter:

```yaml
name: "Ana Silva"
turma: "2023" # ano de ingresso do autor no curso
image: "/images/mural/<slug>.png"
x: 1600 # posição e tamanho em unidades do quadro
y: 900
width: 200
height: 200
date: 2026-11-30
code: "K7P2QX" # código do e-mail de aviso
submission: "65a1f0c2e4b0d1a2b3c4d5e6" # ID do envio no Netlify
```

O slug é `<data de aprovação>-<nome>-<últimos 6 caracteres do ID do envio>`. Todos os campos são obrigatórios: o site, os testes e os dois scripts leem esses arquivos com `contribuicaoSchema` (`src/lib/schemas.ts`), então um arquivo quebrado faz falhar igualmente o build, os testes e a próxima moderação. A página inicial passa ao quadro só os campos que ele mostra, então `code` e `submission` nunca chegam ao HTML da página.

## Regras do quadro

Toda a geometria fica em `src/lib/mural-geometry.ts`, compartilhada pelo site, pelos testes e pelo script de aprovação.

- O quadro tem 1200 unidades de altura e pelo menos 2400 de largura. Quando uma contribuição de 320×320 não cabe mais em lugar nenhum, ele cresce para os lados em passos de 600 (`boardFor`).
- Uma contribuição ocupa no máximo uma área de 320×320 unidades, tem lados de pelo menos 40 e mantém 12 unidades de distância das vizinhas.
- A visualização abre com o menor zoom permitido (o quadro cobre o quadro de exibição, sem área vazia em volta) e aproxima até 6×. Não há zoom pela roda do mouse; a roda rola a página.
- O botão de tela cheia, ao lado do zoom, faz o quadro e a linha de controles cobrirem a tela. A janela visível deixa de ser 2:1 e toma a forma da tela. No celular, a tela cheia é em paisagem, como o quadro: no Android a orientação é travada em paisagem; onde não dá para travar (o Safari do iPhone, ou um navegador que recusa), o conteúdo é girado 90° enquanto o aparelho está em pé, e os toques são convertidos para os eixos girados. No PC e no Android, o navegador entra em tela cheia de verdade; o Safari do iPhone não tem a API de tela cheia em elementos, então lá o mural é uma camada fixa por cima da página. Sai-se pelo mesmo botão ou pelo Esc, e ao confirmar uma contribuição, para que o diálogo de envio apareça.
- Quando o tamanho da janela visível muda (ao entrar e sair da tela cheia ou ao redimensionar a janela), a visualização mantém o zoom relativo ao mínimo e o ponto do quadro que estava no centro (`resizeView`).

## Proteção contra bots

O formulário estático tem `data-netlify-recaptcha="true"`, então o Netlify Forms confere o campo `g-recaptcha-response` de cada envio com a chave secreta e descarta, sem aviso por e-mail e sem contar como spam, os que não trazem um token válido. Isso vale também para um `POST` feito direto no formulário, sem passar pela página. O honeypot (`bot-field`) continua como uma primeira barreira.

O widget (`src/components/mural/Recaptcha.tsx`) só carrega o script do Google quando o diálogo de envio abre. Cada token vale para um envio e expira em dois minutos, e só o widget que o emitiu avisa a expiração. Por isso o token é descartado junto com o widget: fechar o diálogo exige a verificação de novo ao reabrir, e depois de um envio que falhou o diálogo monta um widget novo. Enquanto não houver um token válido, "Enviar" fica desabilitado.

O alvo são bots enviando em massa, que esgotariam a cota do Netlify Forms e lotariam o e-mail dos moderadores. Uma pessoa que envia várias contribuições à mão não é um problema: a moderação cuida disso.

## Moderação

Os moderadores são as pessoas com acesso de escrita ao repositório no GitHub. Nenhuma delas precisa de conta no Netlify: elas veem os envios no e-mail de aviso e aprovam pelo GitHub, que lê o Netlify com um único token compartilhado.

1. O Netlify envia a cada moderador um e-mail de aviso para cada novo envio, com o nome, o ano de ingresso, um link para a imagem e um código de seis caracteres.
2. **Aprovar**: no GitHub, vá em **Actions → Aprovar contribuição do mural → Run workflow** e cole o código (o ID do envio em Netlify → Forms → mural também funciona). O workflow (`scripts/mural-approve.ts`):
   - valida o nome e o ano de ingresso com as mesmas regras do formulário, já que qualquer pessoa pode enviar direto para o Netlify Forms;
   - recodifica a imagem (descarta tudo além dos pixels e limita a 1024 px);
   - corrige o tamanho para as proporções da imagem e os limites;
   - se outra contribuição aprovada já ocupou aquela área, move a nova para o lugar livre mais próximo e avisa no resumo da execução;
   - commita os dois arquivos na `main`, o que dispara o deploy.
3. **Rejeitar**: não faça nada, ou peça a alguém com acesso ao Netlify para apagar o envio. Nada chegou a ficar público.
4. **Remover** (pedido do autor pela LGPD, ou algo que passou pela moderação): no GitHub, vá em **Actions → Remover contribuição do mural → Run workflow** e cole o código do e-mail ou o slug (o nome do arquivo em `content/mural/` sem o `.md`). O workflow (`scripts/mural-remove.ts`):
   - para sem mudanças se a referência não corresponder a nenhuma contribuição ou corresponder a mais de uma;
   - apaga os dois arquivos, roda os testes e commita na `main`, o que dispara o deploy;
   - depois apaga o envio do Netlify Forms, que ainda guarda a imagem, o nome e o ano de ingresso.

   O workflow não tem campo para o motivo: os logs e commits dele são públicos.

A aprovação e a remoção compartilham um mesmo grupo de `concurrency`, então rodam uma de cada vez: duas aprovações não ocupam o mesmo lugar e nenhuma execução tem o push rejeitado por outra.

### Configuração

- Netlify: detecção de formulários ativada. Ela encontra o formulário oculto que `/mural/enviar` renderiza a partir de `MURAL_FIELDS` (`src/lib/mural-submission.ts`), então o formulário e o que a página envia não divergem.
- Netlify: uma notificação por e-mail de envio do formulário `mural` para cada moderador. Endereços fora da equipe do Netlify funcionam de graça depois que o dono os confirma.
- Secret `NETLIFY_AUTH_TOKEN` do repositório no GitHub: um token de acesso pessoal do Netlify que consegue ler e apagar os envios de formulário do site.
- Variável `NETLIFY_SITE_ID` do repositório no GitHub: o ID do site no Netlify (Site configuration → Site details).
- Cada moderador é colaborador no GitHub com acesso de escrita.
- Chaves do reCAPTCHA v2 do tipo caixa de seleção ("Não sou um robô"), criadas em https://www.google.com/recaptcha/admin com o domínio `ufpacacc.com` (para os deploy previews, inclua também `netlify.app`). No Netlify, em Site configuration → Environment variables: `SITE_RECAPTCHA_KEY` com a chave do site e `SITE_RECAPTCHA_SECRET` com a chave secreta. O plano gratuito só permite o escopo "All scopes", o que é seguro: o build não lê a chave secreta, e `env.schema` só coloca no JavaScript da página as variáveis declaradas nele. O build no Netlify falha sem `SITE_RECAPTCHA_KEY` (`env.schema` em `astro.config.ts`), para não publicar um formulário cujos envios seriam todos recusados.

No desenvolvimento local não há Netlify Forms, então o envio é simulado e a página avisa isso. Fora do Netlify, `SITE_RECAPTCHA_KEY` cai na chave de teste do Google, cujo widget sempre passa e avisa que é de teste.

## Verificações

O CI (`.github/workflows/ci.yml`) roda os testes a cada push, incluindo um que lê `content/mural` com o schema e falha se duas contribuições se sobrepuserem ou saírem do quadro. Os dois workflows de moderação rodam os mesmos testes antes de commitar.

## Decisões

- **A moderação acontece antes de qualquer coisa chegar ao GitHub.** O repositório é público, então um pull request por envio exporia imagens não moderadas. Os envios esperam em privado no Netlify Forms; a aprovação é uma GitHub Action, o que mantém "ter acesso de escrita" como regra para ser moderador e deixa um registro de auditoria.
- **Colisões são resolvidas na aprovação.** Dois envios pendentes podem pedir a mesma área. Em vez de reservar lugares (o que exige estado compartilhado em um servidor), o primeiro aprovado mantém o lugar e o seguinte vai para o lugar livre mais próximo. Novas contribuições começam em um lugar livre aleatório, então colisões são raras.
- **Um quadro que cresce para os lados.** O CACC quer um quadro único para todos (cerca de 30 estudantes por ano). Ele cresce na horizontal, não para baixo, porque no celular arrastar na vertical rola a página.
- **Os marcadores são escolhidos pela matiz em OKLab.** Escolher pela distância total de cor deixava roxos apagados pretos. A matiz em CIELAB puxa azuis para o roxo e deixava o mascote do CACC no meio do caminho entre os marcadores azul e roxo. A distância do fundo continua em CIELAB, onde o controle de nível foi calibrado.
- **Desenhos e imagens enviadas são PNG.** Guardar traços como vetores criaria um segundo formato sem ganho no quadro.
- **Os moderadores trabalham pelo e-mail e pelo GitHub, não pelo painel do Netlify.** O Netlify cobra por membro da equipe e colaboradores no GitHub são gratuitos, então qualquer número de moderadores pode aprovar. O código do envio existe porque o e-mail de aviso pode não mostrar o ID do envio no Netlify.
- **A remoção apaga os arquivos em vez de escondê-los.** Uma contribuição escondida manteria a imagem pública no repositório, o que não atende a um pedido pela LGPD. A imagem continua no histórico do git; apagá-la de lá exigiria reescrever a `main`, o que fica para quando um pedido concreto precisar.
- **A remoção também apaga o envio no Netlify, depois do push.** Caso contrário, os dados do autor sobreviveriam à remoção. Ela roda por último para que uma falha no Netlify nunca deixe a contribuição no site.
- **reCAPTCHA v2 em vez de Turnstile ou hCaptcha.** O Netlify Forms só confere tokens do reCAPTCHA v2. Qualquer outro provedor exigiria uma Netlify Function para validar o token antes de repassar o envio, o primeiro backend do site. O custo é a caixa de seleção para todo mundo e os cookies do Google para quem envia.
- **Netlify Forms em vez de um backend.** O site não tem banco de dados nem login; o Netlify Forms oferece armazenamento privado, filtro de spam e avisos por e-mail de graça. A identidade é autodeclarada (nome e ano de ingresso) e conferida pela moderação.
