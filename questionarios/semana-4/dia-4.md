# Semana 4 · Dia 4 — Guard global + `@Public()`

**Data:** 2026-12-30
**Tópicos:** `APP_GUARD`, `Reflector`, herança do `AuthGuard('jwt')`, `super.canActivate`, *fail closed*, 401 × 403 × 404, ordem dos guards globais

---

## Parte 1 — Conceitos

### 1. Se você esquecer o `@UseGuards` num controller novo, o que acontece? E, com guard global, se esquecer o `@Public()`? Qual erro você prefere?

**Minha resposta:**
> vai ficar publico, com guard global fica privado

**Avaliação:** ✅ Faltou a preferência. Esquecer o `@Public()` gera um 401 que se nota no primeiro teste, e esquecer o `@UseGuards` deixa a rota aberta em silêncio. O guard global falha fechado (*fail closed*).

### 2. Quem chama o `handleRequest`, e em qual método entra a checagem do `@Public()`? Por que não no `handleRequest`?

**Minha resposta:**
> o UseGuard chama o handleRequest. Nao sei qual metodo entra a checagem do public, mas nao da prafzer no handle request,
> pois ele iria passar um user undefined pro jwt (nao lembro ao certo o que falamos ontem)

**Avaliação:** ⚠️ O `@UseGuards` só registra o guard. O caminho é: Nest → `canActivate()` → Passport → strategy → `handleRequest()`. A checagem entra no `canActivate`, antes do Passport.

**Correção da pergunta:** daria para checar no `handleRequest`, que recebe o `context` como 4º parâmetro. Só não é o melhor lugar, porque a strategy já teria rodado à toa.

### 3. Numa rota `@Public()` com token válido, o que vem no `request.user`? E com token expirado, 200 ou 401?

**Minha resposta:**
> vem o o sub normalmente, deveria responder 200 a rota é public

**Avaliação:** ⚠️ O 200 está certo. Mas o `canActivate` libera antes do Passport, então ninguém lê o token e o `request.user` fica `undefined`.

### 4. `GET /banana`, sem token e com o guard global: 401 ou 404?

**Minha resposta:**
> 401

**Avaliação:** ❌ É 404. O guard só roda depois que o Nest encontra um handler, e `/banana` não tem nenhum. O middleware roda.

### 5. O `/reports/summary` deve continuar público?

**Minha resposta:**
> nao. tras info de usuarios

**Avaliação:** ✅ Com um ajuste no motivo: ele devolvia só o total de tarefas de todos os usuários. Não eram dados pessoais, mas era informação interna. **Decisão:** exige token e devolve o total do próprio usuário.

---

## Parte 2 — Implementação

- `JwtAuthGuard` com `Reflector` no construtor (`super()` obrigatório) e o `canActivate` sobrescrito.
- Guard registrado com `APP_GUARD` no `AppModule`; `@UseGuards` removido do `TasksController`.
- `getStats` (total geral) removido; o `/reports/summary` usa o `getStatsByUser`.

**Erro no caminho:** a primeira versão terminava com `return isPublic`. Nas rotas protegidas isso devolvia `undefined`, o Passport não rodava e todos receberiam 403, até com token válido. A correção foi `return super.canActivate(context)`.

---

## Parte 3 — Fechamento

### 1. Por que um guard que devolve um valor *falsy* gera 403, e não 401?

**Minha resposta:**
> pq o servidor considera que quem fez a request nao tem permissao

**Avaliação:** ✅ O guard só disse "não pode passar", sem o motivo, e o Nest lança `ForbiddenException`. Para o 401, o guard precisa lançar `UnauthorizedException`.

### 2. O que o cliente recebe se alguém usar `@CurrentUser()` numa rota `@Public()`, mesmo mandando um token válido?

**Minha resposta:**
> vai receber erro, pois o user vai ta undefined

**Avaliação:** ✅ O erro é um 401, lançado pelo próprio `@CurrentUser()`. Confunde, porque a rota é pública e o token é válido: os dois decorators não combinam.

### 3. A ordem entre o `JwtAuthGuard` e um `RolesGuard` global importa? O que acontece se o `RolesGuard` rodar primeiro?

**Minha resposta:**
> importa, primeiro valida o token e depois as permissoes

**Avaliação:** ✅ Faltou a consequência: com o `RolesGuard` primeiro, o `request.user` ainda é `undefined`. As rotas com papel exigido dariam 403 até para um ADMIN, ou 500 se o guard ler `user.role` sem conferir. No mesmo módulo, os `APP_GUARD` rodam na ordem em que são registrados.

---

## Testes por HTTP

| Teste | Resultado |
|---|---|
| `/tasks` sem token, ou com `Bearer lixo` | 401, `Token ausente ou inválido` |
| `/tasks` com token expirado | 401, `Sua sessão expirou, faça login novamente` |
| `/tasks` com token válido | 200 |
| `/auth/login` sem token, com `Bearer lixo` ou com token expirado | 200 |
| `/banana` sem token | 404 |
| `/reports/summary` sem token | 401 |
| `/reports/summary` de A (1 tarefa) e de B (nenhuma) | `total: 1` e `total: 0` |
