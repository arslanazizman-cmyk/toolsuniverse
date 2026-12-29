/**
 * Pure-TypeScript PDF Standard Security Handler (RC4 128-bit, V=2, R=3)
 * Implements ISO 32000-1 Section 7.6.3 password-based encryption for PDF files.
 * Works identically in browser and Node.js with zero native dependencies.
 */

import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFObject,
  PDFRawStream,
  PDFRef,
  PDFString,
} from 'pdf-lib';

// Standard PDF padding string (ISO 32000-1, Table 3.2)
const PDF_PADDING = new Uint8Array([
  0x28, 0xbf, 0x4e, 0x5e, 0x4e, 0x75, 0x8a, 0x41,
  0x64, 0x00, 0x4e, 0x56, 0xff, 0xfa, 0x01, 0x08,
  0x2e, 0x2e, 0x00, 0xb6, 0xd0, 0x68, 0x3e, 0x80,
  0x2f, 0x0c, 0xa9, 0xfe, 0x64, 0x53, 0x69, 0x7a,
]);

// --- Minimal pure-JS MD5 (RFC 1321) ---
function md5Bytes(input: Uint8Array): Uint8Array {
  const len = input.length;
  const bitLen = len * 8;
  const paddedLen = (((len + 8) >> 6) + 1) << 6;
  const buf = new Uint8Array(paddedLen);
  buf.set(input);
  buf[len] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, bitLen >>> 0, true);
  view.setUint32(paddedLen - 4, Math.floor(bitLen / 0x100000000) >>> 0, true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  const s = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ];
  const K = new Uint32Array(64);
  for (let i = 0; i < 64; i++) {
    K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;
  }

  for (let offset = 0; offset < paddedLen; offset += 64) {
    const M = new Uint32Array(16);
    for (let j = 0; j < 16; j++) {
      M[j] = view.getUint32(offset + j * 4, true);
    }

    let A = a0;
    let B = b0;
    let C = c0;
    let D = d0;

    for (let i = 0; i < 64; i++) {
      let F: number;
      let g: number;
      if (i < 16) {
        F = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) % 16;
      } else {
        F = C ^ (B | ~D);
        g = (7 * i) % 16;
      }
      F = (F + A + K[i] + M[g]) >>> 0;
      A = D;
      D = C;
      C = B;
      B = (B + ((F << s[i]) | (F >>> (32 - s[i])))) >>> 0;
    }

    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }

  const out = new Uint8Array(16);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, a0, true);
  outView.setUint32(4, b0, true);
  outView.setUint32(8, c0, true);
  outView.setUint32(12, d0, true);
  return out;
}

export function md5Hex(text: string): string {
  const bytes = new TextEncoder().encode(text);
  return bytesToHex(md5Bytes(bytes)).toLowerCase();
}

function rc4(key: Uint8Array, data: Uint8Array): Uint8Array {
  const S = new Uint8Array(256);
  for (let i = 0; i < 256; i++) S[i] = i;
  let j = 0;
  for (let i = 0; i < 256; i++) {
    j = (j + S[i] + key[i % key.length]) & 0xff;
    const tmp = S[i];
    S[i] = S[j];
    S[j] = tmp;
  }
  const out = new Uint8Array(data.length);
  let i = 0;
  j = 0;
  for (let k = 0; k < data.length; k++) {
    i = (i + 1) & 0xff;
    j = (j + S[i]) & 0xff;
    const tmp = S[i];
    S[i] = S[j];
    S[j] = tmp;
    out[k] = data[k] ^ S[(S[i] + S[j]) & 0xff];
  }
  return out;
}

