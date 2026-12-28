# Semana 3 · Dia 7 — Log de queries, lock otimista, índice e N+1

**Data:** 2026-12-28
**Tópicos:** `log` + `$on('query')`, booleanos no `.env`, lost update, lock otimista com `version`, `EXPLAIN ANALYZE`, índice composto, offset × cursor, N+1

---

## Parte 1 — Log de queries

O log é ligado pela variável `LOG_QUERIES`. Ela passou por duas versões com erro:

| # | Problema | Efeito |
|---|---|---|
| 1 | `Boolean(process.env.LOGGER)` | `Boolean('false')` é `true`: o log nunca desligava |
| 2 | `@IsBoolean()` junto com `@IsIn(['true', 'false'])` | nenhum valor passa nos dois: a API não subia |

**Lição:** variável de ambiente é sempre texto. Validar como texto (`'true' | 'false'`) e converter com `=== 'true'`.

### Por que não deixar os parâmetros no log em produção?

**Minha resposta:**
> para nao vasar dado sensivel

**Avaliação:** ✅ Na semana 4, passariam por ali e-mails e hashes de senha.

---

## Parte 2 — Lost update

O log mostrou que um `PATCH` só com `title` também gravava o `status`, lido antes pelo `SELECT`.

### 1. A muda o `title` e B muda o `status` ao mesmo tempo. As duas leem antes, B grava e depois A grava. Como a task termina?

**Minha resposta:**
> termina como novo, open.

**Avaliação:** ✅ O `in_progress` de B some, mesmo com as duas recebendo 200.

### 2. Qual abordagem usar?

**Minha resposta:**
> vamos de lock otimista, mais rapido de implementar e evita query raw.

**Avaliação:** ✅ Conflito na mesma task é raro, e ninguém fica esperando.

### 3. Por que o `status <> 'done'` deixa de ser necessário no `WHERE`?

**Minha resposta:**
> pq agora vamos validar a task pela versao dela. com isso evitamos atualizar uma task
> que ja foi atualizada se a versao diferente

**Avaliação:** ✅ A entidade recusa se a task lida está `done`. Se ela virar `done` depois da leitura, a versão muda.

### 4. Sem a segunda busca, o que o `P2025` pode significar? Tudo bem responder 409?

**Minha resposta:**
> sem a segunda busca vai dizer que nao encontrou a task, mas nao
> sabe diferenciar se é o id que nao existe ou se nao encontrou por causa da versao

**Avaliação:** ✅ E o 409 serve: o id que nunca existiu já dá 404 antes, no service. No `P2025`, a task foi alterada ou apagada no meio.

### 5. O usuário abre a task, sai, e salva uma hora depois por cima de outra aba. O lock pega?

**Minha resposta:**
> ta ambiguo.
>
> ou ele nao salvar por causa do status (aba A ja foi salva, aba B tentou salvar 1h depois) (mudanca de status nas duas)
>
> ou ele vai sobre escrever (aba A ja salvou, versao 2; aba B vai salvar, pega a v2 encontra no update e atualiza)

**Avaliação:** ✅ A segunda hipótese: ele sobrescreve. Para pegar esse caso, o cliente teria que enviar a versão que viu (no body ou em `If-Match`). Ficou fora do escopo.

**Teste:** em 40 pares de `PATCH` simultâneos, 39 deram 200/409 e 1 deu 200/200, com nenhuma mudança perdida.

---

## Parte 3 — Índice

Medido com 100 mil tasks, divididas entre 3 usuários.

### 1. O que o banco fez para achar 10 tasks sem índice?

**Minha resposta:**
> o scan leu todos os itens da tabela e removeu todos que nao tinham o user_id igual ao do filtro
> ou seja, descartou mais de 66k itens muito trabalho jogado fora.
> teve tbm a ordenacao, o que custa trabalho

**Avaliação:** ✅ O índice certo elimina o `Seq Scan` e o `Sort`.

### 2. A chave estrangeira cria um índice?

**Minha resposta:**
> FK nao cria index

**Avaliação:** ✅ Por isso o índice também ajuda no `ON DELETE CASCADE`.

### 3. Quais colunas, e em que ordem?

**Minha resposta:**
> para o index posso usar o user_id, isso ja cria uma tabela de index
> baseada no user_id, suponto que todos tenham a mesma quantidade de tasks isso ja
> corta 2/3 do trabalho (cenario hipotetico),
>
> porem nao usamos so o index, usamos o created_at na ordenacao.
> entao podemos usar o user_id + created_at como index, pois assim deixamos os
> index salvo ordenado pelo created_at ou seja
> user_id_create_at
>
> bloco com mesmo user_id ja ordenado pelo created_at

**Avaliação:** ✅ Só faltou o `id`, o desempate do `orderBy`: `@@index([userId, createdAt, id])`.

### 4. Quantos buffers com o índice? Ele ajuda igual na página 3000?

**Minha resposta:**
> acho que 400 +-, sim o indece ajuda na paginacao, mas a paginacao padrao vamos ter o mesmo problema de ler e descartar (Agora na tabela de index) e se nao exister buscar na tabela real. no nosso caso uma paginacao por cursor é mais pratica que ja pula direto pro ponto do "off set"

**Avaliação:** ⚠️ Foram 4 buffers, não 400. O resto está certo, com um detalhe: as linhas descartadas também são buscadas na tabela.

| Consulta | Buffers | Tempo |
|---|---|---|
| Página 1, sem índice | 1235 | 12,5 ms |
| Página 1, com índice | 4 | 0,2 ms |
| Página 3000, com `OFFSET` | 4031 | 7,0 ms |
| Mesmo ponto, por cursor | 4 | 0,1 ms |

---

## Parte 4 — N+1

### Quantas queries o loop faz, e quantas o `include` faz?

**Minha resposta:**
> 1 - vamos ter 1 query que lsita os usuarios
>
> e para cada usuario 1 query para buscar as tasks
>
> ou seja, com 3 usuarios com 4 queries
> com 1k usuario sao 1001k queries
>
> na correcao eu busco os usuarios e ja consigo buscar as tasks
> com um join que que o prisma faz
>
> mais ou menos isso
>
> prisma.users.findMany({
>     include: {
>         tasks: {
>             take: 5
>         }
>     }
> })
>
> com isso uma unica query ja tras os dados que eu preciso, posso filtrar as tasks tbm
> o prisma faria uma subquery e

**Avaliação:** ⚠️ O problema está certo (com mil usuários são 1001, não "1001k"), e o `include` é o caminho. Mas não houve `JOIN`: foram **duas** queries, a segunda com `WHERE user_id IN (...)`.

**Complemento:** essa segunda query saiu **sem `LIMIT`**. O Prisma trouxe as 100 mil tasks e aplicou o `take: 5` na memória: 525 ms, contra cerca de 11 ms somando as três queries do loop. Menos queries não garante menos trabalho.
