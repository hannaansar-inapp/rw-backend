export const logEvent = (
  level: string,
  message: string,
  userId: number,
  slug: string,
  error: Error | string | undefined,
) => {
  const line = {
    level,
    message,
    userId,
    slug,
    error: error ? (error instanceof Error ? error.message : String(error)) : undefined,
  };
  process.stdout.write(JSON.stringify(line) + '\n');
};
