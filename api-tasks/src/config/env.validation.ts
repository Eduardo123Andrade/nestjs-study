import { plainToInstance } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsString,
  IsUrl,
  Matches,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

enum Environment {
  Development = 'development',
  Production = 'production',
  Test = 'test',
}

class EnvironmentVariables {
  @IsEnum(Environment)
  NODE_ENV: Environment = Environment.Development;

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  @IsUrl({
    protocols: ['postgresql', 'postgres'],
    require_protocol: true,
    require_tld: false,
  })
  DATABASE_URL: string;

  @IsIn(['true', 'false'])
  LOG_QUERIES: 'true' | 'false' = 'false';

  @IsString()
  @MinLength(32)
  PEPPER_HASH: string;

  @IsInt()
  @Min(10)
  @Max(15)
  BCRYPT_COST: number = 12;

  @IsString()
  @MinLength(32)
  JWT_SECRET: string;

  @Matches(/^[1-9]\d*(s|m|h|d)$/, {
    message: 'JWT_EXPIRES_IN deve ser um número com unidade: 30s, 15m, 1h, 7d',
  })
  JWT_EXPIRES_IN: string;
}

export function validate(config: Record<string, unknown>) {
  const validateConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validateConfig, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    throw new Error(
      errors
        .map((e) => Object.values(e.constraints ?? {}).join(', '))
        .join('\n'),
    );
  }

  return validateConfig;
}
