# Semana 3 · Dia 1 — `@nestjs/config`, `.env` e validação do env

**Data:** 2026-12-20
**Tópicos:** `ConfigModule.forRoot` (`isGlobal`, `envFilePath`, `validate`, `load`), `registerAs` e `ConfigType`, validação com class-validator em vez de Joi/Zod, conversão implícita do class-transformer, defaults, fail-fast, precedência do `process.env`

---

## Parte 1 — Decisão: Joi, Zod ou class-validator?

**Minha pergunta:**
> joi e zod sao usado para validar schemas, usamos no nodejs para validar input das rotas, hoje temos o class validator, realmente precisamos de joi ou zod?

**Resposta:** não precisa. O `validationSchema` espera um schema Joi, mas a opção `validate: (config) => ...` aceita qualquer função. A própria doc do Nest mostra o uso com `class-validator` + `class-transformer`, que já estavam no projeto. **Decisão:** class-validator, pela consistência com os DTOs e para não adicionar dependências.

---

## Parte 2 — Implementação e revisões

**Resultado final:**
- `src/config/env.validation.ts`: classe `EnvironmentVariables` e função `validate`, com `plainToInstance` (`enableImplicitConversion: true`) e `validateSync`.
- `src/config/configuration.ts`: `registerAs('app', ...)` com `port` e `databaseUrl`.
- `AppModule`: `ConfigModule.forRoot({ validate, load: [appConfig], envFilePath: '.env', isGlobal: true })`.
- `main.ts`: `app.get<ConfigType<typeof appConfig>>(appConfig.KEY)` e `listen(appCfg.port)`.
- `.env.example` versionado. O `.env` fica no `.gitignore`.

**O que as revisões pegaram, na ordem:**

| # | Problema | Correção |
|---|---|---|
| 1 | `@nestjs/config` instalado na **raiz do repo**. Funcionava só porque o Node procura `node_modules` subindo os diretórios | instalado dentro de `api-tasks/` e arquivos da raiz removidos |
| 2 | sem validação: `DATABASE_URL` ausente virava `undefined` e `PORT=abc` virava `NaN`, em silêncio | `validate` com class-validator |
| 3 | `@Max(35535)` (erro de digitação) | `@Max(65535)` |
| 4 | `@IsUrl({ host_whitelist: ['postgresql://'] })` rejeitava **qualquer** URL. `host_whitelist` lista hosts, não protocolos, e o padrão exige http/https/ftp e TLD | `protocols: ['postgresql', 'postgres']`, `require_protocol: true`, `require_tld: false` |
| 5 | `NODE_ENV` e `PORT` obrigatórios, sem default | inicializador de propriedade: o `plainToInstance` usa `new`, então o default sobrevive quando a chave não vem |
| 6 | `@Transform(v => v === '' ? undefined : v)` não funcionava. A conversão implícita roda **antes** (`Number('')` = `0`), e o `undefined` retornado **sobrescreve** o inicializador | decisão: **ausente usa o default, vazio é erro**. `@Transform` removido, `@IsInt` + `@Min(1)` |
| 7 | default de `PORT` duplicado (`= 3000` na classe e `?? '3000'` na factory) | o Nest grava o retorno do `validate` no `process.env` (`assignVariablesToProcess`, só as chaves ausentes) **antes** das factories do `load` rodarem. Fallback da factory removido |
| 8 | arquivo `validations/EnviromentVariables.ts` (grafia errada, fora da convenção) e uma cópia perdida de `app.module.ts` | movido para `config/env.validation.ts` e cópia apagada |

**Casos de borda finais (testados):**

| env | resultado |
|---|---|
| nada definido | ✅ `development`, `3000` |
| `PORT=` | ✅ erro (`0` < 1) |
| `PORT=abc` / `PORT=3000.5` | ✅ erro |
| `NODE_ENV=` | ✅ erro (`''` fora do enum) |
| `postgres://...` | ✅ aceito |
| sem `DATABASE_URL` | ✅ erro |

**Por que o `PORT=0` era o pior caso:** a porta 0 manda o SO escolher uma porta aleatória. A API subiria "funcionando", numa porta que ninguém sabe qual é.

---

## Parte 3 — Experimentos

**Meus resultados:**
> A - property DATABASE_URL has failed the following constraints: isUrl
> B - property PORT has failed the following constraints: max, min, isInt
> C - Application is running on: http://localhost:4000
> extra - aparece false

