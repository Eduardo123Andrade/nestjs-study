# Semana 1 · Dia 2 — Rotas, parâmetros e corpo da requisição

**Data:** 2026-12-11
**Tópicos:** `nest g controller`, `@Get`/`@Post`/`@Delete`, `@Param`, `@Query`, `@Body`, `@HttpCode`, ordem das rotas

---

## Parte 1 — Perguntas

### 1. O que a CLI mudou no `app.module.ts` ao gerar o controller?

**Minha resposta:**
> ja adicinou o TaskController no array de import

**Avaliação:** ⚠️ Quase: foi no array **`controllers`**, não no `imports`.

**Complemento:** a CLI adicionou o `import` no topo do arquivo (import do TypeScript) e registrou `TasksController` em `controllers: [...]`. O array `imports` do `@Module` é só para **outros módulos**. Confundir os dois é comum porque ambos se chamam "import".

---

### 2. Em `GET /tasks/2`, o `id` chega como número ou string?

**Minha resposta:**
> chega como string

**Avaliação:** ✅ Correta.

**Complemento:** tudo que vem da URL (path e query string) é texto. Comparar `task.id === id` com `task.id` numérico daria sempre `false`. Soluções: guardar ids como string (o que foi feito) ou converter na entrada com um pipe: `@Param('id', ParseIntPipe) id: number` (pipes: Dia 6 e Semana 2).

---

### 3. Qual o status padrão do `POST`? E sem o header `Content-Type`?

**Minha resposta:**
> 201 created

**Avaliação:** ✅ Correta na primeira parte. A segunda parte (sem `Content-Type`) ficou pendente.

**Minha resposta (segunda parte):**
> sem o content type o nest nao consegue entender que se trata de um objeto json e trata o body como um texto, criando um novo objeto nesse formato: { '{"title":"estudar"}': '' }, dessa maneira a minha aplicacao nao consegue encontrar a propriedade title no body e define ela como undefined. tendo ocmo resultado final um item na lista sem titulo.

**Avaliação:** ✅ Observação e consequência corretas, com um ajuste na causa.

**Complemento:**
- Não é "sem Content-Type": com `-d`, o curl envia **`Content-Type: application/x-www-form-urlencoded`** por padrão.
- O Nest (via Express) já vem com dois parsers de body ativos: **JSON** e **urlencoded**. Como o header diz urlencoded, o parser de formulário é usado.
- Formulário tem formato `chave=valor&chave2=valor2`. Não há `=` no texto, então a string inteira vira **uma chave com valor vazio**: `{ '{"title":"estudar"}': '' }`.
- Não é texto puro: é um formulário interpretado do jeito errado.
- **Lição principal:** a app aceitou um dado inválido e criou uma tarefa sem título. Tipar o parâmetro (`{ title: string }`) **não valida nada em runtime**: tipos do TypeScript somem na compilação. Quem barra isso é a **validação** (Dia 6), que responderia `400 Bad Request`.

---

### 4. Com `@Get(':id')` declarado **antes** de `@Get('stats')`, o que acontece em `GET /tasks/stats`?

**Minha resposta:**
> supondo que exista essa rota vai trazer o resultado o stats ja que o nest entende, por causa do express, que :id é um parametro de rota entao ele busca a funcao que tem o decorator de @params e que encaixe com o path "/tasks/:id"

**Avaliação:** ❌ Incorreta.

**Complemento:**
- As rotas são registradas no Express **na ordem em que aparecem no controller**, e a **primeira que casar ganha**.
- `:id` casa com **qualquer** segmento, inclusive `"stats"`. Se `:id` vier antes, `GET /tasks/stats` cai em `getTaskByID` com `id = "stats"`, e o handler de `stats` nunca é chamado.
- O `@Param()` **não participa do roteamento**: ele só extrai um valor depois que a rota já foi escolhida. Quem decide a rota é o caminho em `@Get(...)` + a ordem.
- Regra: **rotas estáticas antes das dinâmicas**.

**Minha resposta (revisada):**
> nessa ordem vai executar o handler do stats, pois o nest regista no express de acordo com a ordem do arquivo. e o quando a requisicao chegar vai bater na primeira rota que der match no express priorizando rotas estaticas, "task/stats", e depois rotas com coriga "tasks/:id".
>
> ou seja, quando passar tasks/2, o express vai saber que 2 nao é "stats" e vai executar a rota com coringa chamando o handler getTaskById
>
> se inverter a ordem do stats e do :id, o chamar o /stats o express vai entender que o status é para passar como parametro (ja que a ordem agora é 1.dinamica, 2.estatica)

**Avaliação:** ✅ Correta, com um ajuste: o Express **não prioriza rotas estáticas**. O critério é **apenas a ordem de registro**. A rota estática "vence" no código atual só porque foi declarada primeiro. (Alguns roteadores, como o do Fastify, priorizam rotas estáticas independentemente da ordem; o Express não.)

**Minha resposta (versão final):**
> nessa ordem vai executar o handler do stats, pois o nest regista no express de acordo com a ordem do arquivo. e o quando a requisicao chegar vai bater na primeira rota que der match no express "task/stats", "tasks/:id".
>
> ou seja, quando passar tasks/2, o express vai saber que 2 nao é "stats" e vai executar a rota com coringa chamando o handler getTaskById
>
> se inverter a ordem do stats e do :id, o chamar o /stats o express vai entender que o status é para passar como parametro (ja que a ordem agora é 1.dinamica, 2.estatica)

