import { PrismaClient } from '@prisma/client';
import { execSync } from 'node:child_process';

/**
 * Prepara o banco de TESTES: aplica as migrações e limpa os dados.
 * Proteção: recusa-se a rodar se o nome do banco não terminar em "_test".
 */
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL ?? 'postgresql://impulso:impulso@localhost:5432/impulso_test';
  const dbName = new URL(url).pathname.replace('/', '');
  if (!dbName.endsWith('_test')) throw new Error(`Banco de testes inválido ("${dbName}"): o nome precisa terminar em "_test".`);
  // Recria o schema para aplicar as migrações do zero (o banco de testes é descartável).
  const prisma = new PrismaClient({ datasources: { db: { url } } });
  await prisma.$executeRawUnsafe('DROP SCHEMA IF EXISTS public CASCADE');
  await prisma.$executeRawUnsafe('CREATE SCHEMA public');
  await prisma.$disconnect();
  execSync('npx prisma migrate deploy', { stdio: 'pipe', env: { ...process.env, DATABASE_URL: url } });
}
