# Semana 2 · Dia 1 — Middleware de logging

**Data:** 2026-12-14
**Tópicos:** `NestMiddleware`, `NestModule.configure()`, `MiddlewareConsumer` (`apply`/`forRoutes`), middleware de classe × funcional × `app.use()`, `res.on('finish')`, `url`/`originalUrl`/`path`, `Logger` com contexto

---

## Parte 1 — Exercício

### `LoggerMiddleware`: método, URL, status e tempo

**Minha resposta:** código entregue: middleware de classe registrado em `AppModule.configure()` com `forRoutes('*')`, medindo o tempo com `performance.now()` e logando dentro de `res.on('finish')`.

**Avaliação:** ✅ Medir e logar no `finish` era o centro do exercício: é o único momento em que o status e o tempo total são conhecidos.

Ajustes da revisão (feitos):
- `Logger.log` estático → `private readonly logger = new Logger('HTTP')`, para o log sair com contexto.
- O `getStats` lento estava sem `return` (200 com body vazio). Revertido.

**Complemento:** o `finish` não dispara se o cliente abortar a conexão antes da resposta, e essa requisição some do log. O evento `close` cobre esse caso.

---

## Parte 2 — Experimentos

### A. Onde medir o tempo

**Minha resposta:**
> podemos usar um listener ou um tap, preferi o usar o listern res.on("finish", () => void) para que eu tenha o tempo completo da requisicao, incluindo guards e outros middlewares, usar apenas o tap tras o tempo de execucao apenas do controller e services
>
> se nao usar o lister, por o log logo apos o next(); tras o resultado de 1ms pois o a funcao não espera o next() terminar, para isso devemos observar o evento finish da requisicao para sabermos quando ela realmente acabou, no nomemento que o o middleware é chamado criamos esse listener para ter a resposta

**Avaliação:** ✅

**Complemento:** o `next()` só **dispara** o resto da cadeia e retorna. Não é uma promise que espera o handler. Um interceptor com `tap` (tema do D3) mede **a partir dele**: inclui pipes, handler e service, mas deixa de fora os middlewares e os **guards**, que rodam antes.

### B. O middleware vê requisições que falham?

**Minha resposta:**
> sim, loga os tres com seus respequitivos status, 404 -> rota inexistente, 400 -> erro de validacao e 404 -> task nao encontrada

**Avaliação:** ✅

**Complemento:** o caso importante é o `/banana`. Não existe handler para ele, e mesmo assim o middleware rodou. Isso mostra que o middleware roda **antes** de o Nest resolver o handler. O 400 e o 404 do service aparecem porque o filtro de exceções transforma a exceção em resposta, e o `finish` dispara do mesmo jeito.

### C. Escopo: `'*'` × `TasksController`

**Minha resposta:**
> os log aparecem apenas para o TaskController.

**Avaliação:** ✅ Com `forRoutes(TasksController)`, o `/reports/summary` sai do log.

### D. `url`, `originalUrl` e `path`

**Minha resposta:**
> entre forRoutes(TasksController) e com '*' nao ha diferenca do log, ambos trazem: LOG url: /tasks/1 path: /tasks/1 originalUrl: /tasks/1 statusCode: 200 time: 7 ms

e, com query string:

> LOG url: /tasks?status=open path: /tasks originalUrl: /tasks?status=open statusCode: 304 time: 8 ms

**Avaliação:** ✅ (o primeiro teste não tinha como mostrar diferença; o da query string mostrou)

**Complemento:**

| Campo | Valor | O que é |
|---|---|---|
| `path` | `/tasks` | Só o caminho, sem query |
| `url` | `/tasks?status=open` | A URL **atual**. Pode ser reescrita por middlewares ou por routers montados num subcaminho |
| `originalUrl` | `/tasks?status=open` | A URL como chegou. O Express nunca muda esse valor |

- `url` e `originalUrl` ficaram iguais porque o Nest registra o middleware com o caminho completo, sem montar num subcaminho. Só o `originalUrl` garante isso, então é ele que vai no log. O `path` serve para agrupar métricas por rota.
- **O 304 veio de graça:** o Express gera um **ETag** em respostas GET. Se o cliente manda `If-None-Match` com o mesmo valor (browser ou cliente com cache), a resposta é **304 Not Modified** sem body. O handler **rodou** mesmo assim: o 304 é decidido só na hora de enviar a resposta.

