# Semana 1 · Dia 7 — Refatoração, README e revisão da semana

**Data:** 2026-12-14
**Tópicos:** refatoração sem mudança de comportamento, mapped types / `applyDecorators`, `transform`/`forbidNonWhitelisted` como mudança de contrato, ciclo de uma requisição, `exports`, escopo singleton

---

## Parte 1 — Refatoração

**Entregue:**
- DTOs em kebab-case; `FilterTaskIdDto` → `ParamTaskIdDto`.
- Removidos `PostTask`/`PatchTask`/`PutTask`: o service passou a usar os DTOs (fonte única).
- Regras do `title` deduplicadas com um decorator próprio `@IsTitle()` via `applyDecorators` (antecipou a Semana 2).
- `getTasksByStatus(status?: TaskStatus)`; `getTaskByID` → `getTaskById`; `?` removido do `@Query()` (desestruturado como `{ status }`).
- `AppController`/`AppService`, o spec e o e2e do "Hello World" removidos.
- `deleteTask` passou a dar **404** e percorre o array uma vez só (compara `length` antes/depois do `filter`).
- `updateTask` com campos explícitos e `??` (no lugar do spread e do `||`).
- `main.ts`: `transform: true` e `forbidNonWhitelisted: true`.

**Avaliação:** ✅ `build` e `lint` limpos. Duas rodadas de revisão até fechar:
- 1ª: build quebrado (`app.module.ts` ainda importava os arquivos apagados; specs dependentes), validação do `title` duplicada, `getTaskByID` pela metade, `?` no `@Query()`.
- 2ª: e2e de `GET /` ainda presente, `||` tratando `""` como ausente (correto só porque o validator barra antes), DELETE procurando duas vezes.

**Decisão:** sem testes até a Semana 5, `pnpm test`/`test:e2e` saem com código 1 — opção **(a)**, aceitar em vez de `--passWithNoTests` (um verde sem teste é sinal falso).

### Pergunta: por que o warning `no-misused-spread` só apareceu depois do `transform: true`?

**Minha resposta:**
> pois o transforme faz com que o classe validator traga uma instancia da classe de DTO, e fazer spread de classe é diferente de spread de objeto, por isso apareceu o erro.

**Avaliação:** ⚠️ Runtime certo, causa do warning errada (e a pergunta induzia ao erro).

**Complemento:**
- Quem instancia é o **class-transformer** (`plainToInstance`); o class-validator só valida a instância.
- O oxlint é estático: não lê o `main.ts`. O warning surgiu porque o parâmetro do service mudou de `PatchTask` (type) para `PatchTaskDto` (class) na mesma refatoração. Desligar o `transform` não o faria sumir.
- O que o `transform` muda: com ele, o tipo `class` passa a ser **verdade** em runtime. Sem ele, o handler recebe um objeto plano e o tipo mente.

### Pergunta: rodou o `dia-6.sh` de novo depois do `forbidNonWhitelisted`?

**Minha resposta:**
> aparentemente ta tudo ok, voce viu alguma coisa errrada?

**Avaliação:** ✅ Nada errado, mas três respostas mudaram — mudança de contrato, documentada no README:

| Caso | Antes | Agora |
|---|---|---|
| `PATCH {"title":"x","hack":true}` | 200 | 400 |
| `PATCH {"id":"999"}` | 200 | 400 |
| `POST {"title":"a","hack":true}` | 201 | 400 |

---

## Parte 2 — README

Escrito pelo Claude, a pedido: o objetivo do estudo é fechar gaps de Nest, e documentação não agrega a isso. Conteúdo: como rodar, estrutura, modelo, tabela de rotas com status, regras de validação e as decisões de contrato do dia.

---

## Parte 3 — Explicar em voz alta

### 1. Caminho de um `POST /tasks` com `{"title": ""}` até o 400

**Minha resposta:**
> o sistema recebe uma requisicao na porta 3000 (porta dev atual) com a rota "/tasks/" e um metodo POST.
>
> com isso nosso servico, que tem registrado no express a rota "post /tasks", sabe qual controller chamar atraves do import no AppModule, sabe que o TaskModule tem tem definido o TaskController para as rotas /tasks, o respectivo modulo para o handler crateTask.
>
> POREM antes de chegar ao handler, é feita uma validacao do body da requiscao atraves do CreateTaskDTO que constata o titlo vazio e retorna um erro 400 dizendo que a propriedade title esta invalida

**Avaliação:** ⚠️ A sequência geral está certa, mas faltam os atores principais e o momento do roteamento.

**Complemento:**
- **O roteamento é resolvido no bootstrap, não a cada request.** Ao subir, o Nest percorre a árvore de módulos a partir do `AppModule`, encontra os controllers e registra cada rota no Express. Na requisição, o Express só faz o match: ninguém "desce pelos imports".
- **Quem valida é o `ValidationPipe`, não o DTO.** O DTO é só metadado. O pipe, registrado globalmente no `main.ts`, lê o tipo do parâmetro (`design:paramtypes`, via `emitDecoratorMetadata`), converte o body com o class-transformer e valida com o class-validator.
- **Quem gera o 400 é o filtro de exceções.** O pipe **lança** uma `BadRequestException`, e o filtro global padrão do Nest transforma isso no JSON `{ statusCode: 400, message: ["title should not be empty"], error: "Bad Request" }`.
- Sequência completa: body-parser (JSON) → match da rota → middlewares → guards → interceptors (antes) → **pipes** ✋ → *(o handler nunca roda)* → **exception filter** → resposta. Hoje só existem o pipe e o filtro padrão; os outros chegam na Semana 2.

