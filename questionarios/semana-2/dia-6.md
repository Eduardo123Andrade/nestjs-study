# Semana 2 · Dia 6 — Ordem do ciclo da requisição

**Data:** 2026-12-17
**Tópicos:** middleware → guards → interceptors → pipes → handler → interceptors → filters, escopos (global / controller / rota), caminho do erro

---

## Versão 1 — minha descrição (hipótese, antes de consultar a doc)

**Minha descrição:**

```
Request -> AppModules -> Logger Middleware -> ApiKeyGuard
                        valido -> sim -> Interceptors -> controller -> handler -> service (provider)
                                                        error -> nao -> handler controller -> controller -> interceptor (saida) -> mapeia dados -> client
                                                            -> sim -> Filter -> client
                        -> nao
                            -> erro -> sim -> Filter -> client
                                    -> nao -> client
```

**Diagrama (desenhado pelo Claude a partir da descrição, sem correções):**

```mermaid
flowchart LR
    REQ([Request]) --> MOD[AppModule] --> MW[LoggerMiddleware] --> G{ApiKeyGuard<br/>válido?}

    G -- sim --> INT_IN[Interceptors] --> CTRL[Controller] --> H[Handler] --> SVC[Service<br/>provider]
    SVC --> E1{erro?}
    E1 -- não --> H2[Handler] --> CTRL2[Controller] --> INT_OUT[Interceptor<br/>saída] --> MAP[mapeia dados] --> C1([Client])
    E1 -- sim --> F1[Filter] --> C2([Client])

    G -- não --> E2{erro?}
    E2 -- sim --> F2[Filter] --> C3([Client])
    E2 -- não --> C4([Client])
```

---

## Versão 2 — ajustes

**Minha descrição (acréscimos):**

```
client -> server
    -> cria um app usando o AppModules

App modules -> importa os modulos das aplicacoes e prove os interceptors, guards e filters

Middleware -> erro -> sim -> Filter -> client
    -> nao -> (caminho ja descrito)

controller ->
    -> handler -> valida dados de entrada (class-validator)
        -> valido -> sim -> service -> ....
                    -> nao -> Filter -> client

Middleware -> listen (finish) -> sim -> sabe que terminou a reques faz o que ta programado
            -> nao -> nao faz nada na volta
```

**Diagrama (desenhado pelo Claude a partir da descrição, sem correções):**

```mermaid
flowchart TD
    subgraph BOOT[Inicialização do servidor]
        direction LR
        S([server sobe]) --> APP[cria o app usando o AppModule]
        APP --> IMP[AppModule importa os módulos<br/>e provê interceptors, guards e filters]
    end

    REQ([Request]) --> MOD[AppModule] --> MW[LoggerMiddleware]
    MW --> EM{erro?}
    EM -- sim --> F0[Filter] --> RES
    EM -- não --> G{ApiKeyGuard<br/>válido?}

    G -- sim --> INT_IN[Interceptors] --> CTRL[Controller] --> H[Handler]
    H --> V{valida dados de entrada<br/>class-validator<br/>válido?}
    V -- não --> F1[Filter] --> RES
    V -- sim --> SVC[Service<br/>provider]
    SVC --> E1{erro?}
    E1 -- não --> H2[Handler] --> CTRL2[Controller] --> INT_OUT[Interceptor<br/>saída] --> MAP[mapeia dados] --> RES
    E1 -- sim --> F2[Filter] --> RES

    G -- não --> E2{erro?}
    E2 -- sim --> F3[Filter] --> RES
    E2 -- não --> RES

    RES([resposta enviada ao client]) --> FIN{middleware ouve<br/>o evento finish?}
    FIN -- sim --> LOG[sabe que a request terminou<br/>e faz o que está programado]
    FIN -- não --> NADA[não faz nada na volta]
```

---

## Versão 3 — guard em detalhe, escolha do filtro, erro depois do service

**Minha descrição (acréscimos):**

```
ApiGuard -> apikey valida -> sim -> user valido -> sim -> monta user na request -> continua o fluxo da requisicao pro interceptor -> ....

ApiGuard -> apikey valida -> sim -> user valido -> nao -> lanca erro -> Filter -> Middleware -> client


ApiGuard -> apikey valida -> nao -> lanca erro -> Filter -> Middleware -> client
    -> return false -> cliente recebe 403


erros -> tipo http -> HttpExceptionFilter
        -> tipo entity -> DomainExceptionFilter
        -> qualquer outro -> DefaultFilter (CatchAll)

erros apos o service -> interceptor sabe, mas passa pra cima se nao for feito nenhuma tratativa
```

