// 사용법: node tools/pack.mjs pack <원본.js> <id>   |   node tools/pack.mjs unpack <id> <저장할 경로>
// 화면에는 크기만 출력합니다(스포일러 방지).
import { readFileSync, writeFileSync } from 'node:fs';
const KEY = Buffer.from('project-sherlock');
const mix = (b) => Buffer.from(b.map((x, i) => x ^ KEY[i % KEY.length] ^ ((i * 31) & 255)));
const [, , cmd, a, b] = process.argv;
const file = (id) => new URL(`../scenarios/packed/${id}.txt`, import.meta.url);
if (cmd === 'pack' && b) {
  const out = mix(readFileSync(a)).toString('base64');
  writeFileSync(file(b), out);
  console.log(`packed ${b}: ${out.length} bytes`);
} else if (cmd === 'unpack' && b) {
  writeFileSync(b, mix(Buffer.from(readFileSync(file(a), 'utf8'), 'base64')));
  console.log(`unpacked ${a}`);
} else { console.error('pack <src.js> <id> | unpack <id> <dest>'); process.exit(1); }
