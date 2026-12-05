import axios from 'axios';
import * as jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'superSecret';

describe('Reading List E2E Journey', () => {
  const host = process.env.HOST ?? 'localhost';
  const port = process.env.PORT ?? '3000';
  const baseUrl = `http://${host}:${port}`;

  let readerToken: string;

  beforeAll(async () => {
    // Wait for seed data to be available
    // Create JWT for reader1 (id from seeded data)
    // We need to find reader1's id from the database
    const rootDir = require('path').resolve(__dirname, '../..');
    const { PrismaClient } = require(rootDir + '/node_modules/.prisma/client');
    const prisma = new PrismaClient();

    const reader = await prisma.user.findFirst({ where: { username: 'reader1' } });
    await prisma.$disconnect();

    if (!reader) {
      throw new Error('reader1 not found - seed data not available');
    }

    readerToken = jwt.sign({ user: { id: reader.id } }, JWT_SECRET, {
      expiresIn: '60d',
    });
  });

  describe('Reader saves and removes articles', () => {
    const headers = {
      Authorization: `Token ${readerToken}`,
    };

    it('saves article one to reading list', async () => {
      const res = await axios.post(`${baseUrl}/api/articles/test-article-one/reading-list`, null, { headers });
      expect(res.status).toBe(200);
      expect(res.data.article.slug).toBe('test-article-one');
    });

    it('saves article two to reading list', async () => {
      const res = await axios.post(`${baseUrl}/api/articles/test-article-two/reading-list`, null, { headers });
      expect(res.status).toBe(200);
      expect(res.data.article.slug).toBe('test-article-two');
    });

    it('lists reading list with articles ordered newest-first', async () => {
      const res = await axios.get(`${baseUrl}/api/articles/reading-list?limit=10&offset=0`, { headers });
      expect(res.status).toBe(200);
      expect(res.data.articlesCount).toBe(2);
      expect(res.data.articles.length).toBe(2);
      // article two was saved after article one, so it should appear first
      expect(res.data.articles[0].slug).toBe('test-article-two');
      expect(res.data.articles[1].slug).toBe('test-article-one');
    });

    it('removes article two from reading list', async () => {
      const res = await axios.delete(`${baseUrl}/api/articles/test-article-two/reading-list`, { headers });
      expect(res.status).toBe(200);
    });

    it('list shows only article one after removal', async () => {
      const res = await axios.get(`${baseUrl}/api/articles/reading-list?limit=10&offset=0`, { headers });
      expect(res.status).toBe(200);
      expect(res.data.articlesCount).toBe(1);
      expect(res.data.articles.length).toBe(1);
      expect(res.data.articles[0].slug).toBe('test-article-one');
    });

    it('removes article one from reading list', async () => {
      const res = await axios.delete(`${baseUrl}/api/articles/test-article-one/reading-list`, { headers });
      expect(res.status).toBe(200);
    });

    it('list is empty after removing all articles', async () => {
      const res = await axios.get(`${baseUrl}/api/articles/reading-list?limit=10&offset=0`, { headers });
      expect(res.status).toBe(200);
      expect(res.data.articlesCount).toBe(0);
      expect(res.data.articles.length).toBe(0);
    });
  });
});
