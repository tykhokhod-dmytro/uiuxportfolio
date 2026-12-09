import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

export default defineConfig({
    site: 'https://tykhokhod-dmytro.github.io',
    base: '/uiuxportfolio',
    integrations: [mdx()],
    devToolbar: { enabled: false },
});
