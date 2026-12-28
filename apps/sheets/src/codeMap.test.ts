import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (file: string) => readFileSync(file, 'utf8');
const MAP = 'docs/carte-du-code.md';
const GUIDES = [MAP, 'docs/decisions.md', 'AGENTS.md'];
/** What is written as code and starts like a path of the repository. */
const pathsOf = (text: string) => [...text.matchAll(/`((?:apps|packages|docs|e2e|\.agents|\.claude)\/[^`*<>]*)`/g)].map(([, path]) => path);
const skillsOf = (folder: string) => readdirSync(`${folder}/skills`).sort();
const headerOf = (file: string) => Object.fromEntries((/^---\n([\s\S]*?)\n---/.exec(read(file))?.[1] ?? '').split('\n').map((line) => [line.slice(0, line.indexOf(':')), line.slice(line.indexOf(':') + 1).trim()]));

test('every path that the guides give exists', () => {
  for (const guide of GUIDES) {
    const paths = pathsOf(read(guide));
    assert.deepEqual(paths.filter((path) => !existsSync(path)), [], guide);
    for (const [, link] of read(guide).matchAll(/\]\(([^)#:]+\.md)\)/g)) assert.ok(existsSync(`docs/${link}`), `${guide}: ${link}`);
  }
  assert.ok(pathsOf(read(MAP)).length > 40);
});

test('no feature is left out of the map', () => {
  const map = read(MAP);
  const features = readdirSync('apps/sheets/src/features').filter((name) => existsSync(`apps/sheets/src/features/${name}/index.ts`));
  assert.deepEqual(features.filter((name) => !map.includes(`\`apps/sheets/src/features/${name}/\``)), []);
});

test('the skills are written once, and every agent finds them', () => {
  assert.deepEqual(skillsOf('.claude'), skillsOf('.agents'));
  for (const skill of skillsOf('.agents')) {
    const [shared, pointer] = ['.agents', '.claude'].map((folder) => headerOf(`${folder}/skills/${skill}/SKILL.md`));
    assert.deepEqual([shared.name, pointer.name, pointer.description], [skill, skill, shared.description]);
    assert.ok(shared.description.length > 30, skill);
    assert.match(read(`.claude/skills/${skill}/SKILL.md`), new RegExp(`\\.agents/skills/${skill}/SKILL\\.md`));
  }
});
