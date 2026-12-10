export const readRollExpressions = (data: Record<string, unknown>, field: string): string[] => {
  const value = data[field];
  return Array.isArray(value) ? value.filter((expression): expression is string => typeof expression === 'string') : [];
};
