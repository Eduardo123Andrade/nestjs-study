export class TaskConflictException extends Error {
  constructor(taskId: string) {
    super(
      `Não foi possivel atualizar a task ${taskId}, atualize a pagina e tente novamente`,
    );
    this.name = 'TaskConflictException';
  }
}
