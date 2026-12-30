/** The workshop of the portrait: its parts, its questions, and their answers. */
export async function openWorkshop(page) {
  await page.locator('.who-portrait').click();
  const workshop = page.getByRole('region', { name: 'Atelier d’avatar' });
  return {
    workshop,
    part: (name) => workshop.getByRole('radio', { name, exact: true }).check({ force: true }),
    /** One is open at a time. */
    ask: async (name) => {
      const question = workshop.getByRole('button', { name, expanded: false });
      if (await question.count()) await question.click();
    },
    pick: (question, answer) => workshop.getByRole('radiogroup', { name: question, exact: true }).getByRole('radio', { name: answer, exact: true }).check({ force: true }),
    paint: (question, color) => workshop.getByRole('group', { name: question }).getByRole('button', { name: color, exact: true }).click(),
  };
}
