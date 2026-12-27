export const countryRowId = (countryId: number) => `country-row-${countryId}`;

/** Bring a country's row into view, with its type picker ready to change. */
export function focusCountryRow(countryId: number): void {
  const row = document.getElementById(countryRowId(countryId));
  row?.scrollIntoView({ block: 'center' });
  row?.querySelector('select')?.focus({ preventScroll: true });
}
