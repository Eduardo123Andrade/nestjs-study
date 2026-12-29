import { generateUuid } from '../../utils/functions/generate-uuid.js';

interface UserData {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}

type CreateUser = Pick<UserData, 'name' | 'email' | 'passwordHash'>;

// Usuário com login. No banco fica em duas tabelas (users + credentials);
// quem faz essa divisão é o repositório.
export class User {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  private constructor(data: UserData) {
    this.id = data.id;
    this.name = data.name;
    this.email = data.email;
    this.passwordHash = data.passwordHash;
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
  }

  // Recebe o hash pronto: a senha pura nunca chega na entidade.
  public static create(data: CreateUser) {
    const now = new Date();

    return new User({
      id: generateUuid(),
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash,
      createdAt: now,
      updatedAt: now,
    });
  }

  public static createFromDatabase(data: UserData) {
    return new User(data);
  }
}
