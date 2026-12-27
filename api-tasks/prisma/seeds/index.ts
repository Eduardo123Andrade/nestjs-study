import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client.js';
import { UserIdCollection } from '../../src/utils/functions/get-user-by-api-key.js';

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
