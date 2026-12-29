import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import { afterLongRest, afterShortRest } from './rest';
import { classFeatureUsage } from '../../../shared/sheet/model/classFeatureUsage';

const deathSaves = {
  mort_succes_1: 'true',
  mort_succes_2: 'false',
  mort_succes_3: 'true',
  mort_echecs_1: 'true',
  mort_echecs_2: 'true',
  mort_echecs_3: 'false',
};

describe('rest', () => {
  test('should clear death saves and short-rest features when taking a short rest', () => {
    const data = {
      ...deathSaves,
      capacite_utilisee1: 'true',
      capacite1_repos_court: 'true',
      capacite_utilisee2: 'true',
      capacite2_repos_long: 'true',
      capacite_utilisee3: 'true',
      capacite3_repos_court: 'true',
      capacite3_innee: 'true',
      points_vie_temp: '4',
      emplacement_sort_1_1: 'true',
    };
    const rested = afterShortRest(data);

    for (const field of Object.keys(deathSaves)) assert.equal(field in rested, false);
    assert.equal(rested.capacite_utilisee1, undefined);
    assert.equal(rested.capacite_utilisee2, 'true');
    assert.equal(rested.capacite_utilisee3, 'true');
    assert.equal(rested.points_vie_temp, '4');
    assert.equal(rested.emplacement_sort_1_1, 'true');
    assert.equal(data.mort_succes_1, 'true');
  });

  test('should restore hit points and clear spent resources when taking a long rest', () => {
    const data = {
      ...deathSaves,
      points_vie_max: '42',
      points_vie_actuel: '8',
      points_vie_temp: '5',
      des_vie_max: '5',
      des_vie: '2',
      capacite_utilisee1: 'true',
      capacite1_repos_long: 'true',
      capacite_utilisee2: 'true',
      capacite2_repos_court: 'true',
      capacite_utilisee3: 'true',
      capacite3_repos_long: 'true',
      capacite3_innee: 'true',
      emplacement_sort_1_1: 'true',
      emplacement_sort_9_3: 'true',
    };
    const rested = afterLongRest(data);

    assert.equal(rested.points_vie_actuel, '42');
    assert.equal(rested.points_vie_temp, undefined);
    assert.equal(rested.des_vie, '5');
    assert.equal(rested.capacite_utilisee1, undefined);
    // a long rest includes the benefits of a short one
    assert.equal(rested.capacite_utilisee2, undefined);
    assert.equal(rested.capacite_utilisee3, 'true');
    assert.equal(rested.emplacement_sort_1_1, undefined);
    assert.equal(rested.emplacement_sort_9_3, undefined);
    for (const field of Object.keys(deathSaves)) assert.equal(field in rested, false);
  });

  test('recovers fixed quantities independently at each rest, up to the usage maximum', () => {
    const data = {
      capacite1_usages_max: '4',
      capacite1_usages_depenses: '3',
      capacite1_recup_court: 'partial',
      capacite1_recup_court_quantite: '2',
      capacite1_recup_long: 'partial',
      capacite1_recup_long_quantite: '1',
      capacite2_usages_max: '3',
      capacite2_usages_depenses: '2',
      capacite2_repos_court: 'true',
      capacite2_recup_long: 'none',
    };

    const afterShort = afterShortRest(data);
    const afterLong = afterLongRest(data);
    assert.equal(classFeatureUsage(afterShort, 0)!.remaining, 3);
    assert.equal(classFeatureUsage(afterShortRest(afterShort), 0)!.remaining, 4);
    assert.equal(classFeatureUsage(afterLong, 0)!.remaining, 2);
    assert.equal(classFeatureUsage(afterLong, 1)!.remaining, 1);
    assert.equal(classFeatureUsage(data, 0)!.remaining, 1);
  });
});
