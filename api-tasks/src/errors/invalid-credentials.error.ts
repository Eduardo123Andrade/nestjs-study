// Mesma mensagem para e-mail inexistente e senha errada: não revela quem tem conta.
export class InvalidCredentialsException extends Error {
  constructor() {
    super('E-mail ou senha inválidos');
    this.name = 'InvalidCredentialsException';
  }
}
