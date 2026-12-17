/** Escape %, _ and \ so user input is matched literally inside ILIKE patterns. */
export const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);
