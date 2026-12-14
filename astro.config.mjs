import { defineConfig } from 'astro/config';

const isGitHubPages = process.env.GITHUB_PAGES === 'true';
const isLocalPreview = process.env.LOCAL_PREVIEW === 'true';

export default defineConfig({
  site: isGitHubPages ? 'https://polinamos01.github.io' : 'https://altanbingo.com',
  base: isGitHubPages ? '/buryat-bingo' : isLocalPreview ? '/' : '/buryat',
  output: 'static',
  build: {
    assets: '_astro',
  },
});
