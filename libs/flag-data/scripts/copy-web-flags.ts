// Copies the bundled flag SVGs into the web app's public folder (constitution V: never hotlinked).
import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const src = join(import.meta.dirname, '../assets/flags');
const dest = join(import.meta.dirname, '../../../apps/web/public/flags');

rmSync(dest, { recursive: true, force: true });
mkdirSync(dest, { recursive: true });
const files = readdirSync(src).filter((f) => f.endsWith('.svg'));
for (const f of files) cpSync(join(src, f), join(dest, f));
console.log(`Copied ${files.length} flags to apps/web/public/flags`);
