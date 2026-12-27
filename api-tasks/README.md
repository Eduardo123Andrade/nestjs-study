# api-tasks

API REST de tarefas em NestJS, construída como projeto de estudo (ver `../PLANO.md`).
Estado atual (Semana 3, Dia 4): CRUD com validação e dados no PostgreSQL, via Prisma.

Stack: Nest 12 (ESM), TypeScript, class-validator/class-transformer, Prisma + PostgreSQL, Vitest, oxlint, pnpm.

## Rodando

```bash
cp .env.example .env
docker compose -f docker-compose.dev.yml up -d --wait   # Postgres em localhost:5450
pnpm install          # também gera o client do Prisma
pnpm prisma migrate dev   # aplica as migrations
pnpm start:dev        # http://localhost:3000 (ou $PORT)
```

| Script | O que faz |
|---|---|
| `pnpm build` | compila para `dist/` |
| `pnpm start:prod` | roda o build |
| `pnpm lint` | oxlint com checagem de tipos |
| `pnpm test` / `pnpm test:e2e` | Vitest — **ainda não há testes** (chegam na Semana 5), então os dois saem com código 1 |

Requisições de exemplo por dia de estudo em `requests/` (ex.: `bash requests/dia-6.sh`).

## Estrutura

```
src/
├── main.ts                 # bootstrap + ValidationPipe global
├── app.module.ts           # importa TasksModule e ReportsModule
├── tasks/
│   ├── tasks.module.ts     # exporta TasksService
│   ├── tasks.controller.ts
│   ├── tasks.service.ts    # orquestra: busca, chama a entidade, salva
│   ├── tasks.repository.ts # acesso ao banco (Prisma) e conversão linha ↔ Task
│   ├── interfaces/         # contrato do repositório + token de injeção
│   ├── entity/task.entity.ts # classe Task, com as regras de negócio
│   ├── dto/                # create, update (PUT), patch, param-task-id, filter-task-status
│   └── decorators/         # @IsTitle() (applyDecorators)
├── reports/                # consome TasksService exportado
└── utils/constants/        # STATUS_TYPE_LIST
```

## Modelo

```ts
class Task {
  id: string;                                // UUID v7, gerado pela entidade
  title: string;
  status: 'open' | 'in_progress' | 'done';
  createdAt: Date;
  updatedAt: Date;
}
```

## Rotas

| Método | Rota | Entrada | Sucesso | Erros |
|---|---|---|---|---|
| `GET` | `/tasks` | query opcional `?status=` | `200` lista | `400` status inválido |
| `GET` | `/tasks/stats` | — | `200` `{ total }` | — |
| `GET` | `/tasks/:id` | — | `200` tarefa | `400` id inválido · `404` |
| `POST` | `/tasks` | `{ title }` | `201` tarefa criada com `status: "open"` | `400` |
| `PUT` | `/tasks/:id` | `{ title, status }` — **ambos obrigatórios** | `200` tarefa | `400` · `404` · `409` tarefa `done` |
| `PATCH` | `/tasks/:id` | `{ title?, status? }` | `200` tarefa | `400` · `404` · `409` tarefa `done` |
| `DELETE` | `/tasks/:id` | — | `204` sem corpo | `400` id inválido · `404` |
| `GET` | `/reports/summary` | — | `200` `{ total }` | — |

## Regras de validação

Aplicadas pelo `ValidationPipe` global (`transform`, `whitelist`, `forbidNonWhitelisted`):

| Campo | Regra |
|---|---|
| `title` | string, não vazia, até 15 caracteres (números **não** são convertidos: `123` → 400) |
| `status` | um de `open`, `in_progress`, `done` |
| `:id` | UUID v7 (`1`, `abc`, UUID v4 → 400) |

Comportamentos de contrato a notar:

- **Campo não declarado no DTO → `400`** (`forbidNonWhitelisted`). Isso inclui tentar enviar `id` no corpo.
- **`DELETE` de tarefa inexistente → `404`**, consistente com `GET`/`PUT`/`PATCH` (escolha consciente em vez de DELETE idempotente com `204`).
- Erros seguem o formato padrão do Nest:
  ```json
  { "statusCode": 400, "message": ["title should not be empty"], "error": "Bad Request" }
  ```
