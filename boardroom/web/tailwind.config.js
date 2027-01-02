import path from 'node:path';

const dir = import.meta.dirname;

/** @type {import('tailwindcss').Config} */
export default {
  content: [path.join(dir, 'index.html'), path.join(dir, '../online/index.html'), path.join(dir, 'src/**/*.{ts,tsx}')],
  theme: {
    extend: {
      // ink, ground and card change with the computer's light or dark setting, see index.css. The others are always the same:
      // night is for text on a lamp or on a picture.
      colors: {
        ink: 'rgb(var(--ink) / <alpha-value>)', ground: 'rgb(var(--ground) / <alpha-value>)', card: 'rgb(var(--card) / <alpha-value>)',
        night: '#3B1F0C', lamp: '#F7A30C', lampEdge: '#A35F00', shade: '#0E1B29',
      },
      fontFamily: { sans: ['"Schibsted Grotesk Variable"', 'system-ui', 'sans-serif'] },
    },
  },
};
