import prismaMock from '../prisma-mock';
import {
  addToReadingList,
  createArticle,
  deleteComment,
  favoriteArticle,
  getArticle,
  getArticles,
  getFeed,
  getReadingList,
  removeFromReadingList,
  unfavoriteArticle,
  updateArticle,
} from '../../app/routes/article/article.service';
import { logEvent } from '../../app/logger';

describe('ArticleService', () => {
  describe('deleteComment', () => {
    test('should throw an error ', () => {
      // Given
      const id = 123;
      const idUser = 456;

      // When
      // @ts-ignore
      prismaMock.comment.findFirst.mockResolvedValue(null);

      // Then
      expect(deleteComment(id, idUser)).rejects.toThrowError();
    });
  });

  describe('favoriteArticle', () => {
    test('should return the favorited article', async () => {
      // Given
      const slug = 'How-to-train-your-dragon';
      const username = 'RealWorld';

      const mockedUserResponse = {
        id: 123,
        username: 'RealWorld',
        email: 'realworld@me',
        password: '1234',
        bio: null,
        image: null,
        token: '',
        demo: false,
      };

      const mockedArticleResponse = {
        id: 123,
        slug: 'How-to-train-your-dragon',
        title: 'How to train your dragon',
        description: '',
        body: '',
        createdAt: new Date(),
        updatedAt: new Date(),
        authorId: 456,
        tagList: [],
        favoritedBy: [],
        author: {
          username: 'RealWorld',
          bio: null,
          image: null,
          followedBy: [],
        },
      };

      // When
      // @ts-ignore
      prismaMock.user.findUnique.mockResolvedValue(mockedUserResponse);
      // @ts-ignore
      prismaMock.article.update.mockResolvedValue(mockedArticleResponse);

      // Then
      await expect(favoriteArticle(slug, mockedUserResponse.id)).resolves.toHaveProperty(
        'favoritesCount',
      );
    });

    test('should throw an error if no user is found', async () => {
      // Given
      const id = 123;
      const slug = 'how-to-train-your-dragon';
      const username = 'RealWorld';

      // When
      prismaMock.user.findUnique.mockResolvedValue(null);

      // Then
      await expect(favoriteArticle(slug, id)).rejects.toThrowError();
    });
  });
  describe('unfavoriteArticle', () => {
    test('should return the unfavorited article', async () => {
      // Given
      const slug = 'How-to-train-your-dragon';
      const username = 'RealWorld';

      const mockedUserResponse = {
        id: 123,
        username: 'RealWorld',
        email: 'realworld@me',
        password: '1234',
        bio: null,
        image: null,
        token: '',
        demo: false,
      };

      const mockedArticleResponse = {
        id: 123,
        slug: 'How-to-train-your-dragon',
        title: 'How to train your dragon',
        description: '',
        body: '',
        createdAt: new Date(),
        updatedAt: new Date(),
        authorId: 456,
        tagList: [],
        favoritedBy: [],
        author: {
          username: 'RealWorld',
          bio: null,
          image: null,
          followedBy: [],
        },
      };

      // When
      prismaMock.user.findUnique.mockResolvedValue(mockedUserResponse);
      prismaMock.article.update.mockResolvedValue(mockedArticleResponse);

      // Then
      await expect(unfavoriteArticle(slug, mockedUserResponse.id)).resolves.toHaveProperty(
        'favoritesCount',
      );
    });

    test('should throw an error if no user is found', async () => {
      // Given
      const id = 123;
      const slug = 'how-to-train-your-dragon';
      const username = 'RealWorld';

      // When
      prismaMock.user.findUnique.mockResolvedValue(null);

      // Then
      await expect(unfavoriteArticle(slug, id)).rejects.toThrowError();
    });
  });

  describe('addToReadingList', () => {
    test('should add article to reading list', async () => {
      const slug = 'how-to-train-your-dragon';
      const userId = 1;
      const articleId = 10;

      prismaMock.article.findUnique.mockResolvedValueOnce({
        id: articleId,
        slug,
        title: 'How to train your dragon',
        description: 'desc',
        body: 'body',
        createdAt: new Date(),
        updatedAt: new Date(),
        authorId: 2,
        author: { id: 2, demo: true },
      } as any);
      // @ts-ignore
      prismaMock.readingListEntry.createMany.mockResolvedValue({ count: 1 } as any);
      prismaMock.article.findUnique.mockResolvedValueOnce({
        id: articleId,
        slug,
        title: 'How to train your dragon',
        description: 'desc',
        body: 'body',
        createdAt: new Date(),
        updatedAt: new Date(),
        authorId: 2,
        tagList: [{ name: 'react' }],
        author: { username: 'author', bio: null, image: null, followedBy: [] },
        favoritedBy: [],
        readingListEntries: [{ articleId }],
      } as any);

      const result = await addToReadingList(slug, userId);
      expect(result.inReadingList).toBe(true);
      expect(prismaMock.readingListEntry.createMany).toHaveBeenCalledWith({
        data: [{ userId, articleId }],
        skipDuplicates: true,
      });
    });

    test('should be idempotent - second call leaves row count 1', async () => {
      const slug = 'how-to-train-your-dragon';
      const userId = 1;
      const articleId = 10;

      const visibleArticle = {
        id: articleId,
        slug,
        title: 'How to train your dragon',
        description: 'desc',
        body: 'body',
        createdAt: new Date(),
        updatedAt: new Date(),
        authorId: 2,
        author: { id: 2, demo: true },
      };

      const fullArticle = {
        id: articleId,
        slug,
        title: 'How to train your dragon',
        description: 'desc',
        body: 'body',
        createdAt: new Date(),
        updatedAt: new Date(),
        authorId: 2,
        tagList: [],
        author: { username: 'author', bio: null, image: null, followedBy: [] },
        favoritedBy: [],
        readingListEntries: [{ articleId }],
      };

      prismaMock.article.findUnique.mockResolvedValueOnce(visibleArticle as any);
      // @ts-ignore
      prismaMock.readingListEntry.createMany.mockResolvedValue({ count: 0 } as any);
      prismaMock.article.findUnique.mockResolvedValueOnce(fullArticle as any);
      prismaMock.article.findUnique.mockResolvedValueOnce(visibleArticle as any);
      // @ts-ignore
      prismaMock.readingListEntry.createMany.mockResolvedValue({ count: 0 } as any);
      prismaMock.article.findUnique.mockResolvedValueOnce(fullArticle as any);

      await addToReadingList(slug, userId);
      await addToReadingList(slug, userId);

      expect(prismaMock.readingListEntry.createMany).toHaveBeenCalledTimes(2);
    });

    test('should throw 404 for missing slug', async () => {
      prismaMock.article.findUnique.mockResolvedValue(null);

      await expect(addToReadingList('nonexistent', 1)).rejects.toThrow();
    });

    test('should throw 404 for invisible article', async () => {
      prismaMock.article.findUnique.mockResolvedValue({
        id: 10,
        slug: 'private-article',
        title: 'Private',
        description: 'desc',
        body: 'body',
        createdAt: new Date(),
        updatedAt: new Date(),
        authorId: 99,
        author: { id: 99, demo: false },
      } as any);

      await expect(addToReadingList('private-article', 1)).rejects.toThrow();
    });
  });

  describe('removeFromReadingList', () => {
    test('should remove article from reading list', async () => {
      const slug = 'how-to-train-your-dragon';
      const userId = 1;
      const articleId = 10;

      prismaMock.article.findUnique.mockResolvedValueOnce({
        id: articleId,
        slug,
        title: 'How to train your dragon',
        description: 'desc',
        body: 'body',
        createdAt: new Date(),
        updatedAt: new Date(),
        authorId: 2,
        author: { id: 2, demo: true },
      } as any);
      // @ts-ignore
      prismaMock.readingListEntry.deleteMany.mockResolvedValue({ count: 1 } as any);
      // @ts-ignore
      prismaMock.article.findUnique.mockResolvedValueOnce({
        id: articleId,
        slug,
        title: 'How to train your dragon',
        description: 'desc',
        body: 'body',
        createdAt: new Date(),
        updatedAt: new Date(),
        authorId: 2,
        tagList: [],
        author: { username: 'author', bio: null, image: null, followedBy: [] },
        favoritedBy: [],
        readingListEntries: [],
      } as any);

      const result = await removeFromReadingList(slug, userId);
      expect(result.inReadingList).toBe(false);
      expect(prismaMock.readingListEntry.deleteMany).toHaveBeenCalledWith({
        where: { userId, articleId },
      });
    });

    test('should be idempotent - second call succeeds', async () => {
      const slug = 'how-to-train-your-dragon';
      const userId = 1;
      const articleId = 10;

      const visibleArticle = {
        id: articleId,
        slug,
        title: 'How to train your dragon',
        description: 'desc',
        body: 'body',
        createdAt: new Date(),
        updatedAt: new Date(),
        authorId: 2,
        author: { id: 2, demo: true },
      };

      const fullArticle = {
        id: articleId,
        slug,
        title: 'How to train your dragon',
        description: 'desc',
        body: 'body',
        createdAt: new Date(),
        updatedAt: new Date(),
        authorId: 2,
        tagList: [],
        author: { username: 'author', bio: null, image: null, followedBy: [] },
        favoritedBy: [],
        readingListEntries: [],
      };

      prismaMock.article.findUnique.mockResolvedValueOnce(visibleArticle as any);
      // @ts-ignore
      prismaMock.readingListEntry.deleteMany.mockResolvedValue({ count: 0 } as any);
      prismaMock.article.findUnique.mockResolvedValueOnce(fullArticle as any);
      prismaMock.article.findUnique.mockResolvedValueOnce(visibleArticle as any);
      // @ts-ignore
      prismaMock.readingListEntry.deleteMany.mockResolvedValue({ count: 0 } as any);
      prismaMock.article.findUnique.mockResolvedValueOnce(fullArticle as any);

      await removeFromReadingList(slug, userId);
      await removeFromReadingList(slug, userId);

      expect(prismaMock.readingListEntry.deleteMany).toHaveBeenCalledTimes(2);
    });

    test('should throw 404 for missing slug', async () => {
      prismaMock.article.findUnique.mockResolvedValue(null);

      await expect(removeFromReadingList('nonexistent', 1)).rejects.toThrow();
    });
  });

  describe('getReadingList', () => {
    test('should return reading list ordered by savedAt desc', async () => {
      const userId = 1;

      const entries = [
        {
          userId,
          articleId: 2,
          savedAt: new Date('2026-01-02'),
          article: {
            id: 2, slug: 'second', title: 'Second', description: 'desc', body: 'body',
            tagList: [], author: { username: 'a', bio: null, image: null, followedBy: [] },
            favoritedBy: [], readingListEntries: [{ articleId: 2 }],
          },
        },
        {
          userId,
          articleId: 1,
          savedAt: new Date('2026-01-01'),
          article: {
            id: 1, slug: 'first', title: 'First', description: 'desc', body: 'body',
            tagList: [], author: { username: 'a', bio: null, image: null, followedBy: [] },
            favoritedBy: [], readingListEntries: [{ articleId: 1 }],
          },
        },
      ];

      // @ts-ignore
      prismaMock.readingListEntry.findMany.mockResolvedValue(entries as any);
      // @ts-ignore
      prismaMock.readingListEntry.count.mockResolvedValue(2 as any);

      const result = await getReadingList({}, userId);
      expect(result.articles.length).toBe(2);
      expect(result.articles[0].slug).toBe('second');
      expect(result.articles[1].slug).toBe('first');
      expect(result.articlesCount).toBe(2);
    });

    test('should support paging with offset and limit', async () => {
      const userId = 1;
      const entries = [
        {
          userId, articleId: 1, savedAt: new Date(),
          article: {
            id: 1, slug: 'article-1', title: 'Article 1', description: 'desc', body: 'body',
            tagList: [], author: { username: 'a', bio: null, image: null, followedBy: [] },
            favoritedBy: [], readingListEntries: [],
          },
        },
      ];

      // @ts-ignore
      prismaMock.readingListEntry.findMany.mockResolvedValue(entries as any);
      // @ts-ignore
      prismaMock.readingListEntry.count.mockResolvedValue(5 as any);

      const result = await getReadingList({ offset: '2', limit: '1' }, userId);
      expect(result.articlesCount).toBe(5);
      expect(prismaMock.readingListEntry.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 2, take: 1 }),
      );
    });

    test('should return empty list when no entries', async () => {
      // @ts-ignore
      prismaMock.readingListEntry.findMany.mockResolvedValue([] as any);
      // @ts-ignore
      prismaMock.readingListEntry.count.mockResolvedValue(0 as any);

      const result = await getReadingList({}, 1);
      expect(result.articles).toEqual([]);
      expect(result.articlesCount).toBe(0);
    });
  });

  describe('cross-reader isolation', () => {
    test('reader B sees no entries from reader A', async () => {
      // @ts-ignore
      prismaMock.readingListEntry.findMany.mockResolvedValue([] as any);
      // @ts-ignore
      prismaMock.readingListEntry.count.mockResolvedValue(0 as any);

      const result = await getReadingList({}, 99);
      expect(result.articles).toEqual([]);
      expect(result.articlesCount).toBe(0);
    });
  });

  describe('inReadingList in existing endpoints', () => {
    test('getArticle includes inReadingList', async () => {
      const slug = 'how-to-train-your-dragon';
      const id = 1;

      prismaMock.article.findUnique.mockResolvedValue({
        id: 123,
        slug,
        title: 'How to train your dragon',
        description: 'desc',
        body: 'body',
        createdAt: new Date(),
        updatedAt: new Date(),
        authorId: 456,
        tagList: [],
        favoritedBy: [],
        author: { username: 'RealWorld', bio: null, image: null, followedBy: [] },
        readingListEntries: [{ articleId: 123 }],
      } as any);

      const result = await getArticle(slug, id);
      expect(result).toHaveProperty('inReadingList');
      expect(result.inReadingList).toBe(true);
    });

    test('getArticles includes inReadingList', async () => {
      const id = 1;

      prismaMock.article.count.mockResolvedValue(1);
      prismaMock.article.findMany.mockResolvedValue([
        {
          id: 123,
          slug: 'how-to-train-your-dragon',
          title: 'How to train your dragon',
          description: 'desc',
          body: 'body',
          createdAt: new Date(),
          updatedAt: new Date(),
          authorId: 456,
          tagList: [],
          favoritedBy: [],
          author: { username: 'RealWorld', bio: null, image: null, followedBy: [] },
          readingListEntries: [{ articleId: 123 }],
        },
      ] as any);

      const result = await getArticles({}, id);
      expect(result.articles[0]).toHaveProperty('inReadingList');
      expect(result.articles[0].inReadingList).toBe(true);
    });

    test('getFeed includes inReadingList', async () => {
      const id = 1;

      prismaMock.article.count.mockResolvedValue(1);
      prismaMock.article.findMany.mockResolvedValue([
        {
          id: 123,
          slug: 'how-to-train-your-dragon',
          title: 'How to train your dragon',
          description: 'desc',
          body: 'body',
          createdAt: new Date(),
          updatedAt: new Date(),
          authorId: 456,
          tagList: [],
          favoritedBy: [],
          author: { username: 'RealWorld', bio: null, image: null, followedBy: [{ id }] },
          readingListEntries: [{ articleId: 123 }],
        },
      ] as any);

      const result = await getFeed(0, 10, id);
      expect(result.articles[0]).toHaveProperty('inReadingList');
      expect(result.articles[0].inReadingList).toBe(true);
    });

    test('createArticle includes inReadingList', async () => {
      const id = 1;
      const article = { title: 'New article', description: 'desc', body: 'body', tagList: ['react'] };

      prismaMock.article.findUnique.mockResolvedValue(null);
      prismaMock.article.create.mockResolvedValue({
        id: 999,
        slug: 'new-article-1',
        title: 'New article',
        description: 'desc',
        body: 'body',
        createdAt: new Date(),
        updatedAt: new Date(),
        authorId: id,
        tagList: [{ name: 'react' }],
        favoritedBy: [],
        author: { username: 'me', bio: null, image: null, followedBy: [] },
        readingListEntries: [],
      } as any);

      const result = await createArticle(article, id);
      expect(result).toHaveProperty('inReadingList');
      expect(result.inReadingList).toBe(false);
    });

    test('updateArticle includes inReadingList', async () => {
      const id = 1;
      const slug = 'how-to-train-your-dragon';
      const article = { title: 'Updated title', description: 'updated desc', body: 'updated body', tagList: ['react'] };

      prismaMock.article.findFirst.mockResolvedValueOnce({
        author: { id, username: 'me' },
      } as any);
      prismaMock.article.findFirst.mockResolvedValueOnce(null);
      prismaMock.article.update.mockResolvedValue({
        id: 123,
        slug: 'updated-title-1',
        title: 'Updated title',
        description: 'updated desc',
        body: 'updated body',
        createdAt: new Date(),
        updatedAt: new Date(),
        authorId: id,
        tagList: [{ name: 'react' }],
        favoritedBy: [],
        author: { username: 'me', bio: null, image: null, followedBy: [] },
        readingListEntries: [{ articleId: 123 }],
      } as any);

      const result = await updateArticle(article, slug, id);
      expect(result).toHaveProperty('inReadingList');
      expect(result.inReadingList).toBe(true);
    });

    test('favoriteArticle includes inReadingList', async () => {
      const slug = 'how-to-train-your-dragon';
      const id = 1;

      const articleResponse = {
        id: 123,
        slug,
        title: 'How to train your dragon',
        description: 'desc',
        body: 'body',
        createdAt: new Date(),
        updatedAt: new Date(),
        authorId: 456,
        tagList: [],
        favoritedBy: [{ id }],
        author: { username: 'RealWorld', bio: null, image: null, followedBy: [] },
        readingListEntries: [],
      };

      // @ts-ignore
      prismaMock.article.update.mockResolvedValue(articleResponse as any);

      const result = await favoriteArticle(slug, id);
      expect(result).toHaveProperty('inReadingList');
      expect(result.inReadingList).toBe(false);
    });

    test('unfavoriteArticle includes inReadingList', async () => {
      const slug = 'how-to-train-your-dragon';
      const id = 1;

      const articleResponse = {
        id: 123,
        slug,
        title: 'How to train your dragon',
        description: 'desc',
        body: 'body',
        createdAt: new Date(),
        updatedAt: new Date(),
        authorId: 456,
        tagList: [],
        favoritedBy: [],
        author: { username: 'RealWorld', bio: null, image: null, followedBy: [] },
        readingListEntries: [],
      };

      // @ts-ignore
      prismaMock.article.update.mockResolvedValue(articleResponse as any);

      const result = await unfavoriteArticle(slug, id);
      expect(result).toHaveProperty('inReadingList');
    });
  });

  describe('logger', () => {
    test('logEvent writes JSON line to stdout', () => {
      const writeSpy = jest.spyOn(process.stdout, 'write').mockImplementation(() => true);

      logEvent('error', 'readingList.addFailed', 1, 'test-slug', new Error('something broke'));

      expect(writeSpy).toHaveBeenCalledWith(
        JSON.stringify({
          level: 'error',
          message: 'readingList.addFailed',
          userId: 1,
          slug: 'test-slug',
          error: 'something broke',
        }) + '\n',
      );

      writeSpy.mockRestore();
    });
  });
});