**Ajuste:**
> todos os erros passando pelo middleware na volta nao so do guard
>
> todo caminho volta pelo middleware mesmo que nao de erro

**Diagrama (desenhado pelo Claude a partir da descrição, sem correções):**

```mermaid
flowchart TD
    subgraph BOOT[Inicialização do servidor]
        direction LR
        S([server sobe]) --> APP[cria o app usando o AppModule]
        APP --> IMP[AppModule importa os módulos<br/>e provê interceptors, guards e filters]
    end

    REQ([Request]) --> MOD[AppModule] --> MW[LoggerMiddleware]
    MW --> EM{erro?}
    EM -- sim --> F0[Filter] --> MWV
    EM -- não --> GK

    subgraph GUARD[ApiKeyGuard]
        GK{apikey válida?}
        GK -- sim --> GU{user válido?}
        GU -- sim --> GSET[monta user na request]
        GU -- não --> GE1[lança erro]
        GK -- não --> GE2[lança erro]
        GK -. return false .-> G403[client recebe 403]
    end

    GE1 --> FG1[Filter] --> MWV
    GE2 --> FG2[Filter] --> MWV
    G403 --> MWV

    GSET --> INT_IN[Interceptors] --> CTRL[Controller] --> H[Handler]
    H --> V{valida dados de entrada<br/>class-validator<br/>válido?}
    V -- não --> F1[Filter] --> MWV
    V -- sim --> SVC[Service<br/>provider]
    SVC --> E1{erro?}
    E1 -- não --> H2[Handler] --> CTRL2[Controller] --> INT_OUT[Interceptor<br/>saída] --> MAP[mapeia dados] --> MWV
    E1 -- sim --> INT_ERR{interceptor sabe do erro<br/>fez alguma tratativa?}
    INT_ERR -- não --> F2[Filter] --> MWV
    INT_ERR -- sim --> TRAT[tratativa<br/>ainda não descrita]

    MWV[Middleware<br/>volta] --> RES

    RES([resposta enviada ao client]) --> FIN{middleware ouve<br/>o evento finish?}
    FIN -- sim --> LOG[sabe que a request terminou<br/>e faz o que está programado]
    FIN -- não --> NADA[não faz nada na volta]
```

**Qual filtro trata o erro (todo nó "Filter" acima):**

```mermaid
flowchart LR
    ERR([erro lançado]) --> T{tipo do erro}
    T -- HTTP --> HF[HttpExceptionFilter]
    T -- de entidade / domínio --> DF[DomainExceptionFilter]
    T -- qualquer outro --> CA[DefaultFilter<br/>catch-all]
    HF --> R([client])
    DF --> R
    CA --> R
```

---

## Versão 4 — o middleware não participa da volta

**Minha descrição:**
> ele so observa o finish, nao faz nada depois do next, apenas observva se terminou
>
> o middleware observa se a request terminou para poder logar a duracao da request, entao a requisicao nao votla o express avisa que acabou

**Ajuste:**

```
controller ->
    -> handler -> valida dados de entrada (class-validator)
        -> valido -> sim -> service -> ....
                    -> nao -> error ->  Filter -> client
@CurrentUser -> decorator que envia o usuario da request para os handlers dos controlles se necessario
```

```
controller ->
    valida dados de entrada (class-validator)
        -> valido -> sim -> -> handler -> service -> ....
                    -> nao -> error ->  Filter -> client
```

**Diagrama (desenhado pelo Claude a partir da descrição, sem correções):**

