# Semana 2 · Dia 5 — Custom decorators

**Data:** 2026-12-17
**Tópicos:** `createParamDecorator`, `ExecutionContext`, declaration merging no `Express.Request`, `Reflector.createDecorator`, `getAllAndOverride` × `getAllAndMerge`, guard global (`APP_GUARD`), `applyDecorators`

---

## Parte 1 — Exercícios

### 1. `@ApiKey()` (decorator de parâmetro) + extra `@ApiKey('masked')`

**Minha resposta:** código entregue: `createParamDecorator` lendo o header, argumento tipado `'masked' | 'clean'` com padrão `'clean'` e máscara fixa `****************`. O helper `getApiKey()` faz o narrowing com `typeof apiKey !== 'string'` e lança 401, e é usado pelo guard e pelo decorator.

**Avaliação:** ✅ Depois de três rodadas.

Problemas pelo caminho:
- ⚠️ `apiKey: string` no handler, quando o header é `string | string[] | undefined`. Depois virou `as string` dentro do decorator, e o modo `masked` devolvia `****` mesmo sem chave.
- ⚠️ A mensagem do guard ficou trocada ("Missing" para uma chave errada) e havia um `Logger` importado sem uso.

**Complemento:**
- O `createParamDecorator` infere o tipo do argumento a partir do **primeiro parâmetro da factory**, então `@ApiKey('xpto')` vira erro de compilação. Com `_: unknown`, aceitaria qualquer coisa.
- O decorator só verifica se a chave **existe**, não se é **válida**. Numa rota sem guard, uma chave errada passaria. Quem garante a segurança é só o guard.
- O decorator de parâmetro é resolvido depois dos guards e dos interceptors (antes), junto com os pipes. A exceção lançada nele é capturada pelos filtros porque toda essa cadeia roda dentro da zona de exceções do Nest.

### 2. `@CurrentUser()`

**Minha resposta:** código entregue: o guard identifica o usuário e grava em `request.user`, o `@CurrentUser()` lê de lá, e `AuthenticatedUser` entra no `Express.Request` por declaration merging (`types/express.d.ts`).

**Avaliação:** ⚠️ O conceito chegou, mas a primeira versão tinha problemas de design.

Problemas da primeira versão:
- 🔴 A API key virou o `id` do usuário (credencial misturada com identidade). As chaves eram `'1'`, `'2'` e `'3'`.
- 🔴 Para fazer as chaves novas passarem pela constante antiga, a validação usava `apiKey.includes(API_KEY)`. Assim `hackervalid-api-keyxyz` passava pela validação e caía num **404**.
- ⚠️ `getUserById(request)` relia o header, e um usuário não encontrado gerava `NotFoundException` em vez de 401.
- `user: any` no controller, imports sem uso, `import {}` vazio, `import` sem `type` de um `.d.ts`.

**Minha justificativa para manter `validateApiKey` no guard:**
> eum projeto real que use API_KEY eu validaria a chave antes de buscar o usuario, veria se foi expirda, se foi a nossa aplicacao que gerou e afins. como é uma string simples nao quero complicar essa validacao e como isso é responsabilidade do guard validar a api eu deixei essa funcao, caso passe eu chamaria um servico de cache ou o banco para saber se aquele usuario existe (ai entra a funcao get user)

**Avaliação da justificativa:** ✅ É um design válido: primeiro uma validação barata, sem consulta (formato, assinatura, expiração), depois a busca. Faltava só fazer a checagem certa (`startsWith`, como os prefixos `sk_live_` e `ghp_`) e devolver 401 também quando o usuário não existe.

**Ajustes (feitos pelo Claude, a pedido):**
- `getUserByApiKey(apiKey)` devolve `AuthenticatedUser | undefined`, e o guard transforma isso em 401.
- `API_KEY` passou a se chamar `API_KEY_PREFIX = 'valid-api-key-'`.
- O `@CurrentUser()` lança 401 se não houver `request.user`, coerente com o `@ApiKey()`.
- Limpeza de imports, do `any` e do `console.log`.

### 3. `@Public()` + guard global

**Minha resposta:** código entregue: `ApiKeyGuard` registrado com `APP_GUARD` e `@Public()` criado com `Reflector.createDecorator<boolean>` e `transform(value = true)`. O guard usa `getAllAndOverride(Public, [handler, class])`, e `@Public(false)` num método protege uma rota dentro de um controller público.

**Avaliação:** ✅ Também colocou `@Public()` no `ReportsController` para preservar o comportamento que já existia.

Problemas pelo caminho:
- ⚠️ A primeira versão lia só o handler (`reflector.get`).
- 🔴 `key: ''`: o `createDecorator` faz `options.key ?? uid(21)`, então a string vazia vira a chave de verdade e pode colidir com outro decorator. Sem `key`, o Nest gera um id único.

**Complemento:**
- **Seguro por padrão:** com o guard global, esquecer o decorator dá 401, e não uma rota exposta.
- **401 × 403:** autenticação ("quem é você?") é diferente de autorização ("você pode?").
- **API keys reais** são guardadas como hash (SHA-256), mostradas uma única vez, e o prefixo fica em texto puro. Comparar segredos com `===` pode abrir espaço para *timing attack* (`crypto.timingSafeEqual`).

