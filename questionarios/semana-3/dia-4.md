# Semana 3 · Dia 4 — Trocar o array por um repositório com banco

**Data:** 2026-12-27
**Tópicos:** padrão repository, entidade rica, token de injeção para `interface`, tradução de erros do Prisma, Promise sem `await`, lost update

> Decisão minha: fazer já com a **entidade rica**, em vez de deixar como extra.

```
Service      →  orquestra: busca, chama a entidade, salva
Task         →  protege as próprias regras (done não edita, nasce open)
Repository   →  converte linha ↔ Task e fala com o Prisma
```

---

## Parte 1 — Decisões (respondidas no código)

| Decisão | O que implementei |
|---|---|
| Criar ou reconstruir a `Task` | construtor privado, `Task.create()` e `Task.createFromDatabase()` |
| Proteger o estado | campos `readonly`; `update()` devolve uma nova `Task` |
| Quem gera o `id` | a entidade, com UUID v7 (`generateUuid`) |
| Task não encontrada na leitura | o repositório devolve `null`, o service lança o 404 |
| Token de injeção | `Symbol` + `interface` (`TASK_REPOSITORY_TOKEN`, `ITaskRepository`) |
| Datas | calculadas pela entidade e devolvidas pela API |

**Complemento:** uma `interface` some na compilação, por isso não serve de token. Os campos são públicos e `readonly`, então o `JSON.stringify` os inclui. Com campos privados e getters, seria preciso montar a resposta à mão.

---

## Parte 2 — Implementação e revisão

Testado pela API, num banco temporário.

| # | Problema encontrado | Correção |
|---|---|---|
| 1 | `this.status ?? data.status`: o `update` nunca mudava nada | inverter: `data.status ?? this.status` |
| 2 | `getTaskById` sem `await`: `!promise` é sempre `false`, e a API dava 200 com `data: null` | `await` antes do `if` |
| 3 | `ParamTaskIdDto` só aceitava número | `@IsUUID('7')` |
| 4 | `InternalServerErrorException(error)` mandava a mensagem do Prisma ao cliente | relançar o erro original, que cai no `DefaultExceptionFilter` |
| 5 | service tipado com a classe concreta, apesar do token | `type ITaskRepository` |
| 6 | repositório registrado duas vezes: duas instâncias | só o registro pelo token |
| 7 | contrato importando `TaskStatus` do Prisma | usar o da entidade |
| 8 | `utils/index.js` carregava o Nest para dentro da entidade | importar direto de `generate-uuid.js` |
| 9 | task que virou `done` durante o `PATCH` dava 404 | no `P2025`, buscar de novo: 404 se não existe, 409 se existe |
| 10 | a mensagem desse 409 usava `data.status` e dizia "status open" | `CanNotEditException('done')`, o único status que o `where` barra |

---

## Parte 3 — Previsões e experimentos

### A) `deleteTask` do controller sem `await`, com id inexistente

**Minha resposta:**
> iria retornar 201, funcao do controller nao iria esperar o TasksService terminar de executar, o erro seria disparado, mas no cliente ja teria recebido o 201

**Avaliação:** ⚠️ O cliente recebe sucesso antes do erro, mas é **204**. Faltou o principal: a Promise rejeitada fica sem tratamento e **derruba o processo do Node** (exit 1). A requisição seguinte levou `ECONNREFUSED`.

### B) `GET /tasks/banana` sem o `@IsUUID`

**Minha resposta:**
> 404 - id nao encontrado

**Avaliação:** ❌ Dá **500**. A coluna é `uuid`, e o Postgres recusa o formato antes de procurar. Com o `@IsUUID`, vira 400.

### C) O `ReportsController` precisou mudar?

**Minha resposta:**
> Nao, ele ja retorna uma promise e o Nest vai lidar com ela

**Avaliação:** ✅

### D) Dois `PATCH` simultâneos numa task `open`, um com `status: done` e outro com `title`: o título pode mudar depois do `done`?

**Minha resposta:**
> sim, depende de qual salvou pro ultimo no banco

**Avaliação:** ✅ E o efeito era maior: em 100 de 200 rodadas, a task **voltou para `open`** (lost update). Os dois leem `open`, os dois passam pela regra, e o último grava por cima.

---

## Parte 4 — A corrida e a regra de negócio

**Solução:** `status: { not: 'done' }` no `where` do `UPDATE`. Repetindo as 200 rodadas, nenhuma task `done` voltou para `open`.

**Meu questionamento sobre os próximos passos (409 e lock com `version`):**
> isso é mudanca na regra de negocio. antes o unico bloqueio era nao pode mudar nada por causa do status e retornava can not edit. agora voce quer que mude a regra da query

**Avaliação:** ✅ Certo quanto ao `version`: recusar edições simultâneas numa task `open` seria comportamento novo, uma decisão de produto. Ficou de fora. Já o 409 mantém a regra existente no caso em que a task vira `done` entre a leitura e a gravação.

**Complemento:** a entidade continua dona da regra, mas só conhece o que foi lido. O `where` é a trava contra a corrida, porque só o banco vê o estado no instante da gravação.

### Por que o `PATCH` só do título desfazia o `done`?

Não respondi na hora. **Resposta:** o repositório sempre grava `title` **e** `status`, e o `status` vinha da leitura anterior, já velho.

---

## Limitação conhecida

Em edições simultâneas de uma task ainda não concluída, vale a última gravação, e a outra se perde.

O `updateTask` também ficou ruim: quando o filtro do `UPDATE` não encontra a task, é preciso buscá-la de novo só para saber o motivo. A refatoração, com lock ou outra abordagem, ficou para o D7.
