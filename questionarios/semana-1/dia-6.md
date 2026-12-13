# Semana 1 · Dia 6 — DTOs + `ValidationPipe`

**Data:** 2026-12-13
**Tópicos:** DTOs com classes, class-validator, class-transformer, `ValidationPipe` global, `whitelist`/`forbidNonWhitelisted`/`transform`, `PartialType`, `emitDecoratorMetadata`

---

## Parte 1 — Exercícios

### DTOs, pipe global e troca no controller

**Minha resposta:** código entregue: `CreateTaskDto`, `UpdateTaskDto`, `PatchTaskDto` (com `PartialType`), `FilterTaskStatusDto`, `FilterTaskIdDto` e `ValidationPipe` global com `whitelist: true`.

**Avaliação:** ✅ Funciona. Validei com a API rodando:

| Requisição | Resultado |
|---|---|
| `PATCH /tasks/1` `{"title":"x","hack":true,"id":"9"}` | 200, `hack` e `id` descartados ✅ |
| `PUT /tasks/2` `{"title":"x"}` | 400, `status` obrigatório ✅ (PUT ≠ PATCH agora) |
| `GET /tasks?status=banana` | 400 ✅ |
| `GET /tasks/0` | 400 com a mensagem customizada ✅ |
| `POST /tasks` `{"title":123}` | **201, title `"123"`** ⚠️ (ver revisão) |

Além do pedido: o `FilterTaskIdDto` valida o `:id` com um DTO no `@Param()`.

### Experimento D (`import type`)

**Minha resposta:**
> tudo passou, nao foi feita nenhuma vlidacao

**Avaliação:** ⚠️ A observação está certa, mas faltou explicar o porquê.

**Complemento:** com `import type`, o TS não pode referenciar a classe em runtime. Então ele grava `Object` como tipo do parâmetro no metadata (`design:paramtypes`). O `ValidationPipe` vê `Object` e **pula a validação sem avisar**. Qualquer body passa e o `whitelist` também não age. É um bug silencioso: o código compila, e a validação simplesmente não acontece. Regra: **DTO usado em parâmetro decorado se importa com `import` normal.**

---

## Parte 2 — Perguntas

### 1. Por que o `ValidationPipe` valida `class` e não `interface`?

**Minha resposta:**
> pois com classe a validacao existe em run time, intefaces em ts nao existe em run time. as validacoes do ValidationPipe executam encima das propriedades de um objeto, com "tipo" nao encontra essa propriedades

**Avaliação:** ✅ Correta.

**Complemento:** a peça que liga tudo é o `emitDecoratorMetadata`. O TS grava o tipo de cada parâmetro decorado (`design:paramtypes`), e o Nest entrega isso ao pipe como `metatype`. Uma classe vira uma referência real. Uma interface (ou `import type`) vira `Object`, e com `Object` o pipe não tem o que validar e devolve o valor intacto. A classe também é o "suporte" onde os decorators do class-validator penduram as regras de cada propriedade.

### 2. `whitelist` vs `forbidNonWhitelisted`

**Minha resposta:**
> os dois resolvem, mas o forbindenNonWhitelisted retorna dispara uma excecao quando existem propridades no objetos que nao esta listada no DTO, ja o whitelist busca apenas as que estao listadas nos DTOS. ambos funcionam para usar apenas o que for necessario, vai da regra de cada aplicacao

**Avaliação:** ⚠️ A diferença está certa, mas "os dois resolvem" não.

**Complemento:** o `forbidNonWhitelisted` **depende** do `whitelist: true`. Sozinho ele não faz nada. Quem resolve o mass assignment é o `whitelist`. O `forbidNonWhitelisted` só troca a reação: em vez de **remover** o campo em silêncio, responde **400**. Trade-off: remover é tolerante (o cliente manda lixo e funciona); dar 400 é estrito (o cliente descobre logo que mandou um campo errado, como um `tittle` com erro de digitação).

### 3. Sem `transform: true`, o que chega no handler?

**Minha resposta:**
> sem o transform true, o Nest valida usando a classe CreateTaskDto, mas entrega um objeto js ao inves da instancia da classe. metodos da classe sao ignorados, valores padroes nao sao atribuidos e os decorators sao ignorados.
>
> a mudaca no @Params(id)é que o valor nao é convertido e mantem com o tipo string que vem por padrao.

**Avaliação:** ⚠️ A ideia central está certa, mas "os decorators são ignorados" está errado.

**Complemento:**
- O pipe **sempre** faz `plainToInstance` por dentro, porque precisa de uma instância para validar. O `transform` decide só **o que é entregue** ao handler: a instância (`true`) ou um objeto plano (`false`).
- Por isso os decorators **não** são ignorados. A prova está no seu código: o `@Transform` do `title` converte `123` → `"123"` mesmo com `transform` comentado no `main.ts`.
- `@Param('id') id: number`: ✅ sem `transform` continua `"1"` (string), mesmo com o tipo dizendo `number`. Com `transform: true`, o Nest converte com base no metatype (`Number("1")`).

### 4. `PartialType` vs `Partial<>`

**Minha resposta:**
> pois mantem as propriedades dos decoratos, sem precisar repetilos, mesmo que sobeescreva eles como opcionais. se usar o puro do ts nao vai levar junto os metadados

**Avaliação:** ✅ Correta.

