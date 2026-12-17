import { Reflector } from '@nestjs/core';

export const Public = Reflector.createDecorator<boolean>({
  transform(value = true) {
    return value;
  },
});
