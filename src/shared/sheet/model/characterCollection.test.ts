import assert from 'node:assert/strict';
import test, { beforeEach } from 'node:test';
import { version as appVersion } from '../../../../package.json';
import {
  addCharacter, changeCollection, COLLECTION_KEY, CollectionConflict, emptyCollection,
  initializeCollection, InvalidCollection, mergeCharacters, parseCollectionFile, parseIndividualFile,
  readCollection, recoverCollection, removeCharacter, saveCharacter, serializeCollectionFile,
} from './characterCollection';
import { serializeSheet } from './sheetSerializer';

const legacy = {
  metadata: { version: '2.0' },
  character: { identity: { characterName: 'Kresk', class: 'Guerrier' }, appearance: { avatar: { race: 'elf' } } },
  life: { level: '6', hitPoints: { current: '17' } },
  notes: { notes: 'Première ligne\nDeuxième ligne' },
  equipment: { magicItems: ['', '', ''] },
  quests: [{ titre: 'Retrouver le médaillon', replie: 'true' }],
  weapons: [{ nom: 'Pique', degats: '1d10', replie: 'true' }],
  classFeatures: [{ titre: 'Talent : phase deux', description: 'Texte intact' }],
  spells: { known: [{ nom: 'Bouclier', replie: 'false' }] },
  spellSlots: { levels: [{ level: 1, slots: [{ number: 1, used: 'true' }] }] },
  settings: {
    theme: 'fighter',
    textAreaMode: 'visual',
    reduceMotion: 'true',
    sections: { quests: { folded: 'true', width: 'half' }, future: {} },
    combatSummaryLayout: { attacks: false, coins: true },
    customSetting: { value: 'conservée' },
  },
};
const original = JSON.stringify(legacy);
const values = new Map<string, string>();
let fail = false;
let writes = 0;
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => {
    if (fail && key === COLLECTION_KEY) throw new DOMException('full', 'QuotaExceededError');
    if (key === COLLECTION_KEY) writes += 1;
    values.set(key, value);
  },
};
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });

beforeEach(() => { values.clear(); fail = false; writes = 0; });

test('migrates a 3.3.0 payload once and never revives a deleted character', async () => {
  values.set('perso_sheet', original);
  const first = await initializeCollection();
  const id = first.activeCharacterId!;
  const { data } = first.characters[id];
  assert.equal(data.niveau, '6');
  assert.equal(data.points_vie_actuel, '17');
  assert.equal(data.notes, 'Première ligne\nDeuxième ligne');
  assert.equal(data.arme1_nom, 'Pique');
  assert.equal(data.capacite1, 'Talent : phase deux');
  assert.equal(data.quete1_replie, 'true');
  assert.equal(data.sort1_nom, 'Bouclier');
  assert.equal(data.emplacement_sort_1_1, 'true');
  assert.equal(data.avatar_race, 'elf');
  const { settings } = JSON.parse(serializeSheet(data));
  // Comfort settings now belong to the browser: they are read, not written back.
  assert.equal(data.reduce_motion, 'true');
  const { reduceMotion, ...sheetSettings } = legacy.settings;
  assert.deepEqual(settings, sheetSettings);
  assert.equal(values.get('perso_sheet'), original);
  assert.deepEqual(await initializeCollection(), first);
  assert.equal(writes, 1);
  await changeCollection((current) => removeCharacter(current, id));
  assert.equal((await initializeCollection()).activeCharacterId, null);
  assert.equal(values.get('perso_sheet'), original);
  assert.equal(writes, 2);
});

test('preserves storage on quota, corruption, unknown schema and failed replacement', async () => {
  values.set('perso_sheet', original);
  fail = true;
  await assert.rejects(initializeCollection(), InvalidCollection);
  assert.equal(values.get('perso_sheet'), original);
  assert.equal(values.has(COLLECTION_KEY), false);
  fail = false;
  const saved = await initializeCollection();
  const snapshot = values.get(COLLECTION_KEY);
  fail = true;
  await assert.rejects(changeCollection(() => emptyCollection()), { name: 'QuotaExceededError' });
  assert.equal(values.get(COLLECTION_KEY), snapshot);
  fail = false;
  for (const raw of ['{invalid', JSON.stringify({ ...saved, schemaVersion: 99 })]) {
    values.set(COLLECTION_KEY, raw);
    // eslint-disable-next-line no-await-in-loop -- use the same storage for each failure
    await assert.rejects(initializeCollection(), InvalidCollection);
    // eslint-disable-next-line no-await-in-loop -- use the same storage for each failure
    await assert.rejects(changeCollection(() => emptyCollection()), InvalidCollection);
    assert.equal(values.get(COLLECTION_KEY), raw);
  }
  const raw = values.get(COLLECTION_KEY)!;
  await recoverCollection(raw);
  assert.equal(values.get(`${COLLECTION_KEY}_corrompu`), raw);
  assert.equal(values.get('perso_sheet'), original);
});

