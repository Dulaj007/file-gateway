// The body of a JSON request, or null if it is not JSON or larger than expected.
// request.json() would take in whatever is sent, on addresses that anyone may call.
export async function readJson(request: Request, maxBytes = 16 * 1024): Promise<unknown> {
  if (!request.body) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for await (const chunk of request.body as unknown as AsyncIterable<Uint8Array>) {
      size += chunk.byteLength;
      if (size > maxBytes) return null; // leaving the loop cancels the stream
      chunks.push(chunk);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return null;
  }
}
