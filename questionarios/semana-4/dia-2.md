# Semana 4 · Dia 2 — Login + geração de JWT

**Data:** 2026-12-29
**Tópicos:** estrutura do JWT, assinatura HS256, `sub`/`iat`/`exp`, expiração e revogação, `JwtModule.registerAsync`, `JwtService`, enumeração de usuários por mensagem e por tempo, hash falso, `OnModuleInit`

---

## Parte 1 — Conceitos

### 1. Quem intercepta um JWT consegue ler o payload? E alterar o `sub` para virar outro usuário? Por quê?

**Minha resposta:**
> sim e sim. pois o JWT não um hash e nem criptografado. mas é possivel validar se um JWT foi alterado ou nao para
> validar ou invalidar o acesso

**Avaliação:** ⚠️ Ler, sim. O texto até pode ser editado, mas sem o segredo não dá para gerar a assinatura nova, então o token é recusado. O payload é público, mas protegido contra alteração.

### 2. O que você colocaria no payload e o que nunca colocaria? O `name` deveria ir?

**Minha resposta:**
> o id do usuario e permissoes (se necessario). se nao me engano ele ja tem um campo para expiracao

**Avaliação:** ✅ O campo é o `exp`, preenchido pelo `expiresIn`. Senha, hash e dados sensíveis nunca entram.

**Complemento:** `name` e permissões ficam desatualizados se mudarem no banco: um ADMIN rebaixado continua ADMIN até o token expirar. Voltar nisso no D5.

### 3. Um token com validade de 30 dias vazou. O que o servidor consegue fazer? E se a validade for de 15 minutos?

**Minha resposta:**
> nada, o melhor que pode ser feito é mudar a chave de valida do token para invalidar todos de uma vez e os usuario precisarem
> fazer login novamente. se for de 15 minutos, a janela de ataque é curta, mas se tiver apenas o JWT o usuario vai precisar logar a cada 15 minutos

**Avaliação:** ⚠️ "Nada" vale só para o JWT puro. Dá para revogar um token só com uma lista de bloqueio ou uma versão do token no banco, ao custo de uma consulta por requisição. O novo login a cada 15 minutos se resolve com um refresh token.

### 4. Você apagou um usuário do banco, mas o token dele ainda não expirou. O que acontece na próxima requisição?

**Minha resposta:**
> vai passar na validacao do token, mas vai da erro ao tentar salvar uma taks, por exemplo. onde precisar do id so usuario no banco nao vai ter
> o efeito desejado

**Avaliação:** ✅ Criar uma task viola a chave estrangeira, e listar devolve uma lista vazia, como se estivesse tudo certo. No D3, decidir se a strategy consulta o banco.

### 5. E-mail inexistente e senha errada devem dar respostas diferentes?

**Minha resposta:**
> nao, isso diz ao atacante se o usuario existe ou nao. uma mensgem generica de credenciais invalidas resolve

**Avaliação:** ✅ Mesma mensagem e mesmo status (401) nos dois casos.

### 6. Se o e-mail não existe e você retorna na hora, sem chamar o bcrypt, o que um atacante consegue medir? Como evitar?

**Minha resposta:**
> pode medir o tempo de resposta, se o email existir a request é mais lenta e ele pode tentar apenas mudando a senha ate acertar

**Avaliação:** ⚠️ Certo sobre a medição, faltou como evitar: rodar o `compare` também sem usuário, contra um hash bcrypt válido e com o mesmo custo dos reais.

### 7. Dá para reaproveitar o `PEPPER_HASH` como segredo do JWT?

**Minha resposta:**
> poder pode, isso valida o JWT, mas se vazar todas as segurancas de senha e acesso serao comprometidas

**Avaliação:** ⚠️ Certo sobre o vazamento, faltou a troca. Trocar o segredo do JWT só obriga a fazer login de novo; trocar o pepper invalida todas as senhas. Com um valor só, a medida de emergência da pergunta 3 derrubaria as senhas.

---

## Parte 2 — Dúvidas e decisões durante o código

### 1. Por que `JwtModule`, e não só o service? Não dava para fazer como no hash service?

O `JwtModule` recebe a configuração e exporta o `JwtService` já pronto. Declarar o `JwtService` direto nos `providers` cria uma instância sem segredo. O `bcrypt` não tem integração com o Nest, por isso ali o service foi escrito à mão.

**Decisão:** interface `ITokenService`, com o `JwtTokenService` usando o `JwtService` por dentro. O método recebe só o `userId`, então o `passwordHash` não tem como ir parar no token.

### 2. Como validar `JWT_EXPIRES_IN` no formato `15m`, `1h`?

`@Matches` com unidade obrigatória: a string `"900"`, sem unidade, seria lida como 900 **milissegundos**.

### 3. O login devolve 200 ou 201?

**Minha resposta:**
> tecnicamente estamos criando o JWT, isso poderia vir acompanho de um refresh token em um banco ou num redis da vida

**Avaliação:** ✅ Bom argumento, e um `POST /sessions` com 201 seria coerente. Ficou 200: o JWT não é guardado no servidor, e é o que o OAuth 2.0 usa na resposta de token.

### 4. Por que gerar o token só depois do `if`?

Antes da checagem, a variável guardaria um acesso real à conta mesmo com a senha errada, e bastaria um log no meio para vazar.

### 5. O token vai no header ou no body? E em cookie?

Na resposta do login, no body. O header `Authorization: Bearer` é usado pelo cliente nas requisições seguintes. Cookie `HttpOnly` combina com um front no navegador: ficou para o S6D7, junto do refresh token.

---

## Parte 3 — Fechamento

### 1. Por que a assinatura do token adulterado não bate?

Testei: o token original passou no `verifyAsync`, e o que teve o `sub` trocado deu `JsonWebTokenError: invalid signature`.

**Complemento:** a assinatura é um HMAC de `header.payload`. Com outro payload, o servidor calcula outro valor, diferente do que veio no token.

### 2. Com a API em duas máquinas e o mesmo `JWT_SECRET`, um token gerado na primeira funciona na segunda?

**Minha resposta:**
> sim, o payload é o mesmo e secret tbm

**Avaliação:** ✅ O token carrega tudo que a validação precisa, e nada fica guardado na primeira máquina (*stateless*).

### 3. Por que o hash falso é gerado no `onModuleInit`, e não fixo no código nem a cada login?

**Minha resposta:**
> pq asism so gera uma vez e o atacante nao vai ter tempo de resposta diferente na requisicao e nem o server vai ter que processar
> a cada request criar um hash falso

**Avaliação:** ✅ Faltou só o motivo de não ser fixo no código: o custo ficaria preso no hash, e mudar o `BCRYPT_COST` traria a diferença de tempo de volta.

---

## Testes por HTTP

| Teste | Resultado |
|---|---|
| Login válido, com e-mail em maiúsculas | 200, com `accessToken` |
| Payload do token | só `sub`, `iat` e `exp`; `exp - iat` = 900 s |
| Senha errada e e-mail inexistente | 401, mesma mensagem |
| Sem senha, senha vazia, e-mail numérico, campo extra | 400 |

Tempo do hash falso:

| Medição | E-mail inexistente | Senha errada |
|---|---|---|
| Só o `compare`, com `'invalid-hash'` | 0,18 ms | 194,95 ms |
| Requisição inteira, com o hash falso real (mediana de 15) | 224,1 ms | 226,9 ms |
