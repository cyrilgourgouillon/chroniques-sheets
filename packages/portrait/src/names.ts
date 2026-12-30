export type Language = 'fr' | 'en';
export type Name = Readonly<Record<Language, string>>;

export interface Answer<Value extends string = string> {
  value: Value;
  label: Name;
  /** When it changes with the character. */
  feminine?: Name;
}

export const say = (fr: string, en: string): Name => ({ fr, en });
export const nameIn = (language: Language, { label, feminine }: Pick<Answer, 'label' | 'feminine'>, isFeminine = false) => ((isFeminine && feminine) || label)[language];