### 4. Bônus: `applyDecorators`

**Minha resposta:** código entregue: `DeleteDecorator()` = `Delete(':id')` + `HttpCode(204)`.

**Avaliação:** ⚠️ A primeira versão usava `Get(':id')`. O `DELETE /tasks/:id` sumia e virava um segundo `GET /tasks/:id`. O `tsc` e o lint não pegam esse erro, só um teste.

**Complemento:** o `applyDecorators` faz sentido para juntar decorators que **expressam uma regra** (ex.: `@AdminOnly()` = guard + roles + docs), não só para economizar linhas. Esconder o verbo HTTP atrapalha a leitura da rota.

---

## Parte 2 — Perguntas

### Pergunta extra: rota pública pode ter usuário opcional?

**Minha resposta:**
> se a rota é publica ela nao precisa de APIKEY, se a rota precisa de APIKEY ela nao deve ser publica

**Avaliação:** ✅ É uma decisão válida e coerente com o `@CurrentUser()` lançando 401.

**Complemento:** existe um terceiro estado comum, a **autenticação opcional**. Exemplo: um feed público que fica personalizado se o usuário estiver logado. Nesse caso o guard não barra, só preenche o `request.user` se houver chave.

### Por que a API key não deveria ser uma coluna em `users`?

**Minha resposta:**
> se eu colocar essa coluna na tabela users significa que o user so vai ter uma api key, se a API for opcional no sistema, essa coluna sempre vai ser nula, se for obrigatoria e gerarmos quando cadastrar o usuario, porem o usuario continuaria podendo ter apenas uma API_KEY, uma tabela centralizamos a responsabilidade da api_key, podemos ter mais de uma chave por usuario, conseguimos lidar com indexes se necessario tempo de expiracao, permissoes e varias outras funcionalidades que o sistema vier a ter

**Avaliação:** ✅ Faltou só a revogação e a rotação.

**Complemento:** com uma coluna, trocar a chave derruba na hora todos os sistemas que usam a antiga. Com uma tabela, a rotação acontece sem derrubar nada: cria a nova, o cliente migra, e a antiga é revogada. Colunas típicas da tabela: `user_id`, `name`, `prefix`, `key_hash` (unique), `scopes`, `expires_at`, `revoked_at`, `last_used_at`.

### 1. Por que o `@CurrentUser()` depende de o guard rodar antes? Em que ponto o decorator de parâmetro executa?

**Minha resposta:**
> pois o guard valida se aquela request e validada
> e o guard executado apos o middleware ja o current user é executado apos o interceptor chamar
> o next.handler()

**Avaliação:** ✅ O momento está certo. A dependência ficou mal explicada.

**Complemento:** a dependência não é só porque o guard *valida*. É porque o guard **escreve** o `request.user`, e o decorator só **lê**. Sem o guard antes, não há nada para ler. Quanto ao momento: os argumentos do handler (decorators de parâmetro + pipes) são resolvidos quando o interceptor chama `next.handle()`, imediatamente antes do handler.

### 2. `getAllAndOverride` × `getAllAndMerge`

**Minha resposta:**
> Override: retornar o primeiro valor definido respeitando a ordem dos alvos passados
> (usado quando a rota deve substituir o a regra do controller)
>
> Merge: coleta os dados de todos os alvos e combina os valores
> (usado quando a rota adiciona a regra do controller)

**Avaliação:** ✅

**Complemento:** exemplos concretos:
- **Override:** `@Public()`. O método decide sozinho e ignora a classe.
- **Merge:** `@Roles()`. Com `@Roles('user')` na classe e `@Roles('admin')` no método, o resultado é `['user', 'admin']`. O merge concatena arrays e combina objetos.

### 3. `@Public()` na classe, um método protegido: como e por quê?

**Minha resposta:**
> varia com que o decorator recebesse um parametro e usuaria o getAllAndOverride
> para que a regra da rota tenha preferencia a regra do controller

**Avaliação:** ✅ Faltou o detalhe que faz funcionar.

**Complemento:** o `getAllAndOverride` devolve o primeiro valor **`!== undefined`**. Um `false` no método **não é pulado**, então vence o `true` da classe. Com `if (!result)` no lugar de `!== undefined`, o `@Public(false)` não teria efeito.

### 4. Um decorator de parâmetro pode passar por um pipe? Como?

**Minha resposta:**
> sim, podemos passar diretametne no decorator @CurrentUser(new ParseUserPipe()) user: AuthenticatedUser,
> ou globalmente
>
> ```ts
> app.useGlobalPipes(
>   new ValidationPipe({
>     validateCustomDecorators: true,
>     whitelist: true,
>   }),
> );
> ```

**Avaliação:** ✅ E sabia do `validateCustomDecorators`, que fica desligado por padrão.

**Complemento:** o `ValidationPipe` valida pelo **metatype** do parâmetro. `AuthenticatedUser` é uma `interface` e desaparece na compilação, então o metatype vira `Object` e nada é validado. Para o `ValidationPipe` validar, o tipo precisa ser uma **classe** com decorators do class-validator, ou então a validação pode usar um schema (Standard Schema).
