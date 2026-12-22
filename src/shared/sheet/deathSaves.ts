import { range } from '../utils/range';

export const DEATH_SAVE_BOXES = 3;
export const DEATH_SAVE_SUCCESS = 'mort_succes';
export const DEATH_SAVE_FAILURE = 'mort_echecs';

export const deathSaveBoxes = (group: string) => range(DEATH_SAVE_BOXES).map((index) => `${group}_${index + 1}`);

export const DEATH_SAVE_FIELDS = [...deathSaveBoxes(DEATH_SAVE_SUCCESS), ...deathSaveBoxes(DEATH_SAVE_FAILURE)];
