# Plano de 6 semanas — NestJS

Ritmo: 1h45/dia, de domingo a sexta, a partir de 03/01/2027. Os sete dias do plano (D1 a D7) são feitos em ordem nesses seis; o sábado é livre · D7 = revisão + mini-desafio.
Projeto único: **API de tarefas** (NestJS + TypeScript + PostgreSQL/Docker + Prisma + Vitest + Supertest). Projeto em **ESM** (imports relativos com `.js`).

Marque `[x]` ao concluir. Anote dúvidas na seção "Diário" de cada semana.

---

## Semana 1 — Fundamentos e primeira API
**Conceitos-chave:** módulo, controller, provider, injeção de dependência (DI), decorators, DTO, pipes de validação.
**Docs:** [First steps](https://docs.nestjs.com/first-steps) · [Controllers](https://docs.nestjs.com/controllers) · [Providers](https://docs.nestjs.com/providers) · [Modules](https://docs.nestjs.com/modules) · [Validation](https://docs.nestjs.com/techniques/validation)

- [x] D1 — Instalar CLI (`npm i -g @nestjs/cli`), `nest new api-tasks`, ler `main.ts`, `app.module.ts`, fluxo da requisição
- [x] D2 — Controller com GET e POST retornando dados fixos
- [x] D3 — `TasksService` com array em memória, injetado pelo construtor
- [x] D4 — `TasksModule` registrado no `AppModule`; entender `imports`/`providers`/`exports`
- [x] D5 — CRUD completo em memória
- [x] D6 — DTOs + `ValidationPipe` + class-validator/class-transformer
- [x] D7 — Refatorar, README com rotas, explicar cada peça em voz alta

**Entrega:** CRUD com validação, sem banco.
**Autoavaliação:** sei explicar por que um provider de outro módulo dá erro se não for exportado?

## Semana 2 — Ciclo completo da requisição
**Conceitos-chave:** middleware, guard, interceptor, pipe, exception filter, `ExecutionContext`, `Reflector`, custom decorators.
**Docs:** [Middleware](https://docs.nestjs.com/middleware) · [Guards](https://docs.nestjs.com/guards) · [Interceptors](https://docs.nestjs.com/interceptors) · [Pipes](https://docs.nestjs.com/pipes) · [Exception filters](https://docs.nestjs.com/exception-filters) · [Custom decorators](https://docs.nestjs.com/custom-decorators) · [Request lifecycle](https://docs.nestjs.com/faq/request-lifecycle)

- [x] D1 — Middleware de logging (método, rota, tempo)
- [x] D2 — Guard que exige header `x-api-key` (rota → controller)
- [x] D3 — Interceptor `{ data, timestamp }`
- [x] D4 — Exception filter customizado + exceções próprias
- [x] D5 — Decorator `@ApiKey()` / `@CurrentUser()`
- [x] D6 — Desenhar a ordem: middleware → guards → interceptors (antes) → pipes → handler → interceptors (depois) → filters (erro)
- [x] D7 — Validar o desenho com `console.log` em cada etapa

**Entrega:** diagrama + API com logging, auth por header e respostas padronizadas.
**Autoavaliação:** guard ou middleware — qual tem acesso a qual handler vai rodar? Por quê?

## Semana 3 — Configuração e banco de dados
**Conceitos-chave:** `ConfigModule`, validação de env, Docker Compose, Prisma schema/migrations, padrão repository, relações 1:N, paginação.
**Docs:** [Configuration](https://docs.nestjs.com/techniques/configuration) · [Prisma recipe](https://docs.nestjs.com/recipes/prisma) · [Prisma docs](https://www.prisma.io/docs)

- [x] D1 — `@nestjs/config`, `.env`, schema de validação (Joi ou Zod)
- [x] D2 — PostgreSQL via Docker Compose + Prisma conectado
- [x] D3 — Model `Task` + primeira migration
- [x] D4 — Trocar array por repositório com banco (mesma interface do service)
- [x] D5 — Model `User` + relação 1:N com `Task`
- [x] D6 — Paginação e filtros com query DTOs
- [x] D7 — Revisar queries geradas (log do Prisma), índices, N+1
  - [x] Refatorar o `updateTask` com lock (ou outra abordagem): eliminar a segunda busca após o `P2025`, o `status: { not: 'done' }` no `where` e o lost update

**Entrega:** banco real, relações, paginação, config por ambiente.
**Autoavaliação:** o que acontece se o `.env` estiver sem `DATABASE_URL`? A app falha cedo?

## Semana 4 — Autenticação e autorização
**Conceitos-chave:** hash com bcrypt, JWT, Passport strategy, guard global (`APP_GUARD`), `SetMetadata`, roles, isolamento por dono, helmet, CORS, throttler.
**Docs:** [Authentication](https://docs.nestjs.com/security/authentication) · [Passport](https://docs.nestjs.com/recipes/passport) · [Authorization](https://docs.nestjs.com/security/authorization) · [Helmet](https://docs.nestjs.com/security/helmet) · [CORS](https://docs.nestjs.com/security/cors) · [Rate limiting](https://docs.nestjs.com/security/rate-limiting)

- [x] D1 — Cadastro com senha em hash (bcrypt)
- [x] D2 — Login + geração de JWT (`@nestjs/jwt`)
- [x] D3 — Estratégia JWT (`@nestjs/passport`) + guard
- [x] D4 — Guard global + decorator `@Public()`
- [x] D5 — Roles (ADMIN/USER) com guard que lê metadados
- [x] D6 — Cada usuário só vê/altera as próprias tarefas (testar manualmente) — *adiantado na S3D5; revisar com JWT e roles*
- [ ] D7 — helmet, CORS, `@nestjs/throttler`

**Entrega:** JWT, roles e isolamento de dados por usuário.
**Autoavaliação:** usuário A pede `GET /tasks/:id` de uma tarefa do B — retorna 403 ou 404? Por que escolhi isso?

## Semana 5 — Testes
**Conceitos-chave:** `Test.createTestingModule`, mocks (`vi.fn`, `useValue`), testes unitários vs e2e, supertest, banco de teste isolado, cobertura.
**Docs:** [Testing](https://docs.nestjs.com/fundamentals/testing) · [Vitest](https://vitest.dev/guide/)

- [ ] D1 — Entender config do Vitest + 1º teste unitário de service
- [ ] D2 — Mock do repositório/Prisma; casos de sucesso e erro
- [ ] D3 — Teste de controller (chama o service com os args certos)
- [ ] D4 — e2e com supertest: cadastro, login, criar tarefa, acesso negado
- [ ] D5 — Banco separado para testes; testes independentes
- [ ] D6 — `--coverage` e refatorar o que for difícil de testar
- [ ] D7 — Revisar consistência dos erros da API

**Entrega:** suíte unitária + e2e passando, cobertura medida.
**Autoavaliação:** consigo rodar os testes e2e duas vezes seguidas sem limpar o banco à mão?

## Semana 6 — Documentação, deploy e especialização
**Conceitos-chave:** OpenAPI/Swagger, Dockerfile multi-stage, deploy, GitHub Actions, uma especialização (GraphQL, WebSockets ou filas).
**Docs:** [OpenAPI](https://docs.nestjs.com/openapi/introduction) · [GraphQL](https://docs.nestjs.com/graphql/quick-start) · [Gateways](https://docs.nestjs.com/websockets/gateways) · [Queues](https://docs.nestjs.com/techniques/queues)

- [ ] D1 — `@nestjs/swagger` em `/api`
- [ ] D2 — Dockerfile + docker-compose (API + banco)
- [ ] D3 — Deploy (Render, Railway ou Fly.io)
- [ ] D4 — CI com GitHub Actions rodando testes a cada push
- [ ] D5 — Especialização + 1 funcionalidade
- [ ] D6 — README completo (arquitetura, execução, diagrama) + demo de 2 min
- [ ] D7 — Revisão "olhar de recrutador"
  - [ ] Criar uma classe base de erro de domínio (ex.: `DomainException`) e fazer os erros herdarem dela, para o `DomainFilter` capturar só a base, sem listar cada erro novo no `@Catch` — *se não for resolvido antes*
  - [ ] Refresh token em cookie `HttpOnly`, com a sessão no banco ou no Redis, e rotas de renovar e logout
  - [ ] Levar a regra de acesso às tarefas para a entidade `Task`: `createFromDatabase(data, user)` recusa quem não é dono nem admin, `update` exige o dono e `deleteTask` recebe a `Task`, não o id. Avaliar com calma o preço (todo carregamento passa a exigir um usuário). O `requests/semana-4/dia-6.sh` deve continuar passando

**Entrega final:** API publicada, documentada, testada, com CI e README profissional.

---

## Diário de estudo
<!-- Ex.: 2026-12-14 · S1D1 · Entendi X. Dúvida: Y. -->
