import { buildApp } from './app';
import { env, isProduction } from './config/env';
import { prisma } from './database/prisma';
import { llm } from './modules/ai/llm.client';

async function main() {
  const app = await buildApp();
  if (llm) app.log.info({ model: llm.model }, 'Provedor de IA configurado');
  else if (isProduction) app.log.error('Provedor de IA não configurado (AI_BASE_URL e AI_MODEL). O feedback usará o avaliador local simplificado.');
  else app.log.warn('Provedor de IA não configurado. O feedback usará o avaliador local simplificado.');

  await app.listen({ port: env.PORT, host: env.HOST });

  const shutdown = async (signal: string) => {
    app.log.info(`Recebido ${signal}, encerrando...`);
    await app.close();
    await prisma.$disconnect();
    process.exit(0);
  };
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
