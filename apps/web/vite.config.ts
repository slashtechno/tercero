import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { applyWebBuildEnv } from '@tercero/config';
import { defineConfig } from 'vite';

// Fill what the platform knows (Vercel's URLs) and the spec defaults before SvelteKit reads the environment.
applyWebBuildEnv();

export default defineConfig({
	plugins: [tailwindcss(), sveltekit()],
	// Joins small files. A page needs all of its scripts: when one is lost on a bad connection, an error replaces the page.
	build: { rollupOptions: { output: { experimentalMinChunkSize: 10000 } } },
});
