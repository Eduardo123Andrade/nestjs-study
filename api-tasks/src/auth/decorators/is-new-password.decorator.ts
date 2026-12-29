import { applyDecorators } from '@nestjs/common';
import { IsString, MinLength } from 'class-validator';

// Regras para CRIAR uma senha (cadastro, troca de senha). Não usar no login.
// Sem trim nem toLowerCase: a senha é exatamente o que a pessoa digitou.
export function IsNewPassword() {
  return applyDecorators(IsString(), MinLength(8));
}