**Complemento:** `Partial<UpdateTaskDto>` é só um tipo: some na compilação e nem pode ser usado em `extends` de classe. O `PartialType()` é uma **função que roda em runtime**: cria uma classe nova, copia os metadados de validação da original e adiciona `@IsOptional()` em cada campo.

### 5. A proteção `id: task.id` ainda é necessária?

**Minha resposta:**
> Nao precisa, ja que a requisicao é barrada assim que chega, mas não faz mal para a aplicacao ter esse salva guarda.

**Avaliação:** ✅ Correta.

**Complemento:** o motivo forte para manter: o `whitelist` protege só a **entrada HTTP**. O `TasksService` pode ser chamado por outro service, por um job ou por um teste, e nesse caminho não passa pipe nenhum. Garantir a regra "id não muda" dentro do service é defesa em profundidade: a regra fica perto do dado que ela protege.

### 6. `const s: TaskStatus = 'archived'`: erro em compilação ou runtime? E num PATCH, quem barra?

**Minha resposta:**
> nao quebra e quem barra é o validationPipe, pois nao esta dentro dos valores listados

**Avaliação:** ⚠️ A segunda parte está certa, mas a primeira não.

**Complemento:**
- **Quebra, sim, em compilação:** `TaskStatus` é `'open' | 'done' | 'in_progress'` (derivado do array `as const`), então o TS acusa `Type '"archived"' is not assignable to type 'TaskStatus'` (TS2322), e o `pnpm build` falha. Em runtime, de fato, nada aconteceria, porque o tipo não existe lá. Mas o código nem chega a rodar.
- **No PATCH:** ✅ quem barra é o `@IsIn(STATUS_TYPE_LIST)`, executado pelo `ValidationPipe` → 400.
- **A ideia central:** são duas barreiras para dois mundos. O **tipo** protege o código que **você escreve** (compilação). O **validator** protege os dados que **chegam de fora** (runtime). Como os dois saem do mesmo array, nunca ficam dessincronizados.

---

## Revisão do código

1. **`@Transform` number → string no `title`:** `{"title":123}` vira `"123"` e é aceito, então o `@IsString()` nunca falha para números. Isso muda o contrato da API em silêncio. É válido se for intencional, mas o padrão mais comum é rejeitar (400) e deixar o cliente mandar o tipo certo. Decida de forma consciente.
2. **Imports não usados:** `IsEmpty`, `Max`, `MinLength` (Create), `IsEmpty` (Update), `IsPositive`, `IsString` (FilterTaskId). O `pnpm lint` aponta.
3. **Fonte única dos status ainda duplicada:** o union `TaskStatus` (entity) e o array `STATUS_TYPE_LIST` (utils) listam os valores separadamente. E `: TaskStatus[] = [...] as const` não faz sentido: a anotação alarga o tipo e anula o `as const`. Inverta: declare o array `as const` **sem anotação** e derive o tipo dele com `(typeof LISTA)[number]`. Coloque o array junto da entidade de task, que é do domínio de tasks, e não em `utils` genérico.
4. **`FilterTaskStatusDto.status?: string`** → deveria ser `TaskStatus`.
5. **Redundâncias:** `@IsString()` + `@IsIn()` no `status` (o `IsIn` já basta). `@IsNumberString()` + `@Matches()` no id (o regex já cobre).
6. **`@Query() data?: FilterTaskStatusDto`:** o `?` é desnecessário, porque `@Query()` sempre entrega um objeto (vazio se não houver query).
7. **Nomes:** a convenção do Nest é kebab-case (`create-task.dto.ts`), e `CreateTaskDto.dto.ts` repete "Dto". `FilterTaskIdDto` não filtra nada: é um parâmetro de rota (`TaskIdParamDto`).
8. **Service ainda usa `PostTask`/`PatchTask`:** funciona (são tipos estruturalmente compatíveis), mas agora existem duas descrições do mesmo body. Avalie se esses types ainda têm motivo para existir.

---

## Resumo do dia

- Validação em runtime precisa de **classe**: o metadata (`emitDecoratorMetadata`) diz ao pipe qual classe usar.
- `import type` de DTO em parâmetro decorado = validação desligada em silêncio.
- `whitelist` resolve o mass assignment. `forbidNonWhitelisted` (que depende dele) troca "remover" por "400".
- O pipe sempre transforma por dentro para validar. `transform: true` só decide o que chega ao handler (a instância e os primitivos convertidos).
- `PartialType`/`PickType`/`OmitType` são funções de runtime que preservam a validação. `Partial<>` é só tipo.
- Fonte única: array `as const` → tipo derivado (`(typeof X)[number]`) + `@IsIn(X)`. O tipo barra o código errado em compilação, e o validator barra o dado errado em runtime.
- PUT e PATCH agora diferem em runtime: o problema do dia 5 está resolvido.

## Pendências
- [x] Rodar o experimento D (`import type`) e confirmar o comportamento
- [x] Remover os imports não usados
- [x] Fonte única dos status: array `as const` + tipo derivado
- [x] Quebrar o ciclo entity → utils → entity (resolvido removendo o import de `utils`; o array continuou em `utils/`)
- [x] ~~(Opcional) Mover o array para o domínio de tasks~~: decidi manter `STATUS_TYPE_LIST` em `utils/`
- [x] `FilterTaskStatusDto.status?: string` → `TaskStatus`
- [x] Decidir sobre o `@Transform` no `title`: removido, `123` agora dá 400
- [ ] (Opcional) Renomear os arquivos para kebab-case
