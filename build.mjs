// Builds dist/site.js from src/modules/*.js in filename order.
// Each module runs in its own try/catch, so an error in one never stops the others.
// Run: node build.mjs
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';

const dir = new URL('./src/modules/', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.js')).sort();
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

const parts = files.map((file) => {
  const code = readFileSync(new URL(file, dir), 'utf8').trimEnd();
  return `// ${file}\ntry {\n${code}\n} catch (error) {\n  console.error('[ph-site] ${file}', error);\n}\n`;
});

const banner = `/*! Patrick Huijs 2027 site scripts v${pkg.version}. Source: github.com/PatrickHuijs/portfolio (src/modules). Built ${new Date().toISOString().slice(0, 10)} */\n`;

mkdirSync(new URL('./dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('./dist/site.js', import.meta.url), banner + parts.join('\n'));
console.log(`dist/site.js: ${files.length} modules`);
