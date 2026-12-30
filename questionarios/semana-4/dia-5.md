# Semana 4 · Dia 5 — Roles (USER/ADMIN)

**Data:** 2026-12-30
**Tópicos:** `@Roles()`, `RolesGuard`, `getAllAndOverride` × `getAllAndMerge`, `role` no JWT, 401 × 403, ordem dos `APP_GUARD`, enum no Prisma, migration pendente × aplicada

---

## Parte 1 — Conceitos

### 1. O `role` vai no token ou é buscado no banco? Quando um ADMIN rebaixado perde o acesso?

**Minha resposta:**
> vai no token, se for alterado o token fica invalido

E depois, esclarecendo:
> eu tava falando do token ser altrado nao o usuario

**Avaliação:** ✅ Trocar o `role` dentro do token quebra a assinatura (401), e por isso dá para confiar no `payload.role`.

**Complemento:** já o rebaixamento no banco não mexe no token emitido: o acesso dura até ele expirar, no máximo 15 minutos. Buscar no banco cortaria na hora, ao custo de uma consulta por requisição.

### 2. O que acontece com `role: "admin"` no `/auth/register`? Como nasce o primeiro ADMIN?

**Minha resposta:**
> o role é ignorado, nao fazemos nada com essa info e nao usamos spreed para "Salvar por engano". vai ter que nascer via script sql

**Avaliação:** ⚠️ Não é ignorado: dá 400, por causa do `forbidNonWhitelisted`. Não usar spread é uma segunda camada. O script SQL está certo.

### 3. `@Roles('USER')` na classe e `@Roles('ADMIN')` no método: quem entra com merge e com override?

**Minha resposta:**
> getAllAndOverride utilizanodo a permissao do metodo como primeiro item do array. o override vai ser o primeiro elemento e se o usuario nao tiver permissao para quele metodo ja boqueia

**Avaliação:** ✅ Com merge, a lista teria os dois papéis, e um USER entraria no método de ADMIN. O exemplo da S2D5 mostrava como o merge funciona, mas aqui seria uma falha de segurança.

### 4. Rota sem `@Roles()`: o `RolesGuard` libera ou bloqueia? E no `/auth/login`, sem `request.user`?

**Minha resposta:**
> login é publico nao precisa validar role.

**Avaliação:** ✅ Faltou o `GET /tasks`: também libera, basta estar logado. A mesma regra resolve o login, e o `RolesGuard` nem precisa conhecer o `@Public()`.

### 5. O que acontece com um token emitido antes de existir `role`?

**Minha resposta:**
> se for preciso permissao, ela vai ser negada, tera que fazer login novamente

**Avaliação:** ✅ 200 no `/tasks` e 403 no `/reports/summary`. O `validate()` assume `'user'`, o menor privilégio, quando o `role` não vem.

### 6. `@Roles([])`, com a lista vazia, libera ou bloqueia?

**Minha resposta:**
> libera

**Avaliação:** ❌ Bloqueia. Quem escreveu `@Roles` queria restringir, então a lista vazia é um engano e deve falhar fechada. Sem `@Roles()` (`undefined`) é outro caso: ninguém pediu restrição.

---

## Parte 2 — Implementação

- Enum `UserRole` e coluna `role` com `NOT NULL DEFAULT 'user'`. Decisão: **um papel só**, em vez de uma lista.
- `role` da entidade até o `request.user`, passando pelo token.
- `@Roles()` com `Reflector.createDecorator` e `RolesGuard` global, registrado depois do `JwtAuthGuard`.
- `/reports/summary` só para ADMIN, com o total do sistema.

**Erros no caminho:**
- `payload.role.length` no `validate()`: com um token sem `role`, daria 500. O tipo `role: UserRole` escondia o caso, e `role?: UserRole` o revelou.
- `transform` trocando a lista vazia por `['user']`: abriria a rota para os USER e barraria o ADMIN.
- Papel errado respondendo 401: o certo é 403, porque logar de novo não resolve.
- **Migration já aplicada foi apagada.** O arquivo foi restaurado com o mesmo checksum, e o nome do enum foi corrigido por outra migration (`ALTER TYPE ... RENAME`), sem resetar o banco. Antes de apagar uma migration, rode `pnpm prisma migrate status`: pendente pode, aplicada não.

---

## Parte 3 — Fechamento

### 1. `@Roles(['user'])` deveria deixar um ADMIN entrar? Mudar o guard ou listar os dois papéis?

**Minha resposta:**
> melhro ajustar o guard

**Avaliação:** ✅ Faz sentido, porque aqui ADMIN é "USER com mais poder": a regra fica num lugar só, e ninguém esquece o `'admin'` numa lista. O preço é que a rota deixa de dizer sozinha quem entra.

**Situação:** ainda não implementado. Nenhuma rota usa `@Roles(['user'])`, e para "qualquer usuário logado" basta não pôr `@Roles()`.

### 2. Por que o ADMIN recém-promovido levou 403 com o token antigo?

**Minha resposta:**
> pq o token nao foi atualizado, ele deveria fazer login novamente

**Avaliação:** ✅ O token guarda o papel do momento do login.

### 3. O que aconteceria no `/reports/summary` com a ordem dos dois `APP_GUARD` trocada?

**Minha resposta:**
> iria validar primeiro o guard, mas nao teria informaco de usuario, entao daria erro

**Avaliação:** ✅ O erro seria **401 para todos**, até para um ADMIN com token válido: o `RolesGuard` lança `UnauthorizedException` quando não há `request.user`. As rotas sem `@Roles()` continuariam funcionando, o que torna o engano difícil de perceber.

---

## Testes por HTTP

| Teste | Resultado |
|---|---|
| `/reports/summary` sem token | 401 |
| `/reports/summary` como USER | 403 |
| `/reports/summary` como ADMIN | 200, total do sistema |
| ADMIN com token emitido antes da promoção | 403 |
| `role` adulterado no token | 401 |
| Token sem `role` no `/tasks` e no `/reports/summary` | 200 e 403 |
| `/tasks` como USER e como ADMIN | 200 |
| `/auth/login` sem token | 200 |
| `/auth/register` com `role: "admin"` | 400 |
