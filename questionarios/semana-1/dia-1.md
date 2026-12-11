# Semana 1 · Dia 1 — Anatomia de uma app Nest

**Data:** 2026-12-11
**Tópicos:** `main.ts`, `@Module`, controller, provider, injeção de dependência, `@Injectable()`

---

## Parte 1 — Perguntas de verificação

### 1. Se dois controllers diferentes injetassem o `AppService`, receberiam a mesma instância ou instâncias diferentes?

**Minha resposta:**
> por padrao o nest lida com classes como singleton. entao se duas classes recebesse a AppService via injecao de dependencia, ambas as classes receberiam a mesma instancia de AppService

**Avaliação:** ✅ Correta.

**Complemento:**
- O singleton é **por módulo que registra o provider**. Se `AppService` estiver em `providers` de dois módulos diferentes, existem **duas instâncias**. Por isso existe `exports`.
- Além do padrão (singleton), existem os escopos `REQUEST` (uma instância por requisição) e `TRANSIENT` (uma nova para cada classe que injeta).

---

### 2. Por que é melhor o controller receber o service pelo construtor em vez de fazer `new AppService()`?

**Minha resposta:**
> com injecao de dependica fica mais facil mudar a classe que é injetada, sem isso criariamos uma dependencia direta dessa classe, com a ID apenas dependemos da interface que ela implementa, com isso podemos mudar a classe implementadora da interface, deixar explicto os contextos, mockar testes e facilitar a manutencao de projetos maiores

**Avaliação:** ✅ Correta, com uma ressalva importante.

**Complemento — interfaces não existem em runtime:**
O TypeScript apaga interfaces na compilação, então o Nest **não consegue injetar pelo tipo de uma interface**:

```ts
interface TaskRepository { findAll(): Task[] }
constructor(private repo: TaskRepository) {} // ❌ Nest não sabe o que injetar
```

Formas corretas de trocar a implementação no Nest:

```ts
// A) Classe abstrata como token (existe em runtime)
export abstract class TaskRepository { abstract findAll(): Task[] }
providers: [{ provide: TaskRepository, useClass: PrismaTaskRepository }]

// B) Token string/Symbol + @Inject
providers: [{ provide: 'TASK_REPO', useClass: PrismaTaskRepository }]
constructor(@Inject('TASK_REPO') private repo: TaskRepository) {}
```

➡️ Será usado na **Semana 3, Dia 4** (trocar o array pelo repositório com banco).

---

### 3. Para que serve o `@Injectable()`, se o controller já declara o tipo no construtor?

**Minha resposta:**
> esse decorator indica que aquela classe é injetavel entao o NestJS vai ter total controle de como utiliza-la sem precisar que mexamos em alguma configuracao

**Avaliação:** ⚠️ Parcialmente correta.

**Complemento:**
- **Quem registra a classe é o array `providers`**, não o decorator. Uma classe com `@Injectable()` fora de qualquer `providers` não é injetada em lugar nenhum.
- O que o decorator realmente faz: o TypeScript **só emite os metadados dos tipos do construtor** (`design:paramtypes`) para classes que têm algum decorator. Sem isso, o Nest não sabe quais dependências a classe pede.
- Resumo: `providers` = "o Nest pode criar e entregar isto". `@Injectable()` = "o Nest consegue descobrir do que isto depende".
- `@Controller()` também é decorator, por isso o controller tem os metadados e recebe o service.

---

## Parte 2 — Exercícios práticos

### Exercício 1 — Rota `GET /ping` retornando `{ ok: true }`

**Resultado:** feito no `AppController`.

**Feedback da revisão:**
- Primeira versão estava num `PingController` separado em `src/controllers/`, com construtor vazio e `@Get('ping/')`.
- Correções: remover construtor vazio (só existe se injeta algo), usar `@Get('ping')` sem barra no final.
- Em Nest, organiza-se por **funcionalidade** (`src/tasks/tasks.controller.ts`, `tasks.service.ts`, `tasks.module.ts`), não por tipo técnico (`src/controllers/`).
- Barrels (`index.ts`) costumam causar imports circulares em Nest: prefira importar o arquivo direto.

