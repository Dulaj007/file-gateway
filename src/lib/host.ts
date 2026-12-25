// Turns what someone types or pastes ("https://Files.example.com/") into the form
// a browser sends in its Host header ("files.example.com"). An empty input stays
// empty, null means that it is no address.
export function parseHost(input: string): string | null {
  const text = input.trim();
  if (!text) return "";
  const bare = text.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
  if (!/^[^\s/?#@\\]+$/.test(bare)) return null;
  try {
    return new URL(`http://${bare}`).host || null;
  } catch {
    return null;
  }
}
