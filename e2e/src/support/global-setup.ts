/* eslint-disable */
import axios from 'axios';
import { spawn } from 'child_process';
import path from 'path';

const rootDir = path.resolve(__dirname, '../../..');

module.exports = async function () {
  console.log('\nSetting up...\n');

  // Wait for the API server to be ready
  const host = process.env.HOST ?? 'localhost';
  const port = process.env.PORT ?? '3000';
  const baseUrl = `http://${host}:${port}`;

  console.log(`Waiting for API at ${baseUrl}/...`);
  let retries = 30;
  while (retries-- > 0) {
    try {
      const res = await axios.get(`${baseUrl}/`);
      if (res.status === 200) {
        console.log('API is ready');
        break;
      }
    } catch {
      // Server not ready yet
    }
    await new Promise((r) => setTimeout(r, 1000));
  }

  // Run prisma migrate deploy
  console.log('Running prisma migrate deploy...');
  await new Promise<void>((resolve, reject) => {
    const migrate = spawn('npx', ['prisma', 'migrate', 'deploy'], {
      cwd: rootDir,
      env: { ...process.env, DATABASE_URL: process.env.DATABASE_URL ?? 'postgresql://localhost:5432/realworld_test' },
      stdio: 'inherit',
    });
    migrate.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`Migration failed with code ${code}`))));
  });

  // Seed data using prisma client
  console.log('Seeding test data...');
  const { PrismaClient } = require(path.join(rootDir, 'node_modules/.prisma/client'));
  const prisma = new PrismaClient();

  // Create two readers
  const reader1 = await prisma.user.create({
    data: {
      email: 'reader1@test.com',
      username: 'reader1',
      password: 'secret123',
      demo: false,
    },
  });

  const reader2 = await prisma.user.create({
    data: {
      email: 'reader2@test.com',
      username: 'reader2',
      password: 'secret456',
      demo: false,
    },
  });

  // Create two demo articles (by reader1)
  const article1 = await prisma.article.create({
    data: {
      slug: 'test-article-one',
      title: 'Test Article One',
      description: 'First test article',
      body: 'Body of first test article',
      authorId: reader1.id,
    },
  });

  const article2 = await prisma.article.create({
    data: {
      slug: 'test-article-two',
      title: 'Test Article Two',
      description: 'Second test article',
      body: 'Body of second test article',
      authorId: reader1.id,
    },
  });

  // Store seed data for teardown
  globalThis.__SEED_DATA__ = {
    readers: [reader1, reader2],
    articles: [article1, article2],
  };

  globalThis.__TEARDOWN_MESSAGE__ = '\nTearing down...\n';

  console.log(`Seeded 2 readers: ${reader1.id}, ${reader2.id}`);
  console.log(`Seeded 2 articles: ${article1.slug}, ${article2.slug}`);

  await prisma.$disconnect();
};
