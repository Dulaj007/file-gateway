import { getSettings } from "@/lib/settings";

// Caddy asks here before it gets a certificate for a name it has not seen yet (see
// Caddyfile). Without this question, anyone who points a domain at the server could
// make it request certificates until the authority refuses more of them.
export async function GET(request: Request) {
  const domain = new URL(request.url).searchParams.get("domain")?.toLowerCase();
  const settings = await getSettings();
  const own = [
    settings.mainDomain,
    settings.article1Domain,
    settings.article2Domain,
    settings.middleDomain,
    settings.displayDomain,
  ];
  return new Response(null, { status: domain && own.includes(domain) ? 200 : 404 });
}
