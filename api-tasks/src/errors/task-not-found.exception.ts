import { NotFoundException } from '@nestjs/common';

// Exceção HTTP: estende NotFoundException, então o próprio Nest já sabe que é 404.
export class TaskNotFoundException extends NotFoundException {
  constructor(id: string) {
    super(`Task ${id} não encontrada`);
  }
}
