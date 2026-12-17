# Semana 2 · Dia 4 — Exception filters e exceções próprias

**Data:** 2026-12-16
**Tópicos:** `ExceptionFilter`, `@Catch()`, `ArgumentsHost` (`getRequest`/`getResponse`), `HttpException.getResponse()`, exceção HTTP × exceção de domínio, catch-all, `APP_FILTER` e a ordem dos filtros

---

## Parte 1 — Exercício

### Filtros `HttpExceptionFilter`, `DomainFilter` e `DefaultExceptionFilter`, mais as exceções `TaskNotFoundException` e `CanNotEditException`

**Minha resposta:** código entregue: três filtros globais via `APP_FILTER` (catch-all registrado primeiro), `TaskNotFound` estendendo `NotFoundException`, `CanNotEditException` estendendo `Error`, e a regra "task `done` não pode ser editada".

**Avaliação:** ⚠️ A estrutura estava certa, inclusive a ordem dos filtros, mas havia dois bugs.

Problemas da primeira versão:
- 🔴 `context.getResponse<Request>()` no lugar de `getRequest()` nos três filtros. O genérico só muda o tipo, então o `tsc` não acusa, e o `path` saía `undefined`.
- 🔴 Cast `as { message: string[] }`: o `message` só é array no erro de validação. No 401, no 404 e na rota inexistente é string, e o `getResponse()` pode até ser uma string.
- ⚠️ `readonly status = 409` dentro da exceção de domínio, que assim voltava a conhecer HTTP.
- ⚠️ Envelope de erro dentro de `data`, misturado com o formato de sucesso.
- Log com `error` para 4xx, objeto `{ a: ... }` como segundo argumento, `exception: HttpException` no catch-all, `code` não usado, erro de digitação no nome do arquivo.

**Ajustes (feitos pelo Claude, a pedido):**
- `getRequest()` nos filtros.
- `extractErrors()` normaliza: `message` em array vira `errors`, e qualquer outro formato vira `[]`.
- O 409 passou para o `DomainFilter` (`HttpStatus.CONFLICT`).
- O envelope ficou `{ error: { statusCode, message, errors, path }, timestamp }`, com `sendError()` centralizado em `filters/error-response.ts`.
- `warn` para 4xx, `error` com stack para 5xx, e o catch-all com `exception: unknown`.
- `TaskNotFound` foi renomeada para `TaskNotFoundException`, no arquivo `task-not-found.exception.ts`.

---

## Parte 2 — Experimentos

### A. O 400 de validação preserva o array?

**Minha resposta:**
> Nao preservava, mas para corrigir isso tive que inspecionar o exception.getResponse(), e descobrir o formato que o nest envia:
>
> ```json
> { "message": ["title must be a string", "title should not be empty"], "error": "Bad Request", "statusCode": 400 }
> ```
>
> com isso voce fez uma funcao para formatar a resposta usando extractErrors. isso funciona bem pois é um Filter expecifico, se fossemos deixar generico, teriamos problema de manutenabilidade

**Avaliação:** ✅

**Complemento:** `exception.message` e `exception.getResponse()` são coisas diferentes. O `message` é a string da `Error` (`"Bad Request Exception"`). O `getResponse()` é o body que o Nest enviaria. Para saber o formato, é preciso inspecionar o `getResponse()`, e foi o que você fez.

### B. `throw new Error('boom')` sem e com catch-all

**Minha resposta:**
> sem o catch all: `{"statusCode":500,"message":"Internal server error"}`
> com o catch all: `{"error":{"statusCode":500,"message":"Ocorreu um erro interno","errors":[],"path":"/reports/summary"},"timestamp":"2026-12-16T23:38:52.804Z"}`
>
> sem o catch all o nest vai lidar por conta propria do erro, mas nao vai ter o contrato esperado pelo client

**Avaliação:** ✅ Faltou só dizer o que aparece no log.

**Complemento:** o filtro padrão do Nest **já esconde** a mensagem do cliente (`Internal server error`) e loga o stack com o contexto `ExceptionsHandler`. O catch-all não existe para "não vazar", porque o padrão já não vaza. Ele existe para manter o **contrato** da resposta e controlar o log.

### C. O 401 do guard e o `/banana` passam pelo filtro?

**Minha resposta:**
> sim, pois o filter "observa"tudo desde o inicio da request ate o final incluse o 404 de rota inexistente que o HttpNotFound do proprio nest

**Avaliação:** ✅

**Complemento:** a camada de exceções envolve guards, interceptors, pipes e o handler. Para rotas inexistentes, o Nest registra um handler de "not found" que lança `NotFoundException` (`Cannot GET /banana`), e por isso o filtro global também vê esse erro.

### D. Inverter a ordem dos filtros

**Minha resposta:**
> a ordem de insert deve ser do mais ambrangente pro menos, o nest olha de baixo pra cima, entao quanto mais especifico for o Filter mais ao final deve estar no provider assim o nest descarta todos que nao dao match e deixa pro Filter certo tratar, ou pro catch all se nao encontrar nenhum

**Avaliação:** ✅

