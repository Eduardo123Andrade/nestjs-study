// Sem o e-mail na mensagem: ela vai para o log do DomainFilter.
export class EmailAlreadyInUseException extends Error {
  constructor() {
    super('Este e-mail já está em uso');
    this.name = 'EmailAlreadyInUseException';
  }
}
