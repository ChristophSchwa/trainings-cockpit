// Legt einen verschlüsselten Nachtrag an und trägt ihn in data/nachtraege.json ein.
// Aufruf: node tools/nachtrag.mjs <klartext.json>
// Der Klartext hat die Form {"ops": [...]}; siehe README. Braucht nur den öffentlichen Schlüssel.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';
const [plainPath] = process.argv.slice(2);
if (!plainPath) { console.error('Aufruf: node tools/nachtrag.mjs <klartext.json>'); process.exit(1); }
const b64 = (buf) => Buffer.from(buf).toString('base64');
const plain = readFileSync(plainPath);
const obj = JSON.parse(plain);
if (!Array.isArray(obj.ops)) { console.error('Der Nachtrag braucht ein Feld "ops".'); process.exit(1); }
const pub = await crypto.subtle.importKey('jwk', JSON.parse(readFileSync('keys/public.jwk', 'utf8')), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
const raw = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12));
const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']);
const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain);
const wrapped = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, raw);
const listPath = 'data/nachtraege.json';
const list = existsSync(listPath) ? JSON.parse(readFileSync(listPath, 'utf8')) : { files: [] };
const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Vienna' });
let n = 1; while (list.files.includes(`${day}-${n}.enc.json`)) n++;
const name = `${day}-${n}.enc.json`;
mkdirSync('data/nachtraege', { recursive: true });
writeFileSync('data/nachtraege/' + name, JSON.stringify({ v: 1, alg: 'RSA-OAEP-256+A256GCM', key: b64(wrapped), iv: b64(iv), data: b64(data) }));
list.files.push(name);
writeFileSync(listPath, JSON.stringify(list, null, 1) + '\n');
console.log('Nachtrag:', 'data/nachtraege/' + name, plain.length, 'Bytes Klartext,', obj.ops.length, 'Schritte');
