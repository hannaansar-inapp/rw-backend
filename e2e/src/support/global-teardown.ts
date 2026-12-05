/* eslint-disable */
import path from 'path';

const rootDir = path.resolve(__dirname, '../../..');

module.exports = async function () {
  console.log(globalThis.__TEARDOWN_MESSAGE__);

  // Clean up seeded data if it exists
  if (globalThis.__SEED_DATA__) {
    console.log('Cleaning up seeded data...');
    const { PrismaClient } = require(path.join(rootDir, 'node_modules/.prisma/client'));
    const prisma = new PrismaClient();

    const { readers, articles } = globalThis.__SEED_DATA__;

    // Delete articles first (cascade will handle reading list entries)
    for (const article of articles) {
      await prisma.article.delete({ where: { slug: article.slug } });
    }

    // Delete readers
    for (const reader of readers) {
      await prisma.user.delete({ where: { id: reader.id } });
    }

    await prisma.$disconnect();
    console.log('Cleanup complete');
  }
};