### Exercício 2 — `@Controller('app')`: quais as URLs?

**Resultado:** `GET /app` e `GET /app/ping`. O prefixo do controller vale para todas as rotas dele. ✅

### Exercício 2b — Comparar `Content-Type` de `/app` e `/app/ping`

**Minha resposta:**
> o /app tem content type text, pois retorna um texto puro, ja o app/ping é do tipo JSON, pois retorna um objesto JS, com isso percebesse que o nest ja lida com content type json por default sem precisar de config extra

**Avaliação:** ✅ Correta.

**Complemento:** `/app` responde `text/html; charset=utf-8` (não `text/plain`): é o padrão do `res.send()` do Express para strings. Regra: string → enviada como está; objeto/array → `JSON.stringify` + `application/json`. Status padrão: `GET` = 200, `POST` = 201.

### Exercício 3 — Remover `AppService` de `providers`

**Erro obtido:**
```
UnknownDependenciesException [Error]: Nest can't resolve dependencies of the AppController (?).
Please make sure that the argument AppService at index [0] is available in the AppModule module.
```

**Minha resposta:**
> isso significa que o meu AppController esta esperando receber a DI do AppService, mas eu nao disse ao AppModulo onde essa classe existe, por isso nao consegue inicializar o servico

**Avaliação:** ✅ Correta.

**Complemento — como ler a mensagem:**
- `(?)` → o parâmetro do construtor que não foi resolvido.
- `at index [0]` → posição do parâmetro.
- `in the AppModule module` → o contexto onde o Nest procurou.
- Duas formas de resolver: registrar em `providers` do módulo, **ou importar um módulo que exporte o provider** (Dia 4).

### Exercício 4 — Remover `@Injectable()` do `AppService`

**Minha resposta:**
> Pelo o que voce me disse o @Injection() diz ao TS para gerar metadatos de construtor indicando ao Nest o que aquela classe precisa de dependencia. porem o AppService nao tem um construtor explicito. com a falta do decorator o TS nao fala ao nest que aquela classe precisa de dependencia e com o isso o nest "ignora" ela e vai lidar com as outras, como nao tem construtor explicito esta claro que nao depende de nada para a classe funcioanr

**Avaliação:** ✅ Raciocínio correto, com um ajuste de vocabulário.

**Complemento:**
- O Nest **não ignora** a classe: ela está em `providers`, então é instanciada. Sem metadados, ele assume construtor sem parâmetros e faz `new AppService()`.
- **O perigo:** se a classe **tiver** dependências e faltar o decorator, a app **sobe sem erro**, a dependência fica `undefined`, e só quebra na primeira requisição (`Cannot read properties of undefined`). Bug que aparece longe da causa.
- Regra: **sempre** `@Injectable()` em providers.

### Exercício 5 — Mudar o texto do service e rodar os testes

**Resultado:** teste falhou por causa da string esperada, depois corrigido. ✅

**Lição:** o teste do controller usa o `AppService` **real**, por isso mudar o service quebrou o teste do controller. Na Semana 5 o service será mockado.

---

## Aprendizados extras do dia

- **Nest 12 é ESM-only.** O projeto foi recriado em ESM com Vitest: imports relativos terminam em `.js` (o TS não reescreve caminhos; o `.js` aponta para o arquivo compilado). Mocks usam `vi.fn()`.
- **Node e Jest carregam módulos de formas diferentes:** o Jest tem um runtime de módulos próprio (que isola cada teste e permite mocks de módulo). Algo que roda no `node` pode quebrar no Jest por isso.

## Resumo do dia

- **Módulo** declara, **controller** recebe requisições, **provider** faz o trabalho e é injetado.
- O Nest resolve dependências por **metadados do construtor**; `@Injectable()` garante que eles existam.
- O provider precisa estar **visível no módulo** de quem o pede.
