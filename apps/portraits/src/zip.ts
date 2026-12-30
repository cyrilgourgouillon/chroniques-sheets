/** The checksum that every zip asks for. */
const TABLE = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) value = value % 2 ? 0xedb88320 ^ (value >>> 1) : value >>> 1; // eslint-disable-line no-bitwise
  return value;
});
const checksum = (bytes: Uint8Array) => {
  let sum = 0xffffffff;
  bytes.forEach((byte) => { sum = TABLE[(sum ^ byte) & 0xff] ^ (sum >>> 8); }); // eslint-disable-line no-bitwise
  return (sum ^ 0xffffffff) >>> 0; // eslint-disable-line no-bitwise
};

/** Numbers of two or four bytes, the smallest one first. */
const written = (...numbers: readonly (readonly [value: number, size: 2 | 4])[]) => {
  const bytes = new Uint8Array(numbers.reduce((total, [, size]) => total + size, 0));
  const view = new DataView(bytes.buffer);
  let at = 0;
  numbers.forEach(([value, size]) => {
    if (size === 2) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
    at += size;
  });
  return bytes;
};

export interface ZippedFile { path: string; bytes: Uint8Array }

const VERSION = 20;
/** The names are in UTF-8. */
const FLAGS = 0x0800;
/** The first of January 1980: the oldest day that a zip can tell. Nothing says when an image was made. */
const DAY = 0x0021;

/** Several files in one, as they are: images are compressed already. */
export function zipped(files: readonly ZippedFile[]): Uint8Array<ArrayBuffer> {
  const parts: Uint8Array[] = [];
  const directory: Uint8Array[] = [];
  let offset = 0;
  files.forEach(({ path, bytes }) => {
    const title = new TextEncoder().encode(path);
    const facts = [[FLAGS, 2], [0, 2], [0, 2], [DAY, 2], [checksum(bytes), 4], [bytes.length, 4], [bytes.length, 4], [title.length, 2], [0, 2]] as const;
    const head = written([0x04034b50, 4], [VERSION, 2], ...facts);
    parts.push(head, title, bytes);
    directory.push(written([0x02014b50, 4], [VERSION, 2], [VERSION, 2], ...facts, [0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]), title);
    offset += head.length + title.length + bytes.length;
  });
  const size = directory.reduce((total, part) => total + part.length, 0);
  const all = [...parts, ...directory, written([0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [offset, 4], [0, 2])];
  const zip = new Uint8Array(all.reduce((total, part) => total + part.length, 0));
  let at = 0;
  all.forEach((part) => {
    zip.set(part, at);
    at += part.length;
  });
  return zip;
}
