import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

// Helper function to check whether password is already encrypted or not
function isBcryptHash(str: string): boolean {
  if (!str) return false;

  // bcrypt hashes start with $2a$, $2b$, $2x$, or $2y$ and are 60 chars long
  const bcryptRegex = /^\$2[abxy]\$[0-9]{2}\$[A-Za-z0-9./]{53}$/;
  return bcryptRegex.test(str);
}

async function main() {
  console.log('Checking for unencrypted passwords...');
  const allUsers = await prisma.users.findMany();
  let updatedCount = 0;

  for (const user of allUsers) {
    if (user.password && !isBcryptHash(user.password)) {
      console.log(`Encrypting password for user: ${user.email}`);
      const hashedUserPassword = await bcrypt.hash(user.password, 10);

      await prisma.users.update({
        where: { user_id: user.user_id },
        data: { password: hashedUserPassword },
      });

      updatedCount++;
    }
  }

  console.log(
    `Finished! Successfully encrypted passwords for ${updatedCount} users.`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
