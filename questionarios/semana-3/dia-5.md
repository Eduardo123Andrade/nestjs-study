# Semana 3 · Dia 5 — Model `User` + relação 1:N com `Task`

**Data:** 2026-12-27
**Tópicos:** chave estrangeira, `@relation` e `onDelete`, migration com `--create-only`, seed, dono da task via `@CurrentUser()`, isolamento por dono (IDOR/BOLA)

> O isolamento por dono era da semana 4 (D6). Adiantei porque não depende do JWT: a semana 4 só troca de onde vem o usuário.

---

## Parte 1 — Decisões de modelagem

### 1. A chave estrangeira fica em `users` ou em `tasks`?

**Minha resposta:**
> em tasks, pois a task pertence a um usuer

**Avaliação:** ✅ A chave fica no lado "N".

### 2. Se já houver tasks sem dono, um default serve para o `userId` obrigatório?

**Minha resposta:**
> nao serve, teriamos que resetar o banco ou deixar null.
> para o default funcionar eu primeiro tenho que ter um usuario salvo
> depois pegar o ID e gerar uma migration com o ID desse usuario como default
> e pois gerar outra migration para remover o default (todos os itens ja teriam usaurios)
> e obrigar os novos itens a salvar com o id do usuario logado

**Avaliação:** ✅

**Complemento:** o ID "pego" de um banco não existe nos outros ambientes. O comum é uma migration só, editada com `--create-only`: coluna aceitando `null`, inserir um usuário com ID fixo, preencher as tasks antigas e só então `NOT NULL`.

### 3. O que acontece com as tasks ao apagar um usuário?

**Minha resposta:**
> Se é obrigatorio ter um usauario para ter task, nao pode ser SetNull.
> para titulo de aprendizado o cascade resolve (em prod seria restrict, mas
> para isso há outra burocracias)

**Avaliação:** ✅ Em relação obrigatória, o padrão do Prisma é `Restrict`, então o `onDelete: Cascade` precisa ser escrito.

---

## Parte 2 — Migration

O SQL foi lido **antes** de aplicar, e a primeira versão foi refeita:

| # | Problema | Correção |
|---|---|---|
| 1 | `ON DELETE RESTRICT`, diferente do que decidi | `onDelete: Cascade` |
| 2 | tabela `"User"`: exige aspas, e `user` é palavra reservada no Postgres | `@@map("users")` |
| 3 | coluna `"userId"` | `@map("user_id")` |
| 4 | `name` com `VarChar(10)`: "Maria Silva" não cabe | `VarChar(100)` |

### A) O campo `tasks Task[]` virou coluna em `users`?

**Minha resposta:**
> sim. com isso o typescript tem acesso aos campos para utilizar nas queries de user

**Avaliação:** ✅ Li a pergunta como "virou array no TypeScript?", e nessa leitura a resposta está certa. No banco não há coluna: a relação inteira é a `tasks.user_id`. No TS, o array só vem com `include` ou `select`.

### B) O Postgres cria sozinho um índice em `tasks.user_id`?

**Minha resposta:**
> nao, o unico index foi o da PK do usuario que é padrao, para criar indexed temos que criar outra migration

**Avaliação:** ✅ Só chave primária e `UNIQUE` ganham índice automático. O `@@index([userId])` fica para o D7.

### C) `INSERT` em `tasks` com um `user_id` que não existe?

**Minha resposta:**
> vai falhar. o postgre nao permite criar uma FK que nao exista item na tabela que aponta

**Avaliação:** ✅ No Prisma, o erro é o `P2003`.

---

## Parte 3 — Seed

Três usuários com UUIDs fixos, em `prisma/seeds/index.ts`, rodando com `pnpm prisma db seed`. O `UserIdCollection` é a fonte única dos ids, usada no seed e no `get-user-by-api-key.ts`.

| Problema na primeira versão | Correção |
|---|---|
| `seed()` no `onModuleInit` do `PrismaService`: quebrava o build, rodaria em produção e abria uma segunda conexão | comando separado, configurado no `prisma7.config.ts` |
| `$disconnect` só rodava em caso de sucesso, e `seed()` sem `await` | `await seed().finally(...)` |

**Na prática:** `createMany` com `skipDuplicates` pula quem já existe. Corrigi `'user 1'` para `'User 1'` no seed, e o banco continuou com o nome antigo. O `upsert` teria atualizado.

---

## Parte 4 — A task ganha um dono

### 1. Por que o `userId` não entra no `CreateTaskDto`?

**Minha resposta:**
> o user id vem @currentUSer que é definido atraves to token de acesso (modo resumido)
> deixa essa informacao vindo pelo body faz com que qualquer usuario com ID possa mexer nas tasks do banco

**Avaliação:** ✅ Testado: enviar `userId` no body dá 400, `property userId should not exist`.

### 2. O service recebe o `AuthenticatedUser` ou só o `userId`?

**Minha resposta:**
> apenas o ID é necessario

**Avaliação:** ✅

### 3. O `updateTask` do repositório grava o `userId`?

**Minha resposta:**
> nao, apenas o que ja grava hoje, o create precisa gravar o userId.

**Avaliação:** ✅ O dono é definido na criação e não muda.

### 4. O usuário 2 consegue editar uma task do usuário 1?

**Minha resposta:**
> sim. isso é um bug, o que vem na semana 4? dependendo podemos corrigir isso agora

**Avaliação:** ✅ E foi corrigido no mesmo dia.

---

## Parte 5 — Isolamento por dono

### 1. 403 ou 404 para a task de outro usuário?

**Minha resposta:**
> 404 ( o usuario 2 nao precisa saber que aquela task existe), se tentar vai pensar que o ID da task ta errado
> e nao vais saber que o usaurio existe e que tem quela task

**Avaliação:** ✅ Pelo mesmo motivo, uma task alheia já `done` também dá 404, não 409.

### 2. Onde fica a checagem?

**Minha resposta:**
> no get, podemos deixar na query, ja no update, tem que ser na entidade e na query (ainda ta a gambiarra)

**Avaliação:** ⚠️ Certo no `GET`. No `update`, a checagem na entidade sobra: a busca já filtra pelo dono, e o dono, ao contrário do `status`, nunca muda.

**Complemento:** no Prisma, `where: { userId: undefined }` significa **sem filtro**, e não "sem dono". Por isso o `userId` é obrigatório nas assinaturas do repositório.

### 3. O que contam `/tasks/stats` e `/reports/summary`?

**Minha resposta:**
> a quantidade de tasks do usuario logado, todas do sistema (talvez um usuario querendo saber se o site é vivo)

**Avaliação:** ✅ Dois métodos: `getStatsByUser(userId)` e `getStats()`. O `getStatsByUser` foi escrito pelo Claude, a meu pedido.

---

## Parte 6 — Apagar um usuário

### O que acontece com as tasks se eu apagar o usuário 1 direto no banco, e quem faz esse trabalho?

**Minha resposta:**
> como foi definido cascade o postgre vai apagar tudo daquele usuario

**Avaliação:** ✅ O `ON DELETE CASCADE` está na chave estrangeira, então vale até para um `DELETE` feito fora da aplicação. O `onDelete` do schema só serviu para gerar esse SQL.
