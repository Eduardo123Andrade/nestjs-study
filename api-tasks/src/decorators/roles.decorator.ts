import { Reflector } from '@nestjs/core';
import { UserRole } from '../auth/entity/user.entity.js';

export const Roles = Reflector.createDecorator<UserRole[]>();
