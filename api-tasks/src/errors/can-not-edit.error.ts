import { TaskStatus } from '../tasks/entity/task.entity.js';

// Exceção de domínio: não sabe nada de HTTP (sem status).
// Quem decide que ela vira 409 é o DomainFilter.
export class CanNotEditException extends Error {
  constructor(status: TaskStatus) {
    super(`A task com status ${status} não pode ser editada`);
    this.name = 'CanNotEditException';
  }
}
