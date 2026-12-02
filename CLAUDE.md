# Idioma

O projeto é escrito em português: documentação (`README.md`, `docs/`), comentários no código, mensagens de commit, títulos e descrições de PRs e issues, e mensagens que os workflows e scripts registram.

Continuam em inglês os identificadores no código (variáveis, funções, tipos, arquivos), nomes de branches, chaves de configuração e os tipos do Conventional Commits.

# Comunicação

Ao relatar o que foi feito ou recomendar algo, explique o porquê de cada decisão tomada por conta própria: a escolha, o motivo e a alternativa descartada quando ela não for óbvia. Uma frase por decisão.

# Git

## Commits

Os commits seguem o Conventional Commits, com o tipo e o escopo em inglês e a descrição em português, no presente, começando com letra minúscula e sem ponto final:

```
feat(mural): adiciona o filtro por turma
fix(eventos): calcula o dia de hoje no fuso de Belém
```

O corpo, quando houver, explica o porquê da mudança. Use `Refs #<n>` ou `Closes #<n>` para ligar o commit à issue.

## Branches

`<tipo>/<número da issue>-<descrição-curta-em-inglês>`, por exemplo `fix/17-belem-today`.

## Antes do push

Rode as mesmas verificações do CI: `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm test` e `npm run build` (veja [docs/CODE-QUALITY.md](docs/CODE-QUALITY.md)).

# Teste manual

Depois de uma mudança, deixe o servidor de desenvolvimento rodando (`npm run dev`, em segundo plano se ainda não estiver) a partir do diretório onde a mudança foi feita, para que um worktree sirva o próprio código. Informe a URL que ele exibe (normalmente http://localhost:4321): as mudanças são testadas no navegador.

# Código

- DRY: verifique se algo já existe antes de criar. Extraia a duplicação na terceira ocorrência; regras de negócio e de cálculo nunca são duplicadas.
- Use um único nome para cada conceito do domínio em todo o código, sem sinônimos. No mural, por exemplo, um _envio_ (`submission`) é o que espera moderação no Netlify Forms e uma _contribuição_ (`contribution`) é o que foi aprovado e está no quadro.
- Comente só para explicar um _porquê_ que não é óbvio (uma restrição, um contorno, uma peculiaridade de uma API externa). Se o código precisa de um comentário explicando o que ele faz, deixe o código mais claro.

# Documentação

- `docs/` descreve como o sistema funciona hoje: arquitetura, modelo de dados, regras e algoritmos das funcionalidades, integrações externas. Documente o que o código não deixa óbvio; não repita o código.
- Atualize o documento afetado no mesmo PR que muda o comportamento. Reescreva ou remova o conteúdo desatualizado em vez de acrescentar histórico.
- Quando uma decisão importante for tomada (stack, arquitetura, um trade-off), registre o motivo em uma seção "Decisões" curta do documento relevante. A discussão detalhada fica na descrição do PR.
