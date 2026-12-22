/** A new preview token always requires a fresh confirmation tick. */
export function confirmClearInvalidAfterPreview(
  previousToken: string | null,
  nextToken: string | null,
  confirmed: boolean,
): boolean {
  if (!nextToken || previousToken !== nextToken) return false;
  return confirmed;
}
