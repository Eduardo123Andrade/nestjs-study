# api-tasks

API REST de tarefas em NestJS, construída como projeto de estudo (ver `../PLANO.md`).
Estado atual (Semana 4, Dia 6): CRUD com validação, paginação e filtros, dados no PostgreSQL via Prisma, cada usuário acessa só as próprias tarefas, cadastro com senha em hash e login com JWT, exigido em todas as rotas, exceto as marcadas com `@Public()`, e papéis (`user` e `admin`) com `@Roles()`.

Stack: Nest 12 (ESM), TypeScript, class-validator/class-transformer, Prisma + PostgreSQL, Vitest, oxlint, pnpm.

## Rodando

```bash
cp .env.example .env   # troque PEPPER_HASH e JWT_SECRET, um valor para cada: openssl rand -base64 32
docker compose -f docker-compose.dev.yml up -d --wait   # Postgres em localhost:5450
pnpm install          # também gera o client do Prisma
pnpm prisma migrate dev   # aplica as migrations
pnpm prisma db seed       # cria três usuários de teste (sem credencial: não fazem login)
pnpm start:dev        # http://localhost:3000 (ou $PORT)
```

Com `LOG_QUERIES=true` no `.env`, cada query aparece no terminal com SQL, parâmetros e duração. Deixe `false` em produção: os parâmetros podem ter dados sensíveis, como e-mail e hash de senha.

`PEPPER_HASH` (mín. 32 caracteres) entra no hash de todas as senhas: se ele mudar, nenhuma senha já cadastrada confere mais. `BCRYPT_COST` (10 a 15, padrão 12) é o custo do bcrypt.

`JWT_SECRET` (mín. 32 caracteres) assina os tokens: se ele mudar, todos precisam fazer login de novo. `JWT_EXPIRES_IN` é a validade, um número com unidade (`30s`, `15m`, `1h`, `7d`). As duas são obrigatórias.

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
├── app.module.ts           # importa os módulos e registra guard, interceptor e filters globais
├── auth/                   # cadastro e login: controller, service, repositório, hash (bcrypt + pepper), token (JWT), strategy do Passport e entidade User
├── tasks/
│   ├── tasks.module.ts     # exporta TasksService
│   ├── tasks.controller.ts
│   ├── tasks.service.ts    # orquestra: busca, chama a entidade, salva
│   ├── tasks.repository.ts # acesso ao banco (Prisma) e conversão linha ↔ Task
│   ├── interfaces/         # contrato do repositório + token de injeção
│   ├── entity/task.entity.ts # classe Task, com as regras de negócio
│   ├── dto/                # create, update (PUT), patch, param-task-id, list-task (query)
│   └── decorators/         # @IsTitle() (applyDecorators)
├── dto/                    # Pagination (page/limit) e PaginateResult, reutilizáveis
├── reports/                # consome TasksService exportado
└── utils/constants/        # STATUS_TYPE_LIST
```

## Modelo

```ts
class Task {
  id: string;                                // UUID v7, gerado pela entidade
  title: string;
  status: 'open' | 'in_progress' | 'done';
  userId: string;                            // dono, definido na criação
  createdAt: Date;
  updatedAt: Date;
  version: number;                           // lock otimista, sobe a cada edição
}
```

## Rotas

Todas as rotas exigem o header `Authorization: Bearer <accessToken>`, com o token do `/auth/login`. Sem ele, ou com token inválido ou expirado, `401`. Só `/auth/register` e `/auth/login` são públicas (`@Public()`).

`/reports/summary` exige o papel `admin` (`@Roles(['admin'])`): com outro papel, `403`. Todo cadastro nasce `user`. Para promover alguém, altere o banco, e a pessoa precisa fazer login de novo:

```sql
UPDATE users SET role = 'admin'
WHERE id = (SELECT user_id FROM credentials WHERE email = 'pessoa@exemplo.com');
```

| Método | Rota | Entrada | Sucesso | Erros |
|---|---|---|---|---|
| `POST` | `/auth/register` | `{ name, email, password }` | `201` `{ id, email, name }` | `400` · `409` e-mail já em uso |
| `POST` | `/auth/login` | `{ email, password }` | `200` `{ accessToken }` | `400` · `401` e-mail ou senha inválidos |
| `GET` | `/tasks` | query opcional `page` (1), `limit` (10, máx. 100), `status`, `title` (parte do título) | `200` lista do usuário, com `meta` (`page`, `limit`, `total`, `totalPages`) | `400` query inválida |
| `GET` | `/tasks/stats` | — | `200` `{ total }` do usuário | — |
| `GET` | `/tasks/:id` | — | `200` tarefa | `400` id inválido · `404` |
| `POST` | `/tasks` | `{ title }` | `201` tarefa criada com `status: "open"` | `400` |
| `PUT` | `/tasks/:id` | `{ title, status }` — **ambos obrigatórios** | `200` tarefa | `400` · `404` · `409` tarefa `done` ou edição simultânea |
| `PATCH` | `/tasks/:id` | `{ title?, status? }` | `200` tarefa | `400` · `404` · `409` tarefa `done` ou edição simultânea |
| `DELETE` | `/tasks/:id` | — | `204` sem corpo | `400` id inválido · `404` |
| `GET` | `/reports/summary` | — | `200` `{ total }` do sistema, só para `admin` | `403` |

## Regras de validação

Aplicadas pelo `ValidationPipe` global (`transform`, `whitelist`, `forbidNonWhitelisted`):

| Campo | Regra |
|---|---|
| `name` | string, não vazia, até 100 caracteres (espaços nas pontas são removidos) |
| `email` | e-mail válido, gravado em minúsculas e sem espaços nas pontas |
| `password` | string, mínimo de 8 caracteres no cadastro; no login, só não pode ser vazia |
| `title` | string, não vazia, até 15 caracteres (números **não** são convertidos: `123` → 400) |
| `status` | um de `open`, `in_progress`, `done` |
| `:id` | UUID v7 (`1`, `abc`, UUID v4 → 400) |

Comportamentos de contrato a notar:

- **Campo não declarado no DTO → `400`** (`forbidNonWhitelisted`). Isso inclui tentar enviar `id` ou `userId` no corpo.
- **Tarefa de outro usuário → `404`**, igual a um id inexistente, para não revelar que ela existe.
- **`admin` vê e apaga** a tarefa de qualquer usuário por id, mas não edita (`404`). `GET /tasks` e `/tasks/stats` trazem só as dele.
- **E-mail inexistente e senha errada → o mesmo `401`**, com tempo de resposta equivalente, para não revelar quem tem conta.
- **Token de usuário apagado** continua válido até expirar, porque a validação não consulta o banco: listar devolve vazio, e criar tarefa dá `401`.
- **Papel (`role`) alterado no banco** só vale no próximo login, porque ele vai dentro do token. Quem foi rebaixado mantém o acesso até o token expirar.
- **Edições simultâneas da mesma tarefa → `409`** para quem gravar por último: busque a tarefa de novo e repita. Protege só requisições concorrentes, não uma tela aberta há muito tempo.
- **`DELETE` de tarefa inexistente → `404`**, consistente com `GET`/`PUT`/`PATCH` (escolha consciente em vez de DELETE idempotente com `204`).
- Erros seguem o envelope dos exception filters:
  ```json
  {
    "error": { "statusCode": 400, "message": "Bad Request Exception", "errors": ["title should not be empty"], "path": "/tasks" },
    "timestamp": "2026-12-27T19:31:07.364Z"
  }
  ```
