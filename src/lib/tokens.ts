import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { z } from "zod";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

const secret = new TextEncoder().encode(requireEnv("TOKEN_SECRET"));

// Handed out when a start page opens. `at` is the server's own clock, so the
// first timer can be checked before a session exists.
const startTicketSchema = z.object({ slug: z.string(), at: z.number().int().positive() });
export type StartTicketPayload = z.infer<typeof startTicketSchema>;

const stepTokenSchema = z.object({
  sid: z.string(),
  step: z.number().int().positive(),
  nonce: z.string(),
});
export type StepTokenPayload = z.infer<typeof stepTokenSchema>;

const downloadTokenSchema = z.object({ sid: z.string(), fileId: z.string() });
export type DownloadTokenPayload = z.infer<typeof downloadTokenSchema>;

const START_TICKET_TTL = "1h";
const STEP_TOKEN_TTL = "20m";

// Long enough to finish or resume a large file at the default speed limit. The
// token alone is not enough: see redeemDownloadToken in flow.ts.
export const DOWNLOAD_TOKEN_TTL_MS = 6 * 60 * 60 * 1000;

function sign(payload: JWTPayload, ttl: string | Date): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(ttl)
    .sign(secret);
}

// Null for every kind of failure (bad signature, expired, wrong shape), so no
// caller can tell a visitor which check it was.
async function verify<T>(token: string, schema: z.ZodType<T>): Promise<T | null> {
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
    return schema.parse(payload);
  } catch {
    return null;
  }
}

export const signStartTicket = (payload: StartTicketPayload) => sign(payload, START_TICKET_TTL);
export const verifyStartTicket = (token: string) => verify(token, startTicketSchema);

export const signStepToken = (payload: StepTokenPayload) => sign(payload, STEP_TOKEN_TTL);
export const verifyStepToken = (token: string) => verify(token, stepTokenSchema);

export const signDownloadToken = (payload: DownloadTokenPayload) =>
  sign(payload, new Date(Date.now() + DOWNLOAD_TOKEN_TTL_MS));
export const verifyDownloadToken = (token: string) => verify(token, downloadTokenSchema);