```mermaid
flowchart TD
    subgraph BOOT[Inicialização do servidor]
        direction LR
        S([server sobe]) --> APP[cria o app usando o AppModule]
        APP --> IMP[AppModule importa os módulos<br/>e provê interceptors, guards e filters]
    end

    REQ([Request]) --> MOD[AppModule] --> MW[LoggerMiddleware]
    MW --> EM{erro?}
    EM -- sim --> F0[Filter] --> RES
    EM -- não --> GK

    subgraph GUARD[ApiKeyGuard]
        GK{apikey válida?}
        GK -- sim --> GU{user válido?}
        GU -- sim --> GSET[monta user na request]
        GU -- não --> GE1[lança erro]
        GK -- não --> GE2[lança erro]
        GK -. return false .-> G403[client recebe 403]
    end

    GE1 --> FG1[Filter] --> RES
    GE2 --> FG2[Filter] --> RES
    G403 --> RES

    GSET --> INT_IN[Interceptors] --> CTRL[Controller] --> V{valida dados de entrada<br/>class-validator<br/>válido?}
    V -- não --> VE[error] --> F1[Filter] --> RES
    V -- sim --> H[Handler] --> SVC[Service<br/>provider]
    SVC --> E1{erro?}
    E1 -- não --> H2[Handler] --> CTRL2[Controller] --> INT_OUT[Interceptor<br/>saída] --> MAP[mapeia dados] --> RES
    E1 -- sim --> INT_ERR{interceptor sabe do erro<br/>fez alguma tratativa?}
    INT_ERR -- não --> F2[Filter] --> RES
    INT_ERR -- sim --> TRAT[tratativa<br/>ainda não descrita]

    GSET -. user na request .-> CU["@CurrentUser<br/>envia o usuário da request<br/>para o handler, se necessário"]
    CU -.-> H

    RES([resposta enviada ao client]) --> EXP[Express avisa que acabou<br/>evento finish]
    EXP --> FIN{middleware ouve<br/>o evento finish?}
    FIN -- sim --> LOG[LoggerMiddleware loga<br/>a duração da request]
    FIN -- não --> NADA[não faz nada na volta]
```

A escolha do filtro continua igual à da Versão 3.

---

## Versão 5 — escopos, interceptor que trata o erro, AppModule só na inicialização

**Minha descrição:**
> primeiro o global e depois o do controller. recebe o que o tratamento mapear, e o filter nao é chamado. o app module é usado para inicializado so servico

**Ajuste:**
> no interceptor ele passa pelos filtro tbm se tiver erro
>
> na volta é invertido, primeiro o do controller depois o global

**Diagrama (desenhado pelo Claude a partir da descrição, sem correções):**

```mermaid
flowchart TD
    subgraph BOOT[Inicialização do servidor]
        direction LR
        S([server sobe]) --> APP[cria o app usando o AppModule<br/>usado só na inicialização]
        APP --> IMP[AppModule importa os módulos<br/>e provê interceptors, guards e filters]
    end

    REQ([Request]) --> MW[LoggerMiddleware]
    MW --> EM{erro?}
    EM -- sim --> F0[Filter] --> RES
    EM -- não --> GK

    subgraph GUARD[ApiKeyGuard]
        GK{apikey válida?}
        GK -- sim --> GU{user válido?}
        GU -- sim --> GSET[monta user na request]
        GU -- não --> GE1[lança erro]
        GK -- não --> GE2[lança erro]
        GK -. return false .-> G403[client recebe 403]
    end

    GE1 --> FG1[Filter] --> RES
    GE2 --> FG2[Filter] --> RES
    G403 --> RES

    GSET --> INT_IN[Interceptors<br/>1º global, depois o do controller] --> EI{erro?}
    EI -- sim --> FI1[Filter] --> RES
    EI -- não --> CTRL[Controller] --> V{valida dados de entrada<br/>class-validator<br/>válido?}
    V -- não --> VE[error] --> F1[Filter] --> RES
    V -- sim --> H[Handler] --> SVC[Service<br/>provider]
    SVC --> E1{erro?}
    E1 -- não --> H2[Handler] --> CTRL2[Controller] --> INT_OUT[Interceptors saída<br/>1º o do controller, depois o global] --> EO{erro?}
    EO -- sim --> FI2[Filter] --> RES
    EO -- não --> MAP[mapeia dados] --> RES
    E1 -- sim --> INT_ERR{interceptor sabe do erro<br/>fez alguma tratativa?}
    INT_ERR -- não --> F2[Filter] --> RES
    INT_ERR -- sim --> TRAT[client recebe o que o<br/>tratamento mapear<br/>filter não é chamado] --> RES

    GSET -. user na request .-> CU["@CurrentUser<br/>envia o usuário da request<br/>para o handler, se necessário"]
    CU -.-> H

    RES([resposta enviada ao client]) --> EXP[Express avisa que acabou<br/>evento finish]
    EXP --> FIN{middleware ouve<br/>o evento finish?}
    FIN -- sim --> LOG[LoggerMiddleware loga<br/>a duração da request]
    FIN -- não --> NADA[não faz nada na volta]
```

