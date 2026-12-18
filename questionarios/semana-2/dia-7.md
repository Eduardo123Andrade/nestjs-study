# Semana 2 · Dia 7 — Validar o desenho com `console.log`

**Data:** 2026-12-17
**Tópicos:** ordem real do ciclo da requisição, `next()` do Express × evento `finish`, caminho de erro pelos interceptors, resolução dos argumentos do handler, `ExecutionContext` × middleware

---

## Parte 1 — Experimento

**Montagem (feita pelo Claude, a pedido):** logs `[D7]` em cada etapa:
- middleware: ao entrar, depois do `next()` e no `finish`;
- guard;
- interceptor global e um interceptor de controller criado só para o teste;
- um pipe global registrado depois do `ValidationPipe`;
- `@CurrentUser()`;
- handler, service e os três filtros.

Dois headers de teste: `x-d7-deny` (o guard faz `return false`) e `x-d7-boom` (o interceptor de ida lança um `Error`). Todo esse código foi removido no fim do dia.

**Resultado dos 10 curls:**

| # | Cenário | O que os logs mostraram | Bateu com o desenho? |
|---|---|---|---|
| 1 | caminho feliz `GET /tasks/1` | middleware → guard → interceptors → pipe → handler → service → interceptors (volta) → `finish` | ✅ * |
| 2 | `GET /tasks` com `@CurrentUser()` | `@CurrentUser()` e o pipe rodam antes do handler. O argumento `custom` chegou antes do `query` | ✅ * |
| 3 | sem chave → 401 | guard → `HttpExceptionFilter`, sem interceptors | ✅ |
| 4 | `return false` → 403 | guard → `HttpExceptionFilter` ("Forbidden resource") | ✅ (corrigido no D6) |
| 5 | body inválido → 400 | nem o pipe D7 nem a primeira linha do `createTask` aparecem. **Os dois interceptors veem o erro** antes do filtro | ⚠️ ver abaixo |
| 6 | body válido → 201 | interceptors: ida global → controller, volta controller → global | ✅ |
| 7 | service → 404 | interceptor do controller vê o erro, depois o global, depois o `HttpExceptionFilter` | ✅ |
| 8 | domínio → 409 | mesmo caminho, tratado pelo `DomainFilter` | ✅ |
| 9 | `Error` no interceptor de ida → 500 | o handler não roda, **o interceptor global (de fora) vê o erro**, depois o `DefaultExceptionFilter` | ⚠️ ver abaixo |
| 10 | rota pública | o guard global roda, lê o `@Public()` e libera | ✅ |

\* Os testes 1 a 4 rodaram numa compilação anterior (o `start:dev` reiniciou no meio, e o PID mudou). Por isso o interceptor global não aparece neles.

**O que o experimento corrigiu:** o diagrama de referência do Dia 6 mandava o erro do pipe e do interceptor de ida **direto para o filtro**. Os testes 5 e 9 mostraram que só o **middleware e o guard** mandam o erro direto. Tudo o que roda depois dos interceptors volta pelo caminho de erro dos interceptors de fora antes de chegar ao filtro. O `dia-6.md` e a página do diagrama foram corrigidos.

**Achado em todos os testes:** o `finish` é sempre o último log, com o status final, em todos os caminhos, inclusive nos erros.

---

## Parte 2 — Perguntas

### 1. Por que "middleware → depois do `next()`" aparece logo depois do guard?

**Minha resposta (primeira):**
> quando o handler termina o express manda a mensagem pro middleware avisando que a requisicao terminou.

**Avaliação:** ⚠️ Está certo sobre o `finish`, mas responde outra pergunta. A pergunta era por que o código depois do `next()` roda **antes** dos interceptors.

**Pergunta de apoio:** em que ordem aparecem `A`, `B` e `depois`, numa função `async` chamada sem `await`?

**Minha resposta:**
> A, depois, B

**Avaliação:** ✅

**Complemento:** o `next()` funciona como uma função `async` chamada sem `await`. O Nest executa a cadeia de forma síncrona até o primeiro `await` interno (logo depois dos guards). Nesse ponto o controle volta para o middleware, e o resto (interceptors, pipes, handler) continua depois. Um `performance.now()` logo depois do `next()` mediria só até o guard. Por isso o `LoggerMiddleware` precisa do `res.on('finish')`. No Express o middleware **não é uma cebola**, diferente do Koa com `await next()`.

### 2. Por que `custom` antes de `query`, `body` antes de `param`, e o metatype `Object` no `@CurrentUser()`?

**Minha resposta:**
> ao mesmo tempo, e Object porque a interface some na compilação

**Avaliação:** ✅

**Complemento:** o Nest resolve os argumentos do handler **em paralelo**, e o `ValidationPipe` é assíncrono, então termina primeiro quem valida mais rápido. Nunca dependa da ordem entre argumentos. O `Object` confirma o complemento da pergunta 4 do Dia 5: o `ValidationPipe` não tem classe para validar uma `interface`.

---

## Autoavaliação da semana

### Guard ou middleware: qual tem acesso a qual handler vai rodar? Por quê?

**Minha resposta:**
> o guard, porque recebe o ExecutionContext e sabe qual handler vai rodar

**Avaliação:** ✅

**Complemento:** o middleware recebe só `req`, `res` e `next`, a mesma assinatura do Express. Ele não tem `getHandler()` nem `getClass()`, e por isso não consegue ler metadata com o `Reflector`. Um `@Public()` não funcionaria num middleware. Essa é a razão concreta para autenticação ficar num guard: a regra depende de **qual rota** vai rodar, e só o `ExecutionContext` sabe disso.
