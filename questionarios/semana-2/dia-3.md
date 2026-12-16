# Semana 2 · Dia 3 — Interceptor `{ data, timestamp }`

**Data:** 2026-12-16
**Tópicos:** `NestInterceptor`, `CallHandler`, `next.handle()`, RxJS (`map`, `tap`, `catchError`), `APP_INTERCEPTOR` × `useGlobalInterceptors`, 204 sem body, `@Res()` e o modo library-specific

---

## Parte 1 — Exercício

### `TransformResponseInterceptor`

**Minha resposta:** código entregue: interceptor genérico (`NestInterceptor<T, Response<T>>`) com `map` que devolve `{ data, timestamp, duration }`, registrado globalmente com `APP_INTERCEPTOR`.

> usar o APP_INTERCEPTOR no app.module, aplica o interceptor de maneira global, assim como o app.useGlobalInterceptors() na main. a diferenca consiste em, ao aplicar no app.module, deixamos o nest responsavel pela DI, caso a classe precise, se usarmos direto na main, nos vamos ser responsaveis por passar as dependencias diretamente no construtor da classe, pois vai estar fora do contexto dos modulos do next. Mantive no app module, mesmo que a classe nao tenha dependencia externa, para manter o padrao da ferramenta visto que do jeito que esta nao vai afetar negativamente e é uma recomendacao da documentacao

**Avaliação:** ✅ A justificativa do `APP_INTERCEPTOR` está certa: ele entra na DI.

Pontos da revisão:
- **`@Res()` esquecido no `getTaskById`:** com `@Res()`, o Nest entrega a resposta para você e ignora o `return`. Como o `res` não é usado, o `GET /tasks/:id` fica **pendurado**.
- **`duration` no body:** o tempo de execução é dado de observabilidade, não faz parte do contrato da resposta. O lugar dele é um `tap` que loga (experimento C). `map` transforma, `tap` observa.
- Sobras de debug: `Logger.debug('oi', ...)`, o `catchError` comentado e o import sem uso (o lint aponta).
- A interface `Response<T>` tem o mesmo nome do `Response` do Express, que o controller já importa. Um nome como `ApiResponse<T>` evita a confusão, e exportá-la permite reutilizar o tipo.
- O retorno de `intercept` pode ser só `Observable<ApiResponse<T>>`. O `| Promise<...>` da interface é opcional.

---

## Parte 2 — Experimentos

### A. Erro (404) vem embrulhado?

**Minha resposta:**
> Não do jeito que esta o interceptor executa apenas quando o handler nao dispara uma execao. para que o interceptor trate uma execao precisamos passar no pipe um catchError

**Avaliação:** ✅

**Complemento:** o erro sai do Observable como **notificação de erro**, e o `map` só age em **valores**. O `catchError` funcionaria, mas padronizar respostas de erro é o papel do **exception filter** (D4). No interceptor, o `catchError` serve mais para traduzir erros (ex.: erro de banco → `NotFoundException`) ou logar.

### B. `DELETE` com `@HttpCode(204)`

**Minha resposta:**
> chegou undefined, e como o handler esta configurado para retornar 204, o interceptor respeita a configuracao e nao retorna retorna nada mesmo que o map tenha sido executado

**Avaliação:** ⚠️ O `map` rodou, sim, mas quem descarta o body não é o interceptor.

**Complemento:** o interceptor **não sabe** do 204. Ele devolveu `{ data: undefined, timestamp }` normalmente. Quem descarta o body é a camada HTTP: pela especificação, a resposta **204 No Content** não tem body, e o Node/Express o removem na hora de enviar.

### C. Tempo do interceptor × `LoggerMiddleware`

**Minha resposta:**
> o tempo do LoggerMiddleware é maior pois pega a requiscao de ponta a ponta, passando pelo proprio middleware, guard, interceptor. Ja o interceptor executada apenas antes do handler e pos o handler.

**Avaliação:** ✅

**Complemento:** a medida do interceptor inclui os **pipes** (o `ValidationPipe` roda depois dos interceptors, antes do handler) e o handler. Fica de fora tudo o que vem antes (middlewares, guards) e o que vem depois do `map` (serialização e envio da resposta).

### D. Sem `x-api-key`, o interceptor roda?