test('round-trips individual and collection files, and validates their operation and format separately', async () => {
  const data = parseIndividualFile(original);
  const individual = serializeSheet(data, { timestamp: true });
  assert.equal(JSON.parse(individual).metadata.version, appVersion);
  assert.match(JSON.parse(individual).metadata.generatedAt, /^\d{4}-\d{2}-\d{2}T/);
  const { reduce_motion: reduceMotion, ...exported } = data;
  assert.equal(reduceMotion, 'true');
  assert.deepEqual(parseIndividualFile(individual), exported);
  const local = addCharacter(addCharacter(emptyCollection(), data), { theme: 'wizard' });
  const backup = serializeCollectionFile(local);
  assert.equal(JSON.parse(backup).metadata.version, appVersion);
  assert.equal(JSON.parse(backup).metadata.type, 'collection');
  assert.deepEqual(parseCollectionFile(backup), local);
  assert.throws(() => parseIndividualFile(backup));
  assert.throws(() => parseCollectionFile(individual));
  assert.throws(() => parseIndividualFile('[]'));
  assert.throws(() => parseIndividualFile('{}'));
  assert.throws(() => parseIndividualFile('{"otherApplication":"foreign data"}'));
  assert.throws(() => parseIndividualFile('{"character":{"identity":{"characterName":["Kaela"]}},"life":{"level":{}}}'));
  const broken = JSON.parse(backup);
  broken.characters[local.activeCharacterId!].data.theme = {};
  assert.throws(() => parseCollectionFile(JSON.stringify(broken)));
  const restored = await changeCollection(() => parseCollectionFile(backup));
  const { routeAliases, ...restoredCollection } = restored;
  assert.deepEqual(restoredCollection, local);
  assert.deepEqual(new Set(Object.values(routeAliases!)), new Set(Object.keys(local.characters)));
});

test('merges an identical ID once, remaps differing sheets and retains the active character', () => {
  const existing = addCharacter(emptyCollection(), { nom_personnage: 'Kresk', theme: 'fighter' });
  const id = existing.activeCharacterId!;
  const incoming = saveCharacter(existing, existing.characters[id], { nom_personnage: 'Kresk', theme: 'wizard' });
  assert.equal(mergeCharacters(existing, existing), existing);
  const merged = mergeCharacters(existing, incoming);
  assert.equal(merged.activeCharacterId, id);
  assert.equal(Object.values(merged.characters).length, 2);
  assert.equal(merged.characters[id].data.theme, 'fighter');
  assert.equal(Object.values(merged.characters).find((entry) => entry.id !== id)!.data.theme, 'wizard');
  assert.equal(mergeCharacters(merged, incoming), merged);
});

test('concurrent changes retain different sheets and reject stale revisions and deleted IDs', async () => {
  const first = await changeCollection((collection) => addCharacter(collection, { nom_personnage: 'Premier' }));
  const one = first.characters[first.activeCharacterId!];
  const second = await changeCollection((collection) => addCharacter(collection, { nom_personnage: 'Deuxième' }));
  const two = second.characters[second.activeCharacterId!];
  await Promise.all([
    changeCollection((current) => saveCharacter(current, one, { notes: 'A' })),
    changeCollection((current) => saveCharacter(current, two, { notes: 'B' })),
  ]);
  const saved = readCollection(values.get(COLLECTION_KEY)!);
  assert.equal(saved.characters[one.id].data.notes, 'A');
  assert.equal(saved.characters[two.id].data.notes, 'B');
  await assert.rejects(changeCollection((current) => saveCharacter(current, one, {})), CollectionConflict);
  await changeCollection((current) => removeCharacter(current, two.id));
  await assert.rejects(changeCollection((current) => saveCharacter(current, saved.characters[two.id], {})), CollectionConflict);
  assert.equal((await initializeCollection()).characters[two.id], undefined);
});

test('keeps eight-character aliases distinct and reserves them after a deletion', async () => {
  const ids = [
    'abcdef01-2345-4000-8000-000000000001',
    'ABCDEF01-2345-4000-8000-000000000002',
    'abcdef01-2345-4000-8000-000000000003',
  ];
  const [first, second, third] = ids;
  const timestamp = '2026-12-08T12:00:00.000Z';
  const entry = (id: string) => ({
    id, data: {}, createdAt: timestamp, updatedAt: timestamp,
  });
  values.set(COLLECTION_KEY, JSON.stringify({
    ...emptyCollection(),
    activeCharacterId: first,
    characters: { [first]: entry(first), [second]: entry(second) },
  }));

  const initial = await initializeCollection();
  const aliases = Object.keys(initial.routeAliases!);
  assert.equal(aliases.length, 2);
  aliases.forEach((alias) => assert.match(alias, /^[0-9a-z]{8}$/));
  assert.equal(writes, 0);

  await changeCollection((current) => removeCharacter(current, first));
  const replaced = await changeCollection(() => ({
    ...emptyCollection(),
    activeCharacterId: third,
    characters: { [third]: entry(third) },
  }));
  assert.equal(replaced.routeAliases?.[aliases[0]], first);
  assert.equal(replaced.routeAliases?.[aliases[1]], second);
  assert.equal(Object.values(replaced.routeAliases!).includes(third), true);
  assert.deepEqual((await initializeCollection()).routeAliases, replaced.routeAliases);
});
