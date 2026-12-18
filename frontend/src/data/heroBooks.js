/**
 * Featured books in the home-page hero fan.
 * `query` is used to fetch a real cover (cached in localStorage); the SVG art is the fallback.
 */
export const HERO_BOOKS = [
  {
    id: 'mystery',
    subject: 'Mystery',
    label: 'Mystery',
    query: 'intitle:thursday murder club inauthor:osman',
  },
  {
    id: 'fantasy',
    subject: 'Fantasy',
    label: 'Fantasy',
    query: 'intitle:hobbit inauthor:tolkien',
  },
  {
    id: 'romance',
    subject: 'Romance',
    label: 'Romance',
    query: 'intitle:me before you inauthor:moyes',
  },
];

/** Index of the book shown at the front on desktop. */
export const HERO_CENTER_INDEX = 1;
