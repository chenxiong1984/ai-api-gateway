import 'dotenv/config';
import { PrismaClient, UserRole } from '@prisma/client';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();

function required(name: 'ADMIN_EMAIL' | 'ADMIN_PASSWORD') {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required.`);
  return value;
}

async function main() {
  const email = required('ADMIN_EMAIL').toLowerCase();
  const password = required('ADMIN_PASSWORD');
  const name = process.env.ADMIN_NAME?.trim() || 'Administrator';
  if (password.length < 12) throw new Error('ADMIN_PASSWORD must contain at least 12 characters.');

  const existing = await prisma.user.findUnique({ where: { email } });
  const role = existing?.role === UserRole.SUPER_ADMIN ? UserRole.SUPER_ADMIN : UserRole.ADMIN;
  await prisma.user.upsert({
    where: { email },
    update: { name, passwordHash: await hash(password, 12), role, status: 'ACTIVE' },
    create: { email, name, passwordHash: await hash(password, 12), role, status: 'ACTIVE' }
  });
  console.log(`Administrator ${email} is ready with role ${role}.`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error instanceof Error ? error.message : 'Failed to create administrator.');
    await prisma.$disconnect();
    process.exit(1);
  });
