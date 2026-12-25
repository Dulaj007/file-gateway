const MIN_LENGTH = 32;

// Read when it is needed, not when the file is loaded: a build needs no secrets.
// The "..." from .env.example, or any other short value, would let anyone sign
// their own tokens, so it is not accepted.
export function readSecret(name: "SESSION_SECRET" | "TOKEN_SECRET"): string {
  const value = process.env[name] ?? "";
  if (value.length < MIN_LENGTH) {
    throw new Error(
      `${name} is ${value ? "too short" : "missing"}. Create one with: openssl rand -base64 48`
    );
  }
  return value;
}

// Called when the server starts, so a mistake shows up there and not with the
// first visitor.
export function checkEnvironment() {
  readSecret("SESSION_SECRET");
  readSecret("TOKEN_SECRET");
}
