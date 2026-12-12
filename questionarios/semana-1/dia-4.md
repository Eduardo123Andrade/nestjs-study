# Semana 1 · Dia 4 — `TasksModule`, `imports` e `exports`

**Data:** 2026-12-12
**Tópicos:** feature modules, encapsulamento de providers, `imports`/`exports`, módulos singleton, instâncias duplicadas

---

## Parte 1 — Experimentos

### A. Importar `TasksModule` no `ReportsModule` sem `exports`

**Minha resposta:**
> Nest can't resolve dependencies of the ReportsController (?). Please make sure that the argument TasksService at index [0] is available in the ReportsModule module.
>
> Potential solutions:
> - Is ReportsModule a valid NestJS module?
> - If TasksService is a provider, is it part of the current ReportsModule?
> - If TasksService is exported from a separate @Module, is that module imported within ReportsModule?
>
> ao importar o TaskModule no ReportModule tivemos problema de DI, mesmo chamando o moudlo o Nest nao consegue achar o provider que o ReportsController espera via DI, para isso devemos deixar explicito no TasksModules.

**Avaliação:** ✅ Correta.

**Complemento:** é a mesma mensagem do Dia 3, mas a causa é outra. No Dia 3 valia a 2ª sugestão (o provider não estava registrado). Agora vale a 3ª, só que pela metade: o módulo **está** importado, mas não **exporta** o service. Ler qual sugestão se encaixa é o jeito mais rápido de diagnosticar esse erro.

### B. Com `exports: [TasksService]`

**Minha resposta:**
> com isso o Nest sabe que o TasksServices esta sendo exportado pelo TasksModule. e tudo funciona como esperado
>
> o TaskModule incializa um singleton de TasksService e o mesmo estado é compartilhado entre os modulos.

**Avaliação:** ✅ Correta.

### C. `TasksService` direto em `providers` do `ReportsModule`

**Minha resposta:**
> dessa maneira DUAS instancias vao ser criadas, uma para o TasksModules e outra para o ReportsModule. entao, quando criamos uma task nova pela rota posts de tasks, ao chamarmos a summary a quantidade de tasks nao vai aumentar, vai ser a mesma quantidade inical que a sua instancia tem

**Avaliação:** ✅ Correta, e esse era o ponto mais importante do dia.

**Complemento:**
- É um bug silencioso: a app sobe, nada dá erro e os dados simplesmente divergem. Regra prática: **um provider é registrado em `providers` de um único módulo**. Quem mais precisar dele importa esse módulo.
- Há um segundo problema: se o `TasksService` tivesse dependências (um repositório, por exemplo), o `ReportsModule` teria que registrá-las também, duplicando ainda mais.

---

## Parte 2 — Perguntas

### 1. O que a CLI mudou no `app.module.ts`?

**Minha resposta:**
> importou um novo modulo ReportsModule

**Avaliação:** ⚠️ Parcial. A ideia está certa, mas a pergunta era sobre o `nest g module tasks`.

**Complemento:** a CLI criou `tasks/tasks.module.ts` e adicionou `TasksModule` ao array **`imports`** do `AppModule`, com o `import` do TS no topo. Com o `reports` aconteceu a mesma coisa. Compare com o D2: o `nest g controller` mexe em `controllers`, e o `nest g module` mexe em `imports`, porque em `imports` só entram módulos.

### 2. Por que um provider de outro módulo dá erro se não for exportado?

**Minha resposta:**
> o Nest continua sem saber de onde buscar, pois ele procura inicialmente no proprio @Module(). quando exportamos dizemos publicamente para o Nest "Caso precise desse provider voce vai encontrar comigo".

**Avaliação:** ✅ Correta.

**Complemento:**
- Para resolver uma dependência, o Nest procura em dois lugares: (1) nos `providers` do próprio módulo e (2) nos **exports** dos módulos listados em `imports`. Ele não varre a aplicação inteira.
- É **encapsulamento** de propósito: o módulo escolhe sua API pública, e o resto fica como detalhe interno que pode mudar sem quebrar ninguém. É o mesmo princípio de `private`/`public` numa classe, só que no nível de módulo.
- Exceção para conhecer: módulos marcados com `@Global()` têm exports visíveis em todo lugar sem import. Use com parcimônia. O `ConfigModule` da Semana 3 costuma ser global.

### 3. O que aconteceu com as instâncias no experimento C?

**Minha resposta:**
> cada modulo criou sua propria instancia e cada uma com o seu proprio estado interno. no experimento B é uma unica instancia criada pelo TaskModule compartilhada com o ReportsModule

**Avaliação:** ✅ Correta.

**Complemento:** "singleton" no Nest é singleton **por módulo que registra o provider**, não "um por classe na app inteira". Registrar em dois módulos gera duas instâncias.

### 4. Diferença entre `exports: [TasksService]` e `imports: [TasksModule]`

**Minha resposta:**
> com o export dizemos que aquele modulo esta exportando alguma instancia de provider para ser usada em outros modulos. quando usamos import dizemos que estamos importandoa quele modulo em outro modulo, para que possamos usar suas instancias publicas

**Avaliação:** ✅ Correta.

**Complemento:** `exports` é a decisão de quem **fornece** ("isto é público"). `imports` é a decisão de quem **consome** ("eu dependo deste módulo"). As duas são necessárias. Um módulo também pode **reexportar** um módulo que importou (`exports: [OutroModule]`), repassando os exports dele adiante.

---

## Revisão do código

1. **`ReportsModule` ficou no estado do experimento C:** `providers: [TasksService]` e o `TasksModule` importado no TS mas fora de `imports`. Esse é justamente o bug de instâncias duplicadas.
2. **Rota:** o pedido era `GET /reports/summary`, mas ficou `GET /summary`. O prefixo do `@Controller` deveria ser o recurso (`reports`) e o `@Get` o caminho (`summary`).
3. **Imports não usados:** `TasksModule` em `reports.module.ts` (some quando o item 1 for corrigido) e `Injectable` em `reports.controller.ts`.
4. **`getStats()` retorna um número cru** (`this.tasks.length`). Duas questões: `GET /tasks/stats` deixa de devolver um objeto e passa a devolver só `3`, e um número solto não pode ganhar campos depois sem quebrar quem consome. Prefira algo como `{ total: 3 }`, e talvez a contagem por status que ficou como opcional no D3.

---

## Resumo do dia

- Feature module agrupa controllers + providers de uma funcionalidade. O `AppModule` vira a raiz que importa os feature modules.
- Providers são **privados ao módulo** por padrão. Para outro módulo usar, precisa de `exports` no fornecedor **e** `imports` no consumidor.
- O Nest resolve dependências nos `providers` do módulo + nos exports dos módulos importados.
- Registrar o mesmo provider em dois módulos = duas instâncias = estado divergente, sem erro nenhum.
- `nest g module` adiciona ao `imports` do `AppModule`.

## Pendências
- [x] `ReportsModule` importando `TasksModule` em vez de registrar `TasksService`
- [x] Rota `GET /reports/summary`
- [x] Remover imports não usados
- [x] `getStats()` retornar um objeto (`{ total }` ou contagem por status)