**Avaliação:** ✅ Totalmente correta. O critério é só a ordem de registro, sem nenhuma prioridade para rotas estáticas.

---

## Parte 2 — Revisão do código (`tasks.controller.ts`)

**Pontos positivos:** organização por funcionalidade (`src/tasks/`), `@HttpCode(204)` no DELETE, filtro opcional por status em uma linha, `/stats` antes de `/:id`.

**Correções sugeridas:**
1. `GET /tasks/:id` com id inexistente retorna **200 com `{}`**. Deve ser **404**: `throw new NotFoundException(...)`.
2. `POST` retorna a lista inteira; o esperado é retornar **a tarefa criada**.
3. `status: 'open'` não está entre os status usados (`todo`, `in_progress`, `done`). Tipar `status` como união literal faria o TypeScript pegar isso.
4. Geração de id pelo último elemento quebra (500) se a lista ficar vazia e reutiliza ids. Usar um contador.
5. Envelopes `{ tasks }` / `{ task }`: retorne os dados direto; na Semana 2 um interceptor vai padronizar a resposta.
6. Construtor só para inicializar o array: inicialize no próprio campo.
7. `@Get('/')`, `'/stats'`, `'/:id'`: o padrão é sem barras (`@Get()`, `@Get('stats')`, `@Get(':id')`).
8. `Task` é o modelo da tarefa, não um DTO. DTO é o formato dos dados de entrada/saída (ex.: `CreateTaskDto`). Convenção: `entities/task.entity.ts` e `dto/create-task.dto.ts`.
9. `@Query('status') status: string` pode ser `undefined`: tipar como `status?: string`.
10. Remover o `console.log(typeof id)` depois do experimento.

**Resultado:** todas aplicadas (a pasta ficou `entity/` no singular, por escolha). `tsc --noEmit` sem erros.

---

## Parte 3 — O erro de tipo no `createTask`

Ao trocar `status: string` por `type TaskStatus = 'open' | 'in_progress' | 'done'`, o `this.tasks.push(newTask)` passou a dar erro. Corrigido com `const newTask: Task = {...}`.

### 1. Sem o `: Task`, qual tipo o TypeScript deduziu para `newTask.status`?

**Minha resposta:**
> sem a tipagem entende como string e o eslint acusa erro na linha 53, mesmo que funcione

**Avaliação:** ✅ Correta no tipo (`string`), com um ajuste: quem acusa o erro é o **compilador do TypeScript** (type checker), não o ESLint. "Funciona" porque o JavaScript gerado roda; os tipos não existem em runtime.

### 2. Por que esse tipo não podia ir num `Task[]`?

**Minha resposta:**
> um Task[] indica uma lista de Task e nesse caso é apenas um objeto

**Avaliação:** ❌ Incorreta. O `push` recebe um único item, então passar um objeto está certo.

**Complemento:**
- O problema é o **tipo do objeto**: `{ id: string; title: string; status: string }` não é atribuível a `Task`, porque `status: string` é **mais amplo** que `TaskStatus`.
- `string` aceita qualquer texto (`'banana'`); `TaskStatus` aceita só 3 valores. O TS não deixa um tipo mais amplo entrar onde se espera um mais restrito.
- **Por que virou `string`?** *Widening*: em propriedades de objetos (que são mutáveis), o TS alarga literais (`'open'` → `string`), porque `newTask.status = 'qualquer coisa'` seria permitido depois.

### 3. Outra forma de corrigir sem anotar o objeto inteiro?

**Minha resposta:**
> poderia usar "as const" para dizer que é uma string constant e esse valor nunca seria alterado, porem typar o objeto todo deixa claro do que se trata aquele objeto, se eu fizer apenas um as const estou garantindo apenas aquela linha

**Avaliação:** ✅ Correta, e a preferência pela anotação está bem justificada.

**Complemento:**
- `status: 'open' as const` mantém o tipo literal `'open'` (sem widening).
- Anotar `: Task` é melhor também porque o TS verifica **o objeto inteiro na declaração**: propriedade faltando, sobrando ou com tipo errado aparece ali, e não lá no `push`.
- Uma terceira opção: `const newTask = { ... } satisfies Task` verifica contra `Task`, mas mantém o tipo mais específico deduzido.

---

## Resumo do dia

- Prefixo do `@Controller` + caminho do `@Get/@Post/...` = URL final.
- `@Param`, `@Query`, `@Body` extraem dados; tudo da URL chega como **string**.
- Rotas são casadas **na ordem de registro** (no Express): estáticas antes de dinâmicas.
- Lançar `NotFoundException` vira resposta 404 automaticamente.
- O parser do body depende do `Content-Type` (JSON vs urlencoded).
- **Tipos do TS não validam nada em runtime**: validação é o Dia 6.

## Pendências
- [x] Testar o POST sem `Content-Type` e explicar o resultado
- [x] Inverter a ordem de `stats` e `:id`, testar e confirmar o comportamento
- [x] Aplicar as correções do código
