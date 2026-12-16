import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const srcDist = path.join(root, 'dist');
const destWww = path.join(root, 'android/AndroidLiquidGlass/olmApp/src/main/assets/www');

if (!fs.existsSync(srcDist)) {
  console.error('dist/ not found. Run `npm run build` first.');
  process.exit(1);
}

fs.rmSync(destWww, { recursive: true, force: true });
fs.mkdirSync(destWww, { recursive: true });
fs.cpSync(srcDist, destWww, { recursive: true });
console.log(`Synced ${srcDist} -> ${destWww}`);
