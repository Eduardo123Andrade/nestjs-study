// O token ainda é válido, mas o usuário dele foi apagado do banco.
// A mensagem diz o que fazer, sem revelar que a conta não existe mais.
export class UserNoLongerExistsException extends Error {
  constructor() {
    super('Sua sessão não é mais válida, faça login novamente');
    this.name = 'UserNoLongerExistsException';
  }
}
