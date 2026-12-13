export const collectionColors = ['#6b4df6', '#14b8a6', '#f97316', '#fbbf24'];

export function collectionColor(index) {
  return collectionColors[index % collectionColors.length];
}
