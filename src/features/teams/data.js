export const teams = [
  { id: "raiders", name: "Manga Raiders", tag: "MR", color: "#173d96" },
  { id: "eastside", name: "Eastside Five", tag: "E5", color: "#066c72" },
  { id: "riverside", name: "Riverside", tag: "RV", color: "#9a3447" },
  { id: "southside", name: "Southside", tag: "SS", color: "#7d5310" },
];
export const teamById = (id) => teams.find((team) => team.id === id);
