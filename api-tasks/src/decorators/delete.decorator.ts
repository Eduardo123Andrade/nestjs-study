import { applyDecorators, Delete, HttpCode } from '@nestjs/common';

export const DeleteDecorator = () => {
  return applyDecorators(Delete(':id'), HttpCode(204));
};