**Avaliação:**
- **A) ✅** O `@IsUrl` também rejeita `undefined`. **Momento:** o `validate` roda enquanto o `ConfigModule.forRoot()` é resolvido, antes dos logs `Mapped {...}` e antes do `listen`. Nenhuma rota chega a existir.
- **B) ✅** As três constraints falham porque `Number('abc')` = `NaN`, e toda comparação com `NaN` dá `false`.
- **C) ✅** A variável do shell ganha do `.env`.
- **Extra ✅ (bug confirmado).** Testando com `@IsBoolean() PRISMA_LOG: boolean = false` e conversão implícita:

  | valor | resultado |
  |---|---|
  | `"false"` | **`true`** |
  | `"0"` | **`true`** |
  | `"true"` | `true` |
  | `""` | `false` |

  A conversão implícita faz `Boolean("false")`, e qualquer string não vazia vira `true`.

  **Reconferindo:**
  > do jeito que esta agora continua false, o env nao tem nada

  O `false` era o **default** da classe: sem a chave no `.env`, nada é convertido e o inicializador fica. Com `PRISMA_LOG=false` no `.env`:
  > apareceu true

  **Avaliação:** ✅ Bug confirmado: desligar o log com `PRISMA_LOG=false` deixaria ele ligado. A correção fica para o D7, com um de dois caminhos: (1) manter a conversão implícita e usar `@Transform` lendo o valor cru em `obj[key]`; (2) tirar o `enableImplicitConversion` e converter campo a campo (`@Type(() => Number)` no `PORT`, `@Transform` no booleano).

---

## Parte 4 — Perguntas

### 1. Por que validar no bootstrap é melhor do que `getOrThrow` no ponto de uso?

**Minha resposta:**
> Dessa maneira o servico para na inicializacao, ou seja nem vai executar, assim a resposta ao incidente vai ser mais rapida e nao vai pegar o usuario final desprevinido

**Avaliação:** ✅

**Complemento:** com `getOrThrow` no ponto de uso, o erro só aparece quando aquele caminho do código roda. Pode ser horas depois, numa rota rara, ou no meio de uma operação que já fez metade do trabalho. Num deploy, a app que não sobe derruba o health check, e a versão antiga continua no ar.

### 2. Sem conversão, que tipo `config.get<number>('PORT')` devolve em runtime?

**Minha resposta:**
> string | undefined

**Avaliação:** ✅

**Complemento:** o generic só **afirma** o tipo para o TS e não converte nada. O TS acredita que é `number`. Exemplo de bug: `config.get<number>('PORT') + 1` dá `'30001'`. No nosso caso, o `validate` retorna valores convertidos, e é deles que o `ConfigService` lê.

### 3. Por que injetar o `ConfigService` em vez de ler `process.env` direto?

**Minha resposta (primeira):**
> assim terei apenas uma fonte da verdade que garanto que vai passar pelo class validator

**Avaliação:** ⚠️ Certo, mas faltou o ângulo de testes (semana 5).

**Pergunta de apoio:** num teste do `TasksService`, como dar um valor de config diferente em cada caso se ele lê do `process.env`? E se ele recebe o `ConfigService` injetado?

**Minha resposta:**
> Se o service lê direto do process.env: você precisa mutar o estado global manualmente em cada teste (ex.: process.env.MINHA_VAR = 'valor-teste'), além de salvar o valor original e restaurar no afterEach para não vazar estado para outros testes. Se rodar testes em paralelo no mesmo processo, um teste pode atropelar o valor do outro (race condition), e ainda fica acoplado ao formato bruto de string (sem validação/defaults).
>
> Se o service recebe ConfigService injetado: você troca a dependência facilmente no Test.createTestingModule usando um mock por caso de teste, sem tocar no process.env

**Avaliação:** ✅

**Complemento:** sobre a race condition: o Vitest roda cada **arquivo** num worker separado, com o próprio `process.env`, e os testes de um mesmo arquivo rodam em sequência. O atropelo acontece com `test.concurrent`. Já o vazamento entre testes do mesmo arquivo, sem o `afterEach`, acontece sempre. Na semana 5: `{ provide: ConfigService, useValue: { get: vi.fn() } }`.

### 4. Por que faz sentido o Nest não sobrescrever o que já está no `process.env`?

**Minha resposta (primeira):**
> Evita efeitos colaterais globais: process.env é compartilhado com o runtime inteiro e com bibliotecas de terceiros (ORMs, drivers, SDKs). Mutá-lo silenciosamente poderia alterar o comportamento de código externo que lê process.env esperando os valores originais do ambiente.

**Avaliação:** ⚠️ Parcial. O Nest **escreve** no `process.env` (`assignVariablesToProcess`, nas chaves que faltam). O motivo principal é outro, e o experimento C mostrou.

**Pergunta de apoio:** quem define a variável no shell, Docker, CI ou Kubernetes, e quem define no `.env`? Qual dos dois deveria mandar em produção?

**Minha resposta:**
> Quem define no shell, Docker, CI ou Kubernetes: o ambiente de execução / infraestrutura (quem faz o deploy, o pipeline de CI/CD, o orquestrador ou o gerenciador de segredos).
>
> Quem define no .env: o desenvolvedor (normalmente para desenvolvimento local ou valores de fallback).
>
> Qual deve mandar em produção: o ambiente (shell / Docker / CI / Kubernetes) sempre tem que ter precedência.
>
> O assignVariablesToProcess do Nest preenche no process.env apenas as chaves que ainda não existem, justamente para que o .env funcione como fallback sem nunca sobrescrever uma variável injetada pelo ambiente. Em produção, isso permite injetar credenciais reais e mudar configurações por ambiente (staging, prod) sem alterar arquivos dentro do container nem refazer o build.

**Avaliação:** ✅ É o princípio do 12-factor: a config mora no ambiente. Existe a opção `override: true` no `forRoot` para inverter isso, mas raramente faz sentido.