A escolha do filtro continua igual à da Versão 3.

---

## Comparação com a doc oficial ([Request lifecycle](https://docs.nestjs.com/faq/request-lifecycle))

**Minha resposta:**
> acertei a ordem, faltou o pipe no desenho

**Avaliação:** ✅ A ordem está certa: middleware → guard → interceptor (ida) → validação → handler → service → interceptor (volta) → filter. A cebola dos interceptors também está certa: global → controller na ida, controller → global na volta. Em cinco versões, o desenho saiu de "erro só no guard e no service" para "erro em todas as etapas". E a conclusão de que o middleware não participa da volta (só ouve o `finish`) foi tirada do próprio código.

O que faltava ou estava diferente:
- **Pipes:** a "validação de dados de entrada" é a etapa de **pipes** (o `ValidationPipe` global do `main.ts`). Na Versão 1 ela não existia, e até a Versão 3 ficou dentro do handler. Só passou para antes do handler na Versão 4, com o argumento de "um parâmetro de função precisa existir antes de a função rodar".
- **`return false` no guard → 403 direto para o client:** na verdade o Nest **lança uma `ForbiddenException`**, e ela passa pelos **filtros** como qualquer outro erro. Por isso o 403 sai no formato do seu `HttpExceptionFilter`. No desenho ele pulava o filter.
- **"Controller" como etapa separada** (Interceptors → Controller → validação → Handler, e Handler → Controller na volta): a classe do controller não é uma etapa do ciclo. O que roda é o **método** (o handler). A doc chama essa etapa de *Controller (method handler)*.
- **Escopo de rota:** cada etapa tem até três níveis (global, controller, rota). Os pipes ainda têm um quarto, o de **parâmetro** (`@Param('id', ParseIntPipe)`).
- **Filtros na ordem inversa:** os filtros procuram primeiro na **rota**, depois no controller, depois o global, e **só um** trata cada exceção. Entre os seus três filtros globais, o Nest escolhe pelo tipo do erro (`@Catch`), que foi o que você desenhou.
- **Erro em pipe também passa pelos interceptors** (correção feita depois do Dia 7): só o middleware e o guard mandam o erro direto para o filtro. O erro de validação (400) e o erro lançado num interceptor de ida passam pelo caminho de erro dos interceptors de fora antes de chegar ao filtro. A primeira versão deste diagrama de referência mandava o erro do pipe direto ao filtro, e o teste 5 do Dia 7 mostrou que não é assim.
- **Middleware também tem escopo:** primeiro o global (`app.use`), depois os de módulo (`configure(consumer)`), como o seu `LoggerMiddleware`.

**Complemento:** o `@CurrentUser()` e o `@ApiKey()` não são pipes, mas são resolvidos **no mesmo momento**, quando o Nest monta os argumentos do handler. Por isso um pipe pode receber o valor deles (pergunta 4 do Dia 5).

### Diagrama de referência (pela doc)

```mermaid
flowchart TD
    REQ([Request]) --> MW["Middleware<br/>global → módulo<br/>(LoggerMiddleware registra o finish)"]
    MW --> G["Guards<br/>global → controller → rota<br/>(ApiKeyGuard grava request.user)"]
    G --> II["Interceptors — ida<br/>global → controller → rota"]
    II --> P["Pipes + param decorators<br/>global → controller → rota → parâmetro<br/>(ValidationPipe + DTO, @CurrentUser lê request.user)"]
    P --> H[Handler<br/>método do controller]
    H --> S[Service]
    S --> IO["Interceptors — volta<br/>rota → controller → global<br/>(TransformResponseInterceptor)"]
    IO --> RES([Resposta])

    MW -. erro .-> F
    G -. "erro / return false (403)" .-> F
    II -. erro: só os interceptors de fora veem .-> IO
    P -. erro .-> IO
    H -. erro .-> IO
    S -. erro .-> IO
    IO -. erro não tratado .-> F["Exception filters<br/>rota → controller → global<br/>só um trata (escolha por @Catch)"]
    F --> RES

    RES --> FIN[Express emite finish → LoggerMiddleware loga a duração]
```
