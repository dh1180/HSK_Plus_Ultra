import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { tsImport } from 'tsx/esm/api';

const { launcher } = await tsImport('../src/panda.ts', import.meta.url);
await mkdir('assets', { recursive: true });
const store = launcher('store');
await writeFile('assets/icon.svg', store + '\n');
for (const [name, master] of [['icon', store], ['foreground', launcher('adaptive')], ['splash', launcher('splash')]]) {
  await sharp(Buffer.from(master)).resize(1024).png({ compressionLevel: 9 }).toFile('assets/' + name + '.png');
}
console.log('Generated store icon, launcher foreground and splash art.');
