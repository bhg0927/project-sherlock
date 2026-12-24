import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../js/audio.js', import.meta.url), 'utf8');
const body = src.slice(src.indexOf('const S = {'), src.indexOf('export const names'));
export const names = [...body.matchAll(/^ {2}(\w+): \(t\)/gm)].map((m) => m[1]);
