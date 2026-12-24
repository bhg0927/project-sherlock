// 시나리오 불러오기. packed 시나리오는 실수로 읽어도 내용이 보이지 않게 변환돼 있습니다.
import { scenarios } from '../scenarios/index.js';
import * as art from './art.js';
import { rng } from './rng.js';

const KEY = 'project-sherlock';
export const kit = { art, rng };
export const list = scenarios;

export function unpack(text) {
  const raw = atob(text.trim());
  const key = new TextEncoder().encode(KEY);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i) ^ key[i % key.length] ^ (i * 31 & 255);
  return new TextDecoder().decode(out);
}
const cache = {};
export async function load(id) {
  if (cache[id]) return cache[id];
  const meta = scenarios.find((s) => s.id === id);
  if (!meta) throw new Error('알 수 없는 시나리오입니다. 페이지를 새로고침해 주세요.');
  let mod;
  if (meta.packed) {
    const res = await fetch(new URL(`../scenarios/packed/${id}.txt`, import.meta.url));
    if (!res.ok) throw new Error('시나리오를 불러오지 못했습니다.');
    const url = URL.createObjectURL(new Blob([unpack(await res.text())], { type: 'text/javascript' }));
    mod = await import(url);
    URL.revokeObjectURL(url);
  } else mod = await import(`../scenarios/${id}.js`);
  return (cache[id] = mod.default(kit));
}
