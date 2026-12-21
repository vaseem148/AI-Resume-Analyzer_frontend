/** Stays the same while one goes from the list to a person and back. On until somebody switches it off. */
export const useBlind = () => useState("blind", () => true);
