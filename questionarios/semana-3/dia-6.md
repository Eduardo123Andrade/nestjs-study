# Semana 3 · Dia 6 — Paginação e filtros com query DTOs

**Data:** 2026-12-28
**Tópicos:** `@Type` + `transform`, herança de DTOs, `skip`/`take`, `orderBy` com desempate, `contains` + `mode`, `$transaction`, resposta com `meta`

---

## Parte 1 — Antes do código

### 1. Como `page`, que chega como texto, vira `number`?

**Minha resposta:**
> precisamos de um Decorator int para converter pra numer

**Avaliação:** ⚠️ `@IsInt()` só valida. Quem converte é o `@Type(() => Number)`, com `transform: true` no `ValidationPipe`.

### 2. O que dá errado ao paginar sem `orderBy`? Ordenar só por `createdAt` basta?

**Minha resposta:**
> se paginar sem ordenacao vai trazer baseado na ordem que os dados foram inseridos no banco (ja que usamos uuid v7).
> tem que definir se vai ser crescente ou decrescente

**Avaliação:** ❌ Sem `orderBy`, o banco não garante ordem nenhuma, e o UUID v7 só ajuda se eu ordenar por ele.

**Qual campo usar para o desempate?**
> updated at ou status

**Avaliação:** ❌ O desempate precisa ser único: `orderBy: [{ createdAt: 'desc' }, { id: 'desc' }]`.

### 3. O que acontece com `?limit=1000000` e com `?page=0`?

**Minha resposta:**
> teoricamente retornaria nenhum item, mas podemos disparar um erro ou setar para 1 caso venha 0.

**Avaliação:** ❌ São dois casos. Sem máximo, `limit=1000000` devolve todas as tasks. `page=0` gera `skip` negativo, que o Prisma rejeita. Decisão: `400` nos dois; o padrão só vale quando o campo não vem.

### 4. O que a resposta precisa trazer além das tasks?

**Minha resposta:**
> {
>     data: any
>     timestamp: number
>     maxCount: number (pagina ou itens, preferencialmente paginas)
>     page: number
> }

**Avaliação:** ⚠️ Boa ideia, mas `maxCount` é ambíguo. Ficou `meta: { page, limit, total, totalPages }`, ao lado de `data` (opção B: o interceptor reconhece a resposta paginada).

### 5. Se uma task nova entra no topo entre a página 1 e a 2, o que o usuário vê?

**Minha resposta:**
> vai ver a pagina 2, com o ultimo item da pagina 1 como primeiro da pagina 2

**Avaliação:** ✅ É o limite da paginação por offset. A alternativa é a paginação por cursor.

---

## Parte 2 — Decisões de implementação

### 1. Como o interceptor reconhece a resposta paginada, e quem calcula o `totalPages`?

**Minha resposta:**
> por classe, e a própria classe calcula o totalPages

**Avaliação:** ✅ `instanceof PaginateResult` é explícito, e o cálculo dentro da classe impede valores inconsistentes.

### 2. Qual é a fórmula do `skip`?

**Minha resposta:**
> skip = pagina * total - total
> ou
> skip = pagina - 1 * total

**Avaliação:** ⚠️ O raciocínio está certo, mas a variável é o `limit`, e a segunda forma precisa de parênteses: `(page - 1) * limit`.

### 3. Como garantir o mesmo filtro no `findMany` e no `count`?

**Minha resposta:**
> centralizado a query em um factory ou uma funcao interna que ja busque os dados no banco

**Avaliação:** ✅ Bastou uma constante `where`, usada nas duas queries.

---

## Parte 3 — Erros encontrados na revisão

| # | Problema | Efeito | O `tsc` pegou? |
|---|---|---|---|
| 1 | `totalPages` dividia `total` por `total` | sempre 1 página | não |
| 2 | faltava o `take` | a página 1 trazia todas as tasks | não |
| 3 | `count()` sem `where` | contava tasks de todos os usuários | não |
| 4 | `orderBy` com dois campos no mesmo objeto | o Prisma rejeita ao executar | não |
| 5 | `title` por igualdade | só achava o título exato | não |
| 6 | `title: params.status` no controller | busca ignorada, filtro de status errado | não |
| 7 | resposta paginada sem `timestamp` | contrato incompleto | não |

**Lição:** quando os tipos coincidem (`number` com `number`, `string` com `string`), o compilador não ajuda. No item 7, herdar de `SimpleApiResponse` fez o esquecimento virar erro de compilação.

---

## Parte 4 — Teste da API

Com 25 tasks temporárias, de dois usuários:

- percorrendo todas as páginas, nenhuma task repetida ou perdida
- `?title=COMPRAR` achou as "Comprar", e o `total` respeitou o filtro
- cada usuário viu só as próprias tasks
- `page=0`, `page=abc`, `limit=1000000` e `title=` deram `400`; `page=999` deu `200` com lista vazia

---

## Parte 5 — Pergunta final

### O que o cliente receberia se o controller fizesse `return { ...result }`?

**Minha resposta:**
> se o interceptro nao mudasse os dados, o cliente iria TransformResponseInterceptor
> {
>     data: {
>         items: ...
>         page:...,
>         limit: ...
>     },
>
>     timestamp: ...
> }
>
> pois o interceptor pega o respose que o express envia e coloca no "data"
> linha 55

**Avaliação:** ⚠️ O formato está certo (com `total` e `totalPages` também dentro de `data`). Faltou o motivo: o spread copia os campos para um objeto literal, que não é mais instância de `PaginateResult`. O `instanceof` dá `false`, e a resposta cai no `return` padrão.

**Complemento:** o interceptor não recebe a resposta do Express. Ele recebe o valor **retornado pelo handler**, antes de o Nest entregá-lo ao Express para envio.
