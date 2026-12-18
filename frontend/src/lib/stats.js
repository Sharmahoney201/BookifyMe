/**
 * Computes the profile dashboard numbers from the user's shelves.
 * Mirrors the original client-side stat calculation.
 */
export function computeReadingStats(shelves, groupsJoined = 0) {
  const finished = shelves.history || [];
  const allEntries = [
    ...(shelves.reading || []),
    ...(shelves.wantToRead || []),
    ...finished,
  ];

  const pagesRead = finished.reduce(
    (sum, entry) => sum + (Number(entry.book.pageCount) || 0),
    0,
  );

  const genres = new Set();
  allEntries.forEach((entry) => {
    (entry.book.categories || []).forEach((category) => {
      const genre = String(category).split('/')[0].trim();
      if (genre) genres.add(genre);
    });
  });

  return {
    booksRead: finished.length,
    pagesRead,
    genresExplored: genres.size,
    groupsJoined,
  };
}
