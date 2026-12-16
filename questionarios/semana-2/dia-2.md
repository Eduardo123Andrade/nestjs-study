# Semana 2 · Dia 2 — Guard com `x-api-key`

**Data:** 2026-12-16
**Tópicos:** `CanActivate`, `ExecutionContext` (`switchToHttp().getRequest()`), `UnauthorizedException` × `false` (403), `@UseGuards` em rota/controller, classe × instância, `APP_GUARD`

---

## Parte 1 — Exercício

### `ApiKeyGuard`: rota → controller → global

**Minha resposta:** tudo feito. O guard ficou em `src/guards/api-key.guard.ts` e a chave em `utils/constants/api-key.constant.ts`. Para devolver 401, o guard lança `UnauthorizedException`. Testado em uma rota, depois no controller e por fim registrado como global com `APP_GUARD` no `AppModule`.

**Avaliação:** ✅ Lançar a exceção era a resposta para o 401. Ir além e testar o `APP_GUARD` foi bom: ele é o tema da Semana 4.

Pontos da revisão:
- Com o `APP_GUARD`, o guard vale para **todas** as rotas, então o `/reports/summary` deixou de estar aberto (item 5 do exercício). Para ter um guard global com exceções, é preciso um decorator que marque a rota (`@Public()`) e o `Reflector` no guard: D5 e Semana 4.
- `!xApiKey ||` é redundante, porque `undefined !== API_KEY` já é `true`.
- A mensagem `Missing x-api-key` também aparece quando a chave existe mas está errada. Use algo como `Invalid or missing x-api-key`.
- Ficaram imports sem uso (`UseGuards`, `ApiKeyGuard`) e o `@UseGuards(new ApiKeyGuard())` comentado no `TasksController`.

**Complemento:** comparar segredos com `!==` vaza informação pelo tempo de resposta: a comparação para no primeiro caractere diferente. Em produção, use `crypto.timingSafeEqual` (com buffers do mesmo tamanho) ou compare hashes.

---

## Parte 2 — Perguntas

### 1. Por que `false` dá 403 e não 401? Qual é o certo para "não mandou credencial"?

**Minha resposta:**
> quando o canActive restorna false o nest nega a requisicao, a resposta 403 padrao significa que o servidor recebeu o request, mas se recusa a autorizar o acesso (acesso negado).
> ja nossa resposta 401 significa que o usuario nao esta autenticado, em outras palavras, seria preciso "Fazer login" para acessar o recurso

**Avaliação:** ✅

**Complemento:** o `false` não diz **por que** o acesso foi negado, então o Nest usa o caso genérico, o 403 (`ForbiddenException`). Quem sabe o motivo é o guard, e por isso ele lança a exceção certa: **401** para "não sei quem você é" (credencial ausente ou inválida) e **403** para "sei quem você é, mas você não pode" (ex.: role errada, na Semana 4).

### 2. `@UseGuards(ApiKeyGuard)` × `@UseGuards(new ApiKeyGuard())`

**Minha resposta:**
> a diferenca pratica é a instancia, com o new, eu crio uma instancia local para cada vez que o controller for instanciado e para quantas vezes o new for usado em outros controllers, ja usando apenas o ApiKeyGuard, é feito via DI, com apenas uma instancia para cada vez que um controller o chamar (Vao chamar sempre a mesma instancia)

**Avaliação:** ⚠️ Mencionou a DI, mas o foco no número de instâncias não é a diferença que importa, e há um erro.

**Complemento:**
- **O ponto principal é a injeção de dependências.** Passando a classe, o Nest cria o guard pelo injetor do módulo e consegue injetar o que o construtor pedir (`ConfigService` na Semana 3, `Reflector` no D5, `JwtService` na Semana 4). Com `new`, o guard fica fora da DI: você teria que passar as dependências na mão, e em geral não tem acesso a elas ali.
- **Correção:** o `new` dentro do decorator roda **uma vez**, quando a classe é definida (decorators são avaliados no carregamento do módulo), e não a cada vez que o controller é instanciado. Cada `new` escrito gera uma instância, e só.
- O `new` serve quando o guard é configurável e não tem dependências, por exemplo `new RateLimitGuard(10)`.

### 3. Com o `LoggerMiddleware` e o guard ativos, se a chave estiver errada, o log aparece?

**Minha resposta:**
> o LoggerMiddleware é um middleware e middleware são executados antes dos guards

**Avaliação:** ⚠️ A ordem está certa, mas a pergunta era se o log aparece, e a resposta não diz.

**Complemento:** **aparece, com status 401.** O middleware roda antes do guard e registra o listener de `finish`. O guard lança a exceção, o filtro de exceções a transforma em resposta 401, a resposta é enviada e o `finish` dispara. Se o log fosse feito antes do `next()`, ele também apareceria, mas sem saber o status.

---

## Resumo do dia

- O guard responde "pode seguir?". `true` deixa passar e `false` vira 403 genérico. Para controlar o status, lance a exceção.
- 401 = não autenticado (quem é você?). 403 = autenticado, mas sem permissão.
- O guard tem o `ExecutionContext`: sabe classe e handler, ao contrário do middleware.
- Passe a classe em `@UseGuards` para ter DI. O `new` é avaliado uma vez e fica fora da DI.
- `APP_GUARD` torna o guard global **com** DI (diferente de `app.useGlobalGuards(new ...)`). Para abrir exceções, use metadados + `Reflector`.
- O middleware loga até as requisições barradas pelo guard, porque o log está no `finish`.

## Pendências
- [x] Decidir o escopo do guard → voltou para `@UseGuards(ApiKeyGuard)` no `TasksController` (o `/reports` está aberto de novo)
- [x] Remover o `!xApiKey ||`, ajustar a mensagem da exceção e limpar os imports e o comentário no controller
