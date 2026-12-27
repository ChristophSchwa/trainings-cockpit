// Verschlüsselt die Trainingsdaten für die Seite.
// Aufruf: node tools/encrypt.mjs <klartext.json> keys/public.jwk data/bundle.enc.json
// Braucht nur den öffentlichen Schlüssel. Die Klartext-Datei gehört NIE ins Repo.
import { readFileSync, writeFileSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';
const [plainPath, pubPath, outPath] = process.argv.slice(2);
if (!plainPath || !pubPath || !outPath) { console.error('Aufruf: node tools/encrypt.mjs <klartext.json> <public.jwk> <ausgabe.json>'); process.exit(1); }
const b64 = (buf) => Buffer.from(buf).toString('base64');
const plain = readFileSync(plainPath);
JSON.parse(plain); // muss gültiges JSON sein
const pub = await crypto.subtle.importKey('jwk', JSON.parse(readFileSync(pubPath, 'utf8')), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
const raw = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12));
const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']);
const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain);
const wrapped = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, raw);
writeFileSync(outPath, JSON.stringify({ v: 1, alg: 'RSA-OAEP-256+A256GCM', key: b64(wrapped), iv: b64(iv), data: b64(data) }));
console.log('verschlüsselt:', outPath, plain.length, 'Bytes Klartext');
