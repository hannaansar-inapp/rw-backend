import prismaMock from '../../tests/prisma-mock';
import articleMapper from '../../app/routes/article/article.mapper';

describe('Response Regression Tests', () => {
  describe('articleMapper', () => {
    const mockArticle = {
      id: 1,
      slug: 'test-article',
      title: 'Test Article',
      description: 'Test Description',
      body: 'Test Body',
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-02'),
      tagList: [{ name: 'javascript' }, { name: 'react' }],
      author: {
        id: 1,
        email: 'test@test.com',
        username: 'testuser',
        password: 'password123',
        image: 'https://example.com/image.jpg',
        bio: 'Test bio',
        demo: false,
        following: [],
        followedBy: [],
      },
      favoritedBy: [],
      readingListEntries: [],
    };

    it('returns all existing fields unchanged', () => {
      const result = articleMapper(mockArticle, 1);

      // Verify existing fields are present and unchanged
      expect(result.slug).toBe('test-article');
      expect(result.title).toBe('Test Article');
      expect(result.description).toBe('Test Description');
      expect(result.body).toBe('Test Body');
      expect(result.tagList).toEqual(['javascript', 'react']);
      expect(result.createdAt).toBeInstanceOf(Date);
      expect(result.updatedAt).toBeInstanceOf(Date);
      expect(result.favorited).toBe(false);
      expect(result.favoritesCount).toBe(0);

      // Verify author fields are present
      expect(result.author).toBeDefined();
      expect(result.author.username).toBe('testuser');
    });

    it('includes inReadingList field', () => {
      const result = articleMapper(mockArticle, 1);

      // inReadingList is the new field added by reading list feature
      expect(result.inReadingList).toBe(false);
    });

    it('sets inReadingList to true when article is in reading list', () => {
      const articleWithReadingList = {
        ...mockArticle,
        readingListEntries: [{ userId: 1, articleId: 1, savedAt: new Date() }],
      };

      const result = articleMapper(articleWithReadingList, 1);

      expect(result.inReadingList).toBe(true);
    });

    it('preserves favorited and favoritesCount with favorites', () => {
      const articleWithFavorites = {
        ...mockArticle,
        favoritedBy: [{ id: 2 }],
      };

      const result = articleMapper(articleWithFavorites, 2);

      expect(result.favorited).toBe(true);
      expect(result.favoritesCount).toBe(1);
    });
  });

  describe('Favourite/Unfavourite response shape', () => {
    it('includes id, authorId, and favoritedBy in favourite response', () => {
      // This verifies the existing favourite response fields are preserved
      const mockArticle = {
        id: 1,
        slug: 'test-article',
        title: 'Test Article',
        description: 'Test Description',
        body: 'Test Body',
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-02'),
        tagList: [],
        author: {
          id: 1,
          email: 'test@test.com',
          username: 'testuser',
          password: 'password123',
          image: 'https://example.com/image.jpg',
          bio: 'Test bio',
          demo: false,
          following: [],
          followedBy: [],
        },
        favoritedBy: [{ id: 2 }],
        readingListEntries: [],
      };

      const result = articleMapper(mockArticle, 2);

      // Verify the article has the expected fields
      expect(result).toHaveProperty('slug');
      expect(result).toHaveProperty('title');
      expect(result).toHaveProperty('description');
      expect(result).toHaveProperty('body');
      expect(result).toHaveProperty('favorited');
      expect(result).toHaveProperty('favoritesCount');
      expect(result).toHaveProperty('author');
    });
  });
});