**Complemento:** o Nest **não procura o filtro mais específico**. Ele percorre a lista na ordem inversa do registro e usa o **primeiro** cujo `@Catch` combina. Se o catch-all for o último registrado, ele é consultado primeiro e engole tudo, inclusive os 404 e 409. A documentação diz o mesmo: o catch-all deve ser declarado primeiro.

---

## Parte 3 — Perguntas

### 1. Por que padronizar erros num filtro e não no `catchError` do interceptor?

**Minha resposta:**
> por causa do fluro de request: Request -> Middleware -> Guard -> Interceptor (volta/catchError) -> Execption Filter -> Reponse
>
> um Interceptor atua apenas sob o next.handler(), qualquer erro antes disso nao esta acobertado.
>
> Em um Filter a cobertura abrange praticametne toda a aplicacao.

**Avaliação:** ✅ Faltaram os **pipes** no fluxo, entre o interceptor e o handler.

### 2. Exceção de domínio + filtro × service lançando `HttpException`

**Primeira resposta:**
> tenho a principal vantagem que é a responsabilidade unica de cada Filter ao ler o codigo todos sabem o que o codigo faz e como se comporta, a desvantagem é o crescimento de codigo.
>
> é possivel usar um unico Filter, mas isso significa acoplar toda a logica em um unico lugar, exemplo atual eu faco um cast que funciona apenas para filtros de validacao, se eu aumentar a responsabilidade desse Filter eu deixaria a logica mais complexa e dificil de manter

**Avaliação:** ⚠️ Respondeu outra pergunta: comparou um filtro só com vários filtros, e não a exceção de domínio com a `HttpException` no service.

**Segunda resposta:**
> com um erro de dominio nao temos http status code atrelado ao erro, logo eu consigo aproveitar em outros pontos como uma chamada grpc, processamento de eventos ou filas que nao vao retornar uma resposta pro clietne
>
> no filter eu consito tratar cada um desses erros de maneira isolada, mantento o padrao de resposta e jogar em uma ferramenta de logs para alertas se forem o caso, ou simplesmente ignorar caso seja uma mudanca indevida de status em um job agendado.
>
> USando o HttpException é esperado que o status code seja retornado para o clietne ou seja, em uma resposta cliente-servidor para o client entenda como tratar, mas se torna um peso quando é uma excecao que ocorre em um processamento assincrono entre servicos ou ate mesmo modulos internos de um monolito

**Avaliação:** ✅ O ganho da exceção de domínio está bem explicado. Faltaram o ganho da `HttpException` e o custo da exceção de domínio, e há uma confusão sobre onde o filtro atua.

**Complemento:**

| | `HttpException` no service | Erro de domínio + filtro |
|---|---|---|
| Ganho | Simples: funciona sem código extra, o status fica junto do erro | O service não depende de HTTP e serve para job, fila, gRPC e testes |
| Custo | Acopla o domínio ao HTTP: num job, um `ConflictException` não tem significado | Uma camada de tradução: cada erro novo precisa de mapeamento, e se esquecer **vira 500** no catch-all |

- **O filtro é do transporte.** O `DomainFilter` só roda dentro do ciclo HTTP do Nest. Num job agendado, quem pega o `CanNotEditException` é o `try/catch` do próprio job, que decide se loga, alerta ou ignora. A vantagem é justamente que o **mesmo erro** recebe um tratamento adequado em cada contexto.
- **Para o custo não crescer:** uma classe base (`DomainError`) e um único filtro `@Catch(DomainError)` com um mapa `erro → status`. Assim, um erro novo sem mapeamento ainda cai num status padrão, como 422, em vez de 500.

### 3. Por que o catch-all não devolve o `exception.message`?

**Minha resposta:**
> Para que nao acabe vazando uma informacao confidencial para o usuario, o principal uso desse filtro é Logar internamente e abstrair a mensagem para o usuario

**Avaliação:** ✅

**Complemento:** o que pode vazar: stack trace, SQL, caminhos de arquivo, nomes e versões de bibliotecas. O cliente recebe uma mensagem genérica, e o log guarda o detalhe.

---

## Resumo do dia

- O filtro envia a resposta ele mesmo (`response.status().json()`). Ele recebe o `ArgumentsHost`, e o request se pega com `getRequest()`. O genérico `<T>` só muda o tipo.
- `exception.message` ≠ `exception.getResponse()`. O body original está no `getResponse()`, que pode ser string ou objeto, com `message` em string ou array.
- O filtro de exceções envolve guards, interceptors, pipes e o handler, além do 404 de rota inexistente.
- O Nest usa o **primeiro** filtro compatível na ordem inversa do registro: o catch-all é registrado primeiro.
- O filtro padrão já esconde o erro 500. O catch-all serve para o contrato da resposta e para o log.
- Exceção de domínio sem HTTP + filtro que traduz o status. A exceção não carrega o status.
- Log: `warn` para 4xx (erro do cliente) e `error` com stack para 5xx.

## Pendências
- [x] Refazer a pergunta 2 (pense no `TasksService` chamado por um job ou por uma fila, sem HTTP)
- [ ] Opcional: trocar o `message` genérico do 400 (`"Bad Request Exception"`) por algo como `"Dados inválidos"`
