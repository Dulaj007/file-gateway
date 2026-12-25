import argon2 from "argon2";

export const MIN_PASSWORD_LENGTH = 10;

// A real hash that no password matches. Checking against it takes as long as
// checking a real account, so the time of an answer does not tell whether a
// username exists.
const DUMMY_HASH =
  "$argon2id$v=19$m=65536,p=4,t=3$kSoeGpcprgRkMHVClcXuVg$Lhma/Q2gWhnpFQ6fV10C8UsFxquUTULqgXlj8FZrnlw";

export const hashPassword = (password: string) => argon2.hash(password);

export async function verifyPassword(hash: string | undefined, password: string): Promise<boolean> {
  const matches = await argon2.verify(hash ?? DUMMY_HASH, password).catch(() => false);
  return matches && hash !== undefined;
}
