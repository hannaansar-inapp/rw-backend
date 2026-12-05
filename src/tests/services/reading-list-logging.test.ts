import { logEvent } from '../../app/logger';

describe('Reading List Logging Tests', () => {
  let stdoutWriteSpy: jest.SpyInstance;
  let writtenLines: string[];

  beforeEach(() => {
    writtenLines = [];
    stdoutWriteSpy = jest.spyOn(process.stdout, 'write').mockImplementation((chunk: string) => {
      writtenLines.push(chunk);
      return true;
    });
  });

  afterEach(() => {
    stdoutWriteSpy.mockRestore();
  });

  it('produces JSON log line with level, message, userId, slug on add failure', () => {
    const error = new Error('Unique constraint failed');
    logEvent('error', 'Failed to add article to reading list', 1, 'test-article', error);

    expect(writtenLines.length).toBe(1);
    const logLine = JSON.parse(writtenLines[0]);

    expect(logLine.level).toBe('error');
    expect(logLine.message).toBe('Failed to add article to reading list');
    expect(logLine.userId).toBe(1);
    expect(logLine.slug).toBe('test-article');
    expect(logLine.error).toBe('Unique constraint failed');
  });

  it('produces JSON log line with level, message, userId, slug on remove failure', () => {
    const error = 'Entry not found';
    logEvent('error', 'Failed to remove article from reading list', 2, 'another-article', error);

    expect(writtenLines.length).toBe(1);
    const logLine = JSON.parse(writtenLines[0]);

    expect(logLine.level).toBe('error');
    expect(logLine.message).toBe('Failed to remove article from reading list');
    expect(logLine.userId).toBe(2);
    expect(logLine.slug).toBe('another-article');
    expect(logLine.error).toBe('Entry not found');
  });

  it('omits error field when no error is provided', () => {
    logEvent('info', 'Reading list operation completed', 1, 'test-article', undefined);

    expect(writtenLines.length).toBe(1);
    const logLine = JSON.parse(writtenLines[0]);

    expect(logLine.level).toBe('info');
    expect(logLine.message).toBe('Reading list operation completed');
    expect(logLine.userId).toBe(1);
    expect(logLine.slug).toBe('test-article');
    expect(logLine.error).toBeUndefined();
  });
});
