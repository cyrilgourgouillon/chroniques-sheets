import { fileNameOf } from '@chroniques/common';
import { pngOf } from '@chroniques/common/pixels';
import { drawPerson } from '@chroniques/portrait';
import { calledBy, type Somebody } from './people';
import { zipped } from './zip';

export type ImageKind = 'portrait' | 'token';

export const imageOf = ({ fields, token }: Somebody, kind: ImageKind): Promise<Blob> => pngOf(drawPerson(fields, { kind, state: token.state, token }));

/** One name for each file: two people may well have the same. */
export function namesFor(people: readonly Somebody[], kind: ImageKind, suffix: string) {
  const used = new Set<string>();
  return people.map((one) => {
    const base = [fileNameOf(calledBy(one), 'portrait'), one.token.number || '', kind === 'token' ? suffix : ''].filter(Boolean).join('-');
    let name = base;
    for (let copy = 2; used.has(name); copy += 1) name = `${base}-${copy}`;
    used.add(name);
    return `${name}.png`;
  });
}

export async function zipOf(people: readonly Somebody[], kinds: readonly ImageKind[], suffix: string): Promise<Blob> {
  const files = await Promise.all(kinds.flatMap((kind) => {
    const names = namesFor(people, kind, suffix);
    return people.map(async (one, index) => ({ path: names[index], bytes: new Uint8Array(await (await imageOf(one, kind)).arrayBuffer()) }));
  }));
  return new Blob([zipped(files)], { type: 'application/zip' });
}
