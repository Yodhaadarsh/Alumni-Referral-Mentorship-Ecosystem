import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// base './' lets the built site work from any address, such as https://user.github.io/repo-name/
export default defineConfig({ base: './', plugins: [react()] });
