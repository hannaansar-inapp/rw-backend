import { PrismaClient } from '@prisma/client';
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';

// Skip this test suite when DATABASE_URL is not set
const hasDatabaseUrl = !!process.env.DATABASE_URL;
describe('Migration Drill', () => {
  const test = hasDatabaseUrl ? it : it.skip;
  const rootDir = path.resolve(__dirname, '../../..');
  const migrationDir = path.join(rootDir, 'src/prisma/migrations');
  const schemaName = 'test_migration_drill';
  let testPrisma: PrismaClient;

  beforeAll(async () => {
    // Create a clean test schema
    const basePrisma = new PrismaClient();
    console.log('Creating test schema for migration drill...');
    await basePrisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS ${schemaName} CASCADE`);
    await basePrisma.$executeRawUnsafe(`CREATE SCHEMA ${schemaName}`);
    await basePrisma.$disconnect();

    // Run migrations via deploy (creates all tables including ReadingListEntry)
    const testDatabaseUrl = `${process.env.DATABASE_URL}/?schema=${schemaName}`;
    console.log('Running migrations...');
    await new Promise<void>((resolve, reject) => {
      const migrate = spawn('npx', ['prisma', 'migrate', 'deploy'], {
        cwd: rootDir,
        env: { ...process.env, DATABASE_URL: testDatabaseUrl },
        stdio: 'inherit',
      });
      migrate.on('close', (code) =>
        code === 0 ? resolve() : reject(new Error(`Migration deploy failed with code ${code}`)),
      );
    });

    // Create a dedicated Prisma client for the test schema
    testPrisma = new PrismaClient({ datasources: { db: { url: testDatabaseUrl } } });

    // Seed our own pre-existing data
    console.log('Seeding pre-existing tables...');
    const user1 = await testPrisma.user.create({
      data: { email: 'drill@test.com', username: 'drilluser', password: 'password123' },
    });
    const article1 = await testPrisma.article.create({
      data: { slug: 'drill-article', title: 'Drill', description: 'Desc', body: 'Body', authorId: user1.id },
    });
    try {
      await testPrisma.tag.create({ data: { name: 'drill-tag' } });
    } catch {
      // May already exist from seed script
    }
    await testPrisma.comment.create({
      data: { body: 'Drill comment', articleId: article1.id, authorId: user1.id },
    });
  });

  afterAll(async () => {
    // Clean up test schema
    console.log('Cleaning up test schema...');
    await testPrisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS ${schemaName} CASCADE`);
    await testPrisma.$disconnect();
  });

  test('verifies forward/down/forward cycle preserves pre-existing tables', async () => {
    // Record initial row counts (before the down/forward cycle)
    const initialUsers = await testPrisma.user.count();
    const initialArticles = await testPrisma.article.count();
    const initialTags = await testPrisma.tag.count();
    const initialComments = await testPrisma.comment.count();

    console.log('Initial row counts:', {
      users: initialUsers,
      articles: initialArticles,
      tags: initialTags,
      comments: initialComments,
    });

    // Step 1: Execute down.sql directly (drops ReadingListEntry)
    console.log('Running down.sql...');
    const downSqlPath = path.join(migrationDir, '20261203095337_reading_list_entry/down.sql');
    const downSql = fs.readFileSync(downSqlPath, 'utf8');
    await testPrisma.$executeRawUnsafe(downSql);

    // Verify the table is gone
    const readingListExists = await testPrisma.$queryRaw`
      SELECT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'test_migration_drill' AND table_name = 'ReadingListEntry'
      )
    `;
    expect((readingListExists as any)[0].exists).toBe(false);

    // Step 2: Execute forward migration SQL directly (recreates ReadingListEntry)
    // PostgreSQL doesn't allow multiple statements in one prepared statement, so split by ';'
    console.log('Re-applying forward migration SQL...');
    const forwardSqlPath = path.join(migrationDir, '20261203095337_reading_list_entry/migration.sql');
    const forwardSql = fs.readFileSync(forwardSqlPath, 'utf8');
    for (const stmt of forwardSql.split(';').filter((s) => s.trim().length > 0)) {
      await testPrisma.$executeRawUnsafe(stmt.trim());
    }

    // Verify the table is back
    const readingListExistsAfter = await testPrisma.$queryRaw`
      SELECT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'test_migration_drill' AND table_name = 'ReadingListEntry'
      )
    `;
    expect((readingListExistsAfter as any)[0].exists).toBe(true);

    // Step 3: Verify row counts are unchanged
    const finalUsers = await testPrisma.user.count();
    const finalArticles = await testPrisma.article.count();
    const finalTags = await testPrisma.tag.count();
    const finalComments = await testPrisma.comment.count();

    console.log('Final row counts:', {
      users: finalUsers,
      articles: finalArticles,
      tags: finalTags,
      comments: finalComments,
    });

    expect(finalUsers).toBe(initialUsers);
    expect(finalArticles).toBe(initialArticles);
    expect(finalTags).toBe(initialTags);
    expect(finalComments).toBe(initialComments);
  }, 60000);
});
