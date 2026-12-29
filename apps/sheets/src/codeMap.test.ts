import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (file: string) => readFileSync(file, 'utf8');
const MAP = 'docs/carte-du-code.md';
const RULES = 'docs/regles-interface.md';
const GUIDES = [MAP, RULES, 'docs/decisions.md', 'AGENTS.md'];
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

test('the rules of the interface name colours and controls that exist', () => {
  const controls = 'packages/ui/src/controls';
  const names = [...read(RULES).matchAll(/`((?:--|\.)[a-z][a-z-]*|[A-Z][a-z]+)`/g)].map(([, name]) => name);
  const tokens = read('packages/ui/src/tokens.css');
  const styles = [read('packages/ui/src/helpers.css'), ...readdirSync(controls).filter((file) => file.endsWith('.css')).map((file) => read(`${controls}/${file}`))].join('\n');
  const parts = readdirSync(controls).filter((file) => file.endsWith('.tsx')).map((file) => read(`${controls}/${file}`)).join('\n');
  const exists = (name: string) => {
    if (name.startsWith('--')) return tokens.includes(`${name}:`);
    if (name.startsWith('.')) return new RegExp(`\\${name}(?![\\w-])`).test(styles);
    return new RegExp(`export function ${name}\\b`).test(parts);
  };
  assert.ok(names.length > 15);
  assert.deepEqual(names.filter((name) => !exists(name)), []);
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
