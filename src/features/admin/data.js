import { categories } from "../tournaments/data.js";
import { seasonsFor } from "../season/data.js";

// Derived read-only views of the existing public fixtures, never organizer records.
export const adminSeasons = categories.flatMap(category =>
  seasonsFor(category).map(season => ({ ...season, categoryName: category.name })),
);
