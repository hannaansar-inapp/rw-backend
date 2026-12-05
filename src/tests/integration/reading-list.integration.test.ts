import { PrismaClient } from '@prisma/client';
import { spawn } from 'child_process';
import path from 'path';

// Skip this test suite when DATABASE_URL is not set
const hasDatabaseUrl = !!process.env.DATABASE_URL;
describe('Reading List Integration Tests (DB-backed)', () => {
  const test = hasDatabaseUrl ? it : it.skip;
  const rootDir = path.resolve(__dirname, '../../..');
  const schemaName = 'test_reading_list';
  let testPrisma: PrismaClient;

  beforeAll(async () => {
    // Create a clean test schema and a dedicated Prisma client for it
    const basePrisma = new PrismaClient();
    console.log('Creating test schema...');
    await basePrisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS ${schemaName} CASCADE`);
    await basePrisma.$executeRawUnsafe(`CREATE SCHEMA ${schemaName}`);
    await basePrisma.$disconnect();

    // Run migrations in the test schema
    console.log('Running migrations...');
    const testDatabaseUrl = `${process.env.DATABASE_URL}/?schema=${schemaName}`;
    await new Promise<void>((resolve, reject) => {
      const migrate = spawn('npx', ['prisma', 'migrate', 'deploy'], {
        cwd: rootDir,
        env: { ...process.env, DATABASE_URL: testDatabaseUrl },
        stdio: 'inherit',
      });
      migrate.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`Migration failed with code ${code}`))));
    });

    // Create a dedicated Prisma client for the test schema
    testPrisma = new PrismaClient({ datasources: { db: { url: testDatabaseUrl } } });

    // Seed base test data (users and articles — tests create their own reading list entries)
    console.log('Seeding test data...');
    await testPrisma.user.create({
      data: { email: 'reader1@test.com', username: 'reader1', password: 'secret123', demo: false },
    });
    await testPrisma.user.create({
      data: { email: 'reader2@test.com', username: 'reader2', password: 'secret456', demo: false },
    });
    await testPrisma.article.create({
      data: { slug: 'test-article-1', title: 'Test Article 1', description: 'First', body: 'Body 1', authorId: 1 },
    });
    await testPrisma.article.create({
      data: { slug: 'test-article-2', title: 'Test Article 2', description: 'Second', body: 'Body 2', authorId: 1 },
    });
    await testPrisma.article.create({
      data: { slug: 'test-article-3', title: 'Test Article 3', description: 'Third', body: 'Body 3', authorId: 2 },
    });
  });

  afterEach(async () => {
    // Clean up any reading list entries left by tests so subsequent tests start fresh
    await testPrisma.readingListEntry.deleteMany({});
  });

  afterAll(async () => {
    // Clean up test schema
    console.log('Cleaning up test schema...');
    await testPrisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS ${schemaName} CASCADE`);
    await testPrisma.$disconnect();
  });

  describe('Duplicate save constraint', () => {
    test('fails on second insert for same user and article', async () => {
      // First insert should succeed
      await testPrisma.readingListEntry.create({
        data: { userId: 1, articleId: 1 },
      });

      // Second insert for same (userId, articleId) should fail
      await expect(
        testPrisma.readingListEntry.create({
          data: { userId: 1, articleId: 1 },
        }),
      ).rejects.toThrow();
    });
  });

  describe('Concurrent adds', () => {
    test('handles concurrent creates for different articles', async () => {
      const results = await Promise.allSettled([
        testPrisma.readingListEntry.create({
          data: { userId: 2, articleId: 2 },
        }),
        testPrisma.readingListEntry.create({
          data: { userId: 2, articleId: 3 },
        }),
      ]);

      // Both should succeed
      expect(results.every((r) => r.status === 'fulfilled')).toBe(true);

      // Verify both entries exist
      const entries = await testPrisma.readingListEntry.findMany({ where: { userId: 2 } });
      expect(entries.length).toBe(2);
    });
  });

  describe('Article delete cascade', () => {
    test('removes reading list entries when article is deleted', async () => {
      // Create a reading list entry for article 3
      await testPrisma.readingListEntry.create({
        data: { userId: 1, articleId: 3 },
      });

      // Verify it exists
      const beforeDelete = await testPrisma.readingListEntry.count({
        where: { articleId: 3 },
      });
      expect(beforeDelete).toBeGreaterThan(0);

      // Delete the article
      await testPrisma.article.delete({ where: { slug: 'test-article-3' } });

      // Verify reading list entries are gone (cascade)
      const afterDelete = await testPrisma.readingListEntry.count({
        where: { articleId: 3 },
      });
      expect(afterDelete).toBe(0);

      // Restore article 3 so subsequent tests can use it
      await testPrisma.article.create({
        data: { slug: 'test-article-3', title: 'Test Article 3', description: 'Third', body: 'Body 3', authorId: 2 },
      });
    });
  });

  describe('User delete cascade', () => {
    test('removes reading list entries when user is deleted', async () => {
      // Create a reading list entry for user 2, article 1
      await testPrisma.readingListEntry.create({
        data: { userId: 2, articleId: 1 },
      });

      // Verify it exists
      const beforeDelete = await testPrisma.readingListEntry.count({
        where: { userId: 2 },
      });
      expect(beforeDelete).toBeGreaterThan(0);

      // Delete the user directly
      await testPrisma.user.delete({ where: { id: 2 } });

      // Verify reading list entries are gone (cascade)
      const afterDelete = await testPrisma.readingListEntry.count({
        where: { userId: 2 },
      });
      expect(afterDelete).toBe(0);

      // Restore user 2 so subsequent tests can use it
      await testPrisma.user.create({
        data: { email: 'reader2@test.com', username: 'reader2', password: 'secret456', demo: false },
      });
    });
  });
});
