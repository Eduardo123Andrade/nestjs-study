import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client.js';

const UserIdCollection = {
  USER1: '01a2b8e6-a00a-762f-bbeb-873fdfcc611b',
  USER2: '01a2b8e6-a00c-7723-8074-1f62d5dfd81b',
  USER3: '01a2b8e6-a00c-7723-8074-21bb02c9d540',
};

const adapter = new PrismaPg(process.env.DATABASE_URL!);
const prisma = new PrismaClient({ adapter });

async function seed() {
  await prisma.$connect();
  await prisma.user.createMany({
    skipDuplicates: true,
    data: [
      {
        id: UserIdCollection.USER1,
        name: 'User 1',
      },
      {
        id: UserIdCollection.USER2,
        name: 'User 2',
      },
      {
        id: UserIdCollection.USER3,
        name: 'User 3',
      },
    ],
  });
}

await seed().finally(async () => {
  await prisma.$disconnect();
});
