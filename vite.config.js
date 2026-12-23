import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Firebase public web configuration is versioned in src/firebase-config.js.
export default defineConfig({ plugins: [react()] });
