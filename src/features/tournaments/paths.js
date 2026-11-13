export const pathFor = (category, year) =>
  `#/tournaments/${category.id}${year ? `/${year}` : ""}`;