function concatBytes(...arrays: Uint8Array[]): Uint8Array {
  const total = arrays.reduce((sum, a) => sum + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

function padPassword(password: string): Uint8Array {
  const out = new Uint8Array(32);
  const encoded: number[] = [];
  for (let i = 0; i < password.length; i++) {
    const code = password.charCodeAt(i);
    encoded.push(code <= 0xff ? code : 0x3f);
  }
  const copyLen = Math.min(encoded.length, 32);
  for (let i = 0; i < copyLen; i++) out[i] = encoded[i];
  if (copyLen < 32) {
    out.set(PDF_PADDING.subarray(0, 32 - copyLen), copyLen);
  }
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join('');
}

function int32LE(value: number): Uint8Array {
  const buf = new Uint8Array(4);
  const view = new DataView(buf.buffer);
  view.setInt32(0, value, true);
  return buf;
}

function computeOwnerKey(ownerPassword: string, userPassword: string): Uint8Array {
  const paddedOwner = padPassword(ownerPassword || userPassword);
  let hash = md5Bytes(paddedOwner);
  for (let i = 0; i < 50; i++) {
    hash = md5Bytes(hash);
  }
  const key = hash.subarray(0, 16);
  let result = rc4(key, padPassword(userPassword));
  for (let i = 1; i <= 19; i++) {
    const iterKey = new Uint8Array(16);
    for (let j = 0; j < 16; j++) iterKey[j] = key[j] ^ i;
    result = rc4(iterKey, result);
  }
  return result;
}

function computeEncryptionKey(
  userPassword: string,
  ownerKey: Uint8Array,
  permissions: number,
  fileId: Uint8Array,
): Uint8Array {
  const data = concatBytes(padPassword(userPassword), ownerKey, int32LE(permissions), fileId);
  let hash = md5Bytes(data);
  for (let i = 0; i < 50; i++) {
    hash = md5Bytes(hash.subarray(0, 16));
  }
  return hash.subarray(0, 16);
}

function computeUserKey(encKey: Uint8Array, fileId: Uint8Array): Uint8Array {
  const hash = md5Bytes(concatBytes(PDF_PADDING, fileId));
  let result = rc4(encKey, hash);
  for (let i = 1; i <= 19; i++) {
    const iterKey = new Uint8Array(16);
    for (let j = 0; j < 16; j++) iterKey[j] = encKey[j] ^ i;
    result = rc4(iterKey, result);
  }
  return concatBytes(result, new Uint8Array(16)); // 32 bytes total
}

function computeObjectKey(encKey: Uint8Array, objNum: number, genNum: number): Uint8Array {
  const suffix = new Uint8Array([
    objNum & 0xff,
    (objNum >> 8) & 0xff,
    (objNum >> 16) & 0xff,
    genNum & 0xff,
    (genNum >> 8) & 0xff,
  ]);
  return md5Bytes(concatBytes(encKey, suffix)).subarray(0, 16);
}

function pdfStringBytes(str: PDFString | PDFHexString): Uint8Array {
  if (str instanceof PDFHexString) {
    const clean = str.asString().replace(/\s+/g, '');
    const padded = clean.length % 2 === 1 ? `${clean}0` : clean;
    const bytes = new Uint8Array(padded.length / 2);
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = parseInt(padded.slice(i * 2, i * 2 + 2), 16);
    }
    return bytes;
  }
  return str.asBytes();
}

function encryptObjectStrings(
  obj: PDFObject,
  objectKey: Uint8Array,
  encryptRef: PDFRef,
  seen: Set<PDFObject>,
): void {
  if (seen.has(obj)) return;
  seen.add(obj);

  if (obj instanceof PDFRawStream) {
    const encrypted = rc4(objectKey, obj.contents);
    (obj as unknown as { contents: Uint8Array }).contents = encrypted;
    encryptObjectStrings(obj.dict, objectKey, encryptRef, seen);
    return;
  }

  if (obj instanceof PDFDict) {
    const entries = obj.entries();
    for (const [key, val] of entries) {
      if (val instanceof PDFRef && val.tag === encryptRef.tag) continue;
      if (val instanceof PDFString || val instanceof PDFHexString) {
        const plain = pdfStringBytes(val);
        const enc = rc4(objectKey, plain);
        obj.set(key, PDFHexString.of(bytesToHex(enc)));
      } else if (val instanceof PDFDict || val instanceof PDFArray) {
        encryptObjectStrings(val, objectKey, encryptRef, seen);
      }
    }
    return;
  }

  if (obj instanceof PDFArray) {
    for (let i = 0; i < obj.size(); i++) {
      const val = obj.get(i);
      if (val instanceof PDFRef && val.tag === encryptRef.tag) continue;
      if (val instanceof PDFString || val instanceof PDFHexString) {
        const plain = pdfStringBytes(val);
        const enc = rc4(objectKey, plain);
        obj.set(i, PDFHexString.of(bytesToHex(enc)));
      } else if (val instanceof PDFDict || val instanceof PDFArray) {
        encryptObjectStrings(val, objectKey, encryptRef, seen);
      }
    }
  }
}

export interface PdfProtectOptions {
  userPassword: string;
  ownerPassword?: string;
  allowPrint?: boolean;
  allowCopy?: boolean;
  allowModify?: boolean;
}

export async function encryptPdfBytes(
  sourceBytes: Uint8Array,
  options: PdfProtectOptions,
): Promise<Uint8Array> {
  if (!options.userPassword) {
    throw new Error('Please enter a password to protect the PDF.');
  }

  const pdfDoc = await PDFDocument.load(sourceBytes, { updateMetadata: false });
  const context = pdfDoc.context;

  // Deterministic/random 16-byte File ID
  const fileId = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(fileId);
  } else {
    for (let i = 0; i < 16; i++) fileId[i] = (i * 37 + 13) & 0xff;
  }

  // Permission flags (ISO 32000-1 Table 22)
  // Base reserved bits (must be 1): 0xFFFFF0C0 (-3904)
  let P = -3904;
  if (options.allowPrint !== false) P |= (1 << 2) | (1 << 11);
  if (options.allowModify === true) P |= (1 << 3) | (1 << 5) | (1 << 8) | (1 << 10);
  if (options.allowCopy !== false) P |= (1 << 4) | (1 << 9);
  P = P | 0; // signed 32-bit int

  const ownerPassword = options.ownerPassword || `${options.userPassword}_owner`;
  const ownerKey = computeOwnerKey(ownerPassword, options.userPassword);
  const encKey = computeEncryptionKey(options.userPassword, ownerKey, P, fileId);
  const userKey = computeUserKey(encKey, fileId);

  const encryptDict = context.obj({
    Filter: PDFName.of('Standard'),
    V: PDFNumber.of(2),
    R: PDFNumber.of(3),
    Length: PDFNumber.of(128),
    P: PDFNumber.of(P),
    O: PDFHexString.of(bytesToHex(ownerKey)),
    U: PDFHexString.of(bytesToHex(userKey)),
  });
  const encryptRef = context.register(encryptDict);

  // Attach /Encrypt and /ID to trailer
  const trailer = context.trailerInfo;
  trailer.Encrypt = encryptRef;
  const idHex = PDFHexString.of(bytesToHex(fileId));
  trailer.ID = context.obj([idHex, idHex]);

  // Encrypt every indirect object except the /Encrypt dictionary itself
  for (const [ref, obj] of context.enumerateIndirectObjects()) {
    if (ref.tag === encryptRef.tag) continue;
    const objKey = computeObjectKey(encKey, ref.objectNumber, ref.generationNumber);
    encryptObjectStrings(obj, objKey, encryptRef, new Set());
  }

  // Must disable object streams so standard trailer /Encrypt works across all viewers
  return pdfDoc.save({ useObjectStreams: false });
}