### 2. Por que o `ReportsController` injeta o `TasksService`? E sem o `exports`?

**Minha resposta:**
> ele consegue injetar pois esta IMPORTANDO o modulo TaskModule, e esse modulo EXPORTA o provider TaskService, com isso o Nest sabe como encontrar e qual instancia usar.

**Avaliação:** ✅ A primeira parte está certa. A segunda ficou sem resposta.

**Complemento:** sem o `exports`, a aplicação **nem sobe**. O erro aparece no bootstrap, não numa requisição:
```
Nest can't resolve dependencies of the ReportsController (?).
Please make sure that the argument TasksService at index [0] is available in the ReportsModule context.
```
Importar um módulo só dá acesso ao que ele **exporta**. Providers não exportados são privados ao módulo.

### 3. Módulo, controller e provider em uma frase

**Minha resposta:**
> modulo: e um pedaco da aplicacao que agrupa recursos relacionados ao mesmo dominio
> controler: responasvel por lidar/conversar com o express, tendo acesso ao request e response se necessario
> provider: é um provedor de estados, ele que vai ter os estados daquele modulo e funcoes para lidar com eles

**Avaliação:** ✅ módulo · ⚠️ controller · ❌ provider

**Complemento:**
- **Módulo:** certo. Falta o que o torna essencial: ele é a **fronteira de encapsulamento** da DI. Decide o que é privado e o que é exportado.
- **Controller:** é a camada HTTP, que mapeia rotas para handlers. Ele não está amarrado ao Express (o Nest é agnóstico de plataforma e roda em Fastify sem mudar o controller). Acessar `req`/`res` direto é a exceção, e com `@Res()` você perde parte do que o Nest faz por você.
- **Provider:** é **qualquer coisa que o container de DI sabe criar e injetar**, identificada por um token. Pode ser classe, valor (`useValue`) ou factory (`useFactory`). Guardar estado é um acaso do `TasksService` atual: na Semana 3 ele vira stateless, com os dados no banco, e continua sendo provider.

### 4. Por que o DTO é `class` e não `interface`?

**Minha resposta:**
> para poder existir em run time, interface TS so existe para desenvolvimento, em run time deixa de existir

**Avaliação:** ✅

**Complemento:** o efeito concreto é que, com uma interface, o metadado do parâmetro vira `Object`, e o `ValidationPipe` **pula a validação em silêncio**, igual ao experimento D do Dia 6. Além disso, decorators de propriedade (`@IsString()`) não podem ser aplicados em interfaces.

### 5. Por que `@Get('stats')` antes de `@Get(':id')`?

**Minha resposta:**
> pois o express vai pegar o primeiro registro que der match com a rota solicitada, se passar /stats e a primeira rota registrada for :id, o expresse vai usar :id passando "stats" como parametro da rota.

**Avaliação:** ✅

**Complemento:** neste projeto o sintoma seria um **400**, e não um 404 ou uma busca errada. O `ParamTaskIdDto` rejeitaria `"stats"` por não ser numérico. É um bom exemplo de como a validação pode esconder um bug de roteamento atrás de uma mensagem de erro enganosa.

### 6. Quantas instâncias de `TasksService`? E com ele também em `providers` do `ReportsModule`?

**Minha resposta:**
> no momento atual apenas 1. se remover o import do modulo TaskModule em ReportsModule e usar o TasksService direto no provider vai passar a ter duas instancias e se por uma caso for feita alguma operacao com a instancia em TasksModule, a instancia em ReportsModule nunca vai saber e vai permanecer intacta

**Avaliação:** ✅

**Complemento:** também dá duas instâncias **mantendo** o import. O provider declarado localmente tem precedência sobre o importado. Na prática, o `/reports/summary` ficaria preso em `{ total: 3 }` (os dados iniciais), não importa quantos `POST /tasks` sejam feitos. Providers são singletons **por módulo que os declara**, e não por aplicação.

---

## Resumo do dia

- Refatorar = mudar a estrutura sem mudar o comportamento. Rode os mesmos requests antes e depois. O que mudar de propósito (`forbidNonWhitelisted`, DELETE 404) é mudança de contrato e vai para a documentação.
- Apagar uma peça exige seguir todas as dependências dela (módulo, specs, e2e).
- `applyDecorators` compõe validators num decorator reutilizável.
- `??` = "não veio"; `||` = "não veio **ou** é falsy".
- O lint enxerga tipos, não a configuração de runtime.
- As rotas são registradas no bootstrap. Na requisição: pipe valida → lança exceção → o filtro transforma em resposta.
- Provider = algo que a DI sabe criar por token. Singleton por módulo que o declara.

## Pendências
- [ ] (Opcional) Renomear `title-decorator.validation.ts` → `is-title.decorator.ts`
