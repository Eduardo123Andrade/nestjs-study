# Semana 3 · Dia 3 — Model `Task` + primeira migration

**Data:** 2026-12-26
**Tópicos:** `schema.prisma` (models, enums, atributos), `@map`/`@@map`, `@db.*`, `prisma migrate dev`, leitura do `migration.sql`, `_prisma_migrations` e checksum

> O `TasksService` não mudou hoje. A troca do array pelo banco é no D4.

---

## Parte 1 — Decisões de modelagem

### 1. `id`: por que UUID e não autoincrement?

**Minha resposta:**
> assim eu posso deixar a responsabilidade pra entidade, sem me preocupar se o ID ja existe ou nao no banco

**Avaliação:** ✅

**Complemento:** um `id` sequencial também deixa adivinhar os vizinhos e revela quantas tasks existem. O UUID não substitui a checagem de dono (semana 4).

### 2. `status`: por que `enum` e não `String`?

**Minha resposta:**
> nesse momento para ter uma trava no banco quando tentar criar/editar com um status que nao existe (Sei que temos outras travas, mas nao custa nada uma amsi)

**Avaliação:** ✅ O DTO só protege quem entra pela API. O custo: mudar os valores exige migration.

### 3. O limite do `title` fica só no DTO?

**Minha resposta:**
> coloquei na tabela, mesmo motivo da 2

**Avaliação:** ✅

**Complemento:** o limite agora mora em dois lugares. Se subir só no DTO, um título longo passa na validação e estoura no banco, virando 500 em vez de 400.

### 4. Quem gera o `id`, o `createdAt` e o `updatedAt`: o banco ou o Prisma?

**Minha resposta:**
> depende. quando tem @default é o banco, se nao é o prisma

**Avaliação:** ⚠️ Quase. Quem manda é o `DEFAULT` no **SQL**, não o `@default` no schema. O `id` tem `@default(uuid())`, mas nenhum `DEFAULT` no SQL.

| Campo | Schema | Quem gera |
|---|---|---|
| `id` | `@default(uuid())` | Prisma |
| `status` | `@default(open)` | banco |
| `createdAt` | `@default(now())` | banco |
| `updatedAt` | `@updatedAt` | Prisma |

---

## Parte 2 — Implementação e revisão

O SQL foi conferido **antes** de aplicar, com `prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script`.

| # | Problema na primeira versão | Correção |
|---|---|---|
| 1 | `updatedAt` com `@default(now())`: nunca mudaria depois da criação | `@updatedAt` |
| 2 | enum `OPEN @map("open")`: o client usa `'OPEN'`, e a API devolve `'open'` | valores em minúsculas, sem `@map` |
| 3 | `id` como `TEXT`: o banco aceitaria `'banana'` | `@db.Uuid` |
| 4 | tabela `"Task"`: exigiria aspas em todo SQL manual | `@@map("tasks")` e colunas em snake_case |

**Pendência para o D4:** o `ParamTaskIdDto` só aceita número, então todo UUID levaria `400`.

---

## Parte 3 — Experimentos

**Minhas previsões:**
> a - vai falhar, por causa do update at
> b - vai falhar por causa do status
> c - nda, ja ta sincronizado
> d - listar as migration executadas

**Avaliação:** ✅ As quatro bateram.
- **A) Inserir só `id` e `title`:** `null value in column "updated_at"`. O banco preencheu `status` e `created_at`.
- **B) `status = 'banana'`:** `invalid input value for enum "TaskStatus"`. Quem barrou foi o Postgres.
- **C) Sem mudança no schema:** `Database schema is up to date!` (conferido com `migrate status`).
- **D) `_prisma_migrations`:** nome, data e `checksum`, que é o SHA-256 do `migration.sql`.

---

## Parte 4 — Perguntas

### 1. Por que `prisma/migrations` vai para o git e o client gerado não?

**Minha resposta:**
> pq as migrations sao os arquivos SQL que o projeto precisa para manter os banco atualizado em todos os ambientes

**Avaliação:** ⚠️ Faltou a metade do client. Ele é **derivado** do `schema.prisma` e o `postinstall` o recria. Já o histórico de migrations não dá para recriar a partir do schema.

### 2. Qual a diferença entre `migrate dev`, `migrate deploy` e `db push`?

**Minha resposta:**
> dev: cria uma nova migration, aplica no banco e gera o client; pode pedir para resetar o banco se houver conflito
>
> deploy: aplica as migrations pendentes no banco e nao reseta banco
>
> push: sincroniza o schema.prisma direto no banco sem historico; pode apagar colunas e tabelas se mudarem

**Avaliação:** ✅ Em produção roda o `deploy`. Um detalhe: no Prisma 7 o `migrate dev` não gera mais o client, é preciso rodar `prisma generate`.

### 3. O que acontece se eu editar um `migration.sql` já aplicado?

**Minha resposta (primeira):**
> nada, pois o _prisma_migrations ja tem registrado que a migracao foi executada

**Avaliação:** ❌ Depende do comando. Testado num banco temporário:
- `migrate dev`: `was modified after it was applied. We need to reset the "public" schema. All data will be lost.`
- `migrate deploy`: `No pending migrations to apply.` A alteração é ignorada sem aviso.

**Pergunta de apoio:** editei o `create_tasks` para incluir uma coluna e fiz deploy. Um colega cria o banco do zero. Os dois bancos ficam iguais? Qual era o jeito certo?

**Minha resposta:**
> nao ficam iguais, o certo era criar uma nova migration

**Avaliação:** ✅ Migration aplicada é imutável.

### 4. A tabela já tem 1.000 linhas e preciso de uma coluna obrigatória `priority`. Qual o problema e como resolver?

**Minha resposta:**
> o problema é que vou ter que criar uma coluna nova e definir um valor default "high" por exemplo para que os itens ja registrado tenham uma prioridade definidada.
> para resolver posso criar um priory PriorityStatus @default(hight), ou criar uma tabela nova para prioridade e apenas os novos registros teriam o relacionamento, os antigos eu deixaria defualt high em codigo mesmo.
>
> eu prefiro a primeira opcao, mais simples para apenas 1000 linhas de registro

**Avaliação:** ✅

**Complemento:** sem o default, o Postgres recusa: `column "priority" contains null values`. O valor é uma decisão de negócio: `high` tornaria todas as antigas urgentes. Quando nenhum default serve para todas, faça em etapas: coluna opcional, preencher as antigas, torná-la obrigatória.