---

## Parte 3 — Perguntas

### 1. Por que o middleware é registrado em `configure()` e não num array do `@Module({...})`?

**Minha resposta:**
> pois assim conseguimos configurar o middleware, definir quais rotas vao precisar, quais metodos, se for preciso passar mais de um middleware para uma rota podemos definir no configure()
>
> exemplo de sequencia de middleware: consumer.apply(cors(), helmet(), logger).forRoutes(CatsController)

**Avaliação:** ⚠️ Certo na prática, mas falta o motivo.

**Complemento:** o middleware não se associa a uma classe, e sim a **rotas** (path, método, `exclude`, ordem), o que uma lista estática não consegue expressar. Ele é resolvido no **escopo do módulo** do `configure()`, então só injeta providers visíveis nesse módulo.

### 2. Classe × funcional × `app.use()`

**Minha resposta:**
> usando classes nos podemos usar DI para alguma dependencia que o middleware venha precisar e termos acessos alguns recursos built-in do NestMiddleware, enquanto ao usar o funcao nao temos essa facilidade.
>
> podemos usar o app.use() quando quisermos um middleware global e que nao seja necessario uma sequencia de middlewares como podemos definir no configure() (apesar de podermos usar o forRoutes('*') no configure para usarmos em todas as rotas)

**Avaliação:** ✅ Com uma correção.

**Complemento:** o `NestMiddleware` é só uma interface com `use()`. Não dá acesso a nenhum recurso, e o ganho da classe é só a DI. O `app.use()` fica **fora da DI**: você instancia na mão, e o middleware não pertence a nenhum módulo. É bom para middlewares de terceiros sem dependências (`helmet()`, `cors()`).

### 3. E se esquecer o `next()`?

**Minha resposta:**
> sem o Next() o express nao consegue continuar a requisicao, nao avanca para o controller e nem retorna um erro, fica simplesmente StylePropertyMapReadOnly

**Avaliação:** ✅ A requisição fica pendurada até o cliente desistir por timeout. Nenhum erro, nenhum log.

### 4. Dentro do middleware, dá para saber qual controller e qual método vão tratar a requisição?

**Primeira resposta:**
> sim, podemos usar o forRoutes passando diretamente o controller .forRoutes(TaskController); ou definindo a rota e metodos .forRoutes({ path: 'tasks', method: RequestMethod.GET });

**Avaliação:** ❌ Respondeu outra pergunta: o `forRoutes` define **onde** o middleware roda, e não o que ele sabe dentro do `use()`.

**Segunda resposta:**
> eu consigo saber o path e o metodo atraves do req.path e req.method. mas nao consigo garantir qual o controller sem olhar o codigo.

**Avaliação:** ✅

**Complemento:** o middleware roda **antes** de o Nest resolver o handler (prova: o `/banana`). Ele só tem `req`, `res` e `next`, então não sabe classe nem método e **não lê metadados** do handler (`@Public()`, `@Roles()`). O **guard** roda depois da resolução e recebe um `ExecutionContext` com `getClass()` e `getHandler()`, que ele lê com o `Reflector`. Essa é a autoavaliação da Semana 2.

---

## Resumo do dia

- O `next()` não espera nada. Tempo e status se obtêm no `res.on('finish')` (e no `close`, se o cliente abortar).
- O middleware roda antes da resolução do handler, inclusive para rotas inexistentes.
- **O middleware é cego para o handler.** Middleware para coisas de HTTP; guard para decisões que dependem de qual rota é.
- O `configure()` existe porque o middleware se associa a rotas, não a classes. Escopo de DI = o módulo do `configure()`.
- Para log, use `originalUrl` (nunca reescrita). O `path` não tem query.
- O Express faz ETag/304 sozinho, e o handler roda mesmo assim.

## Pendências
- [ ] Deixar só o `originalUrl` no log (hoje sai `path: ${req.url}` com rótulo errado, mais o `originalUrl`) e alinhar ao formato `GET /tasks?status=open 200 - 3ms`