**Minha resposta:**
> o interceptor nao roda, pois o guard negou a requisicao

**Avaliação:** ✅ Guards rodam antes dos interceptors. Se o guard barra, a cadeia para ali e a exceção vai direto para o filtro.

---

## Parte 3 — Perguntas

### 1. Por que `intercept` retorna um `Observable`?

**Minha resposta:**
> pois ele pode ser usado para lidar com stream de dados de maneira Lazy, executado apenas quando chamado, podemos encadear operadores. dessa maneira o Nest consegue lidar melhor com o volume de respostas da API de maneira deterministica

**Avaliação:** ⚠️ "Lazy" e "encadear operadores" são o centro, mas a parte do "volume de respostas de maneira determinística" não se sustenta.

**Complemento:**
- **Agir depois:** o Observable é o que permite ao interceptor rodar código **depois** do handler, encadeando operadores no resultado.
- **Lazy:** o handler só executa quando o Observable é assinado. Por isso o interceptor pode decidir **não** chamar o handler (pergunta 2).
- **Formato único:** handler síncrono, `async` ou que devolve stream, tudo vira Observable.
- **Operadores prontos:** `timeout`, `retry`, `catchError` e `tap` vêm de graça.

### 2. E se o interceptor não chamar `next.handle()`?

**Minha resposta:**
> o handler nao vai ser executado e a requisicao vai ficar presa

**Avaliação:** ⚠️ O handler não roda, certo. Mas a requisição não fica presa necessariamente.

**Complemento:** o interceptor precisa retornar **algum** Observable, e o valor que ele emitir vira a resposta. Ex.: `return of(cached)`. Esse é o uso intencional: **cache** (o `CacheInterceptor` do Nest faz isso), resposta de manutenção, mock. A requisição só fica presa se o Observable retornado nunca emitir.

### 3. `@Res()` + `res.json(...)`: o interceptor embrulha?

**Minha resposta:**
> o interceptor nao vai alterar a resposta sobreescripa pelo @Res

**Avaliação:** ✅ Certo, mas falta o porquê.

**Complemento:** ao injetar `@Res()`, o Nest entra no **modo library-specific**: a resposta é responsabilidade sua, e o valor retornado pelo handler é ignorado. O `res.json()` escreve direto no socket, fora do Observable, então o `map` não tem o que transformar. O efeito colateral é o que aconteceu no `getTaskById`: com `@Res()` e sem `res.json()`, ninguém envia a resposta. Para usar o `res` só para mexer em headers ou cookies sem perder o fluxo do Nest, existe `@Res({ passthrough: true })`.

---

## Resumo do dia

- O interceptor envolve o handler: o código antes de `next.handle()` roda antes, e os operadores no Observable rodam depois.
- `map` transforma a resposta, `tap` observa (log, métricas). Duração vai para o log, não para o body.
- Erros não passam pelo `map`. Resposta de erro padronizada é papel do exception filter (D4).
- O 204 sem body é regra do HTTP, aplicada pelo Node/Express, não pelo interceptor.
- Não chamar `next.handle()` é o mecanismo de cache: o Observable retornado vira a resposta.
- `@Res()` tira a resposta do controle do Nest. Use `passthrough: true` se só precisar de headers ou cookies.
- `APP_INTERCEPTOR` = global com DI. `useGlobalInterceptors(new ...)` = global fora da DI.

## Pendências
- [x] Remover o `@Res()` do `getTaskById` (a rota estava pendurada)
- [x] Tirar o `duration` do body e logar com `tap`
- [x] Bug na primeira versão do `tap`: o `now` era calculado **antes** de `next.handle()`, ou seja, antes do handler rodar, e o tempo saía sempre ~0 ms. Corrigido movendo o `performance.now()` para dentro do `tap`, que só roda quando o handler emite
- [x] Remover o `Logger.debug('oi')` e o `catchError` comentado
- [x] Manter um único registro do interceptor (ficou o `APP_INTERCEPTOR`; com ele também no `@UseInterceptors` do controller, a resposta saía embrulhada duas vezes)
- [x] Remover o import sem uso de `catchError`
- [x] Renomear `Response<T>` para `ApiResponse<T>` e exportar
- [x] Trocar o `Logger.log` estático por `new Logger(...)` com contexto
