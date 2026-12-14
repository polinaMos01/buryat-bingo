import { defineConfig } from 'astro/config';

const isGitHubPages = process.env.GITHUB_PAGES === 'true';

export default defineConfig({
  site: isGitHubPages ? 'https://polinamos01.github.io' : 'https://altanbingo.com',
  base: isGitHubPages ? '/buryat-bingo' : '/',
  output: 'static',
  build: {
    assets: '_astro',
  },
});
