# Semana 1 · Dia 5 — CRUD completo em memória

**Data:** 2026-12-12
**Tópicos:** `@Put`/`@Patch`, PUT vs PATCH, idempotência, status codes, `Omit`/`Partial`/`Pick`, mass assignment

---

## Parte 1 — Exercícios

### 1, 2 e 4. PATCH, PUT e tipos de entrada

**Minha resposta:**
> 1 - feito
> 2 - feito
> 4 - feito

**Avaliação:** ⚠️ As rotas funcionam, mas o PUT se comporta como PATCH.

**Complemento:**
- Os dois handlers chamam o mesmo `updateTask`, que faz `{ ...task, ...taskData }`. Por isso um PUT com `{"title":"x"}` (sem `status`) é aceito e **mantém o status antigo**, que é exatamente a semântica de PATCH.
- O tipo `PutTask` exige `status`, mas tipo não existe em runtime: nada rejeita o body incompleto. O conserto de verdade é validação (D6): um PUT incompleto deveria responder **400**.
- `UpdateTask = PatchTask | PutTask` é redundante: todo `PutTask` já é um `PatchTask` (todos os campos de `PutTask` cabem em um `Partial`). Basta `PatchTask`.
- `Omit<Task, 'id'>` e `Partial<...>` foram bem usados. Para consistência, o POST poderia ter um tipo com nome próprio (`CreateTask`), em vez de `Pick<Task, 'title'>` no controller e `{ title: string }` no service.

### 3. DELETE de id inexistente

**Minha resposta:**
> mantive sem busca para evitar fazer uma consulta para encontrar e depois criar um novo array, dessa maneira o servidor so tem um trabalho e o usuario vai saber que deletou mesmo que nao exista, mantem indepotente pois o id sumiu independente de quantas requisicoes sao feitas

**Avaliação:** ✅ A escolha é válida, mas dois argumentos não se sustentam.

**Complemento:**
- **Idempotência fala do estado do servidor, não da resposta.** Responder 204 e depois 404 também é idempotente: o estado final (tarefa ausente) é o mesmo. Então idempotência não decide entre 204 e 404.
- **"Um trabalho só":** o `filter` já percorre o array inteiro e cria outro. O `findIndex` + `splice` faria o mesmo trabalho ou menos. Desempenho não é o critério aqui.
- **O trade-off real:** 204 sempre é mais simples para o cliente ("garanta que não existe"). 404 revela erros do cliente, como um id digitado errado, que o 204 esconde. As duas escolhas são aceitas no mercado. O importante é ser **consistente** na API.

### 5. Evitar busca duplicada

**Minha resposta:**
> criei uma funcao privada que busca o index, o controller nao precisa asber como o service funciona internamente e consigo evitar fazer varias busca em um mesmo handler apenas usando o index do array

**Avaliação:** ✅ Correta e bem feita.

**Complemento:** `findIndexByIdOrThrow` concentra a regra "achar ou 404" num único lugar. Além disso, o `updateTask` cria um **objeto novo** em vez de mutar o existente, o que é uma boa decisão (veja o experimento C).

---

## Parte 2 — Perguntas

### 1. Diferença entre PUT e PATCH na implementação

**Minha resposta:**
> nao tem uma diferenca no handler, mas o controller deixa claro que os campos sao opcionais no patch e obrigatorios no put.

**Avaliação:** ⚠️ Honesta, mas confirma o problema: a diferença só existe nos tipos, que somem em runtime.

**Complemento:** o exemplo pedido era `{"title":"x"}`. No PATCH ele muda só o título. No PUT deveria ser **rejeitado** (400), porque falta `status`, ou, numa API que aceita substituições parciais, o status deveria voltar ao padrão. Na implementação atual os dois produzem o mesmo resultado.

### 2. DELETE inexistente: 204 ou 404?

**Minha resposta:**
> mantive 204 indepotente

**Avaliação:** ✅ A escolha é válida. O complemento sobre idempotência está no exercício 3.

### 3. O PATCH é idempotente? E "incrementar visualizações"?

**Minha resposta:**
> sim, nao afeta a quantidade de dados no array

**Avaliação:** ⚠️ A conclusão está certa, mas pelo motivo errado, e faltou a segunda parte.

**Complemento:**
- Idempotência não é sobre a **quantidade** de itens, e sim sobre o **estado final**: aplicar `{"status":"done"}` 1 ou 10 vezes deixa a tarefa igual. Por isso é idempotente.
- "Incrementar visualizações" (`views += 1`) **não** é idempotente: 10 requisições geram +10. Por isso o PATCH é "depende da operação", e por isso clientes não podem repetir PATCH/POST automaticamente com segurança.

### 4. Experimentos A e B: o que deu errado e qual a causa raiz?

**Minha resposta:**
> experimento A: nao houve erro, o TS nao impede em execucao pois é apenas para desenvolvimento para ter bloqueio em tempo de execucao eu preciso validar o dado
> experimento B: o ID enviado no body é ignorado repetido o ID do objeto original justamente para garantir que nao mude o a identificacao do objeto. isso é algo interno do sistema e nao algo editavel pelo usuario

**Avaliação:** A ✅ correta. B ⚠️ incompleta.

**Complemento:**
- **A:** exato. `"banana"` foi gravado como status. Os tipos do TS são apagados na compilação.
- **B:** o `id: task.id` no final do spread protege o id. Mas o `"hack": true` **entrou** na tarefa: `{ ...task, ...taskData }` copia **qualquer** campo do body. Confira com `GET /tasks/1`. Isso se chama **mass assignment**, e é uma vulnerabilidade real: imagine um `{"role":"admin"}` num PATCH de usuário.
- **Causa raiz dos dois:** o body não é validado nem filtrado em runtime. O D6 resolve isso com `ValidationPipe` + `whitelist`.
- Proteger o id com `id: task.id` funciona, mas é uma "lista negra" (bloquear o que é proibido). A abordagem segura é a "lista branca": aceitar **só** os campos permitidos.

### Experimento C (não respondido)

**Complemento:** `getTaskByID` e `getTasksByStatus` retornam **referências** para os objetos do array. Se outro service fizer `task.status = 'done'` no retorno, altera o estado interno sem passar pelas regras do `TasksService`. Pelo HTTP não acontece, porque a resposta é serializada em JSON. O `updateTask` já evita esse problema do lado dele, porque substitui o objeto em vez de mutá-lo.

---

## Revisão do código

1. **`import { findIndex } from 'rxjs'`** no service: não é usado e veio de um auto-import do editor. O oxlint aponta.
2. **PUT = PATCH** em runtime (Parte 1).
3. **Mass assignment** pelo spread (experimento B). Fica para o D6 com `whitelist`.
4. `UpdateTask` redundante. Tipo do POST sem nome próprio.

---

## Resumo do dia

- PUT substitui (body completo), PATCH altera parcialmente. A diferença tem que existir **em runtime**, não só nos tipos.
- Idempotência = mesmo **estado final** após N repetições. Não depende da resposta nem da quantidade de itens.
- 204 vs 404 no DELETE é escolha de design. Idempotência não decide; consistência sim.
- Spread do body = mass assignment. Use lista branca de campos, e não lista negra.
- Sem validação em runtime, qualquer body passa: é o gancho para o D6.

## Pendências
- [x] Remover o import de `rxjs`
- [x] (Opcional) Remover `UpdateTask` e dar nome ao tipo do POST
- [ ] Ver o `hack: true` com `GET /tasks/1` após o experimento B
