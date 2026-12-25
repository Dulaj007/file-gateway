// Uploads a file to a running installation, takes the whole way to it, and compares
// what comes out at the end. Needs articles on both sites.
//   node tests/smoke.mjs https main.example.test one.example.test two.example.test [port]
// The names do not have to exist: every request goes to this computer.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import http from "node:http";
import https from "node:https";

const [protocol, main, one, two, port = protocol === "https" ? 443 : 80] = process.argv.slice(2);

function call(url, { body, headers = {}, method = body ? "POST" : "GET" } = {}) {
  const { hostname, host, pathname, search } = new URL(url);
  return new Promise((resolve, reject) => {
    (protocol === "https" ? https : http)
      .request(
        {
          host: "127.0.0.1",
          port,
          method,
          path: pathname + search,
          headers: { host, ...headers },
          servername: hostname,
          rejectUnauthorized: false, // a test installation signs its own certificates
        },
        (response) => {
          const chunks = [];
          response.on("data", (chunk) => chunks.push(chunk));
          response.on("error", reject);
          response.on("end", () => {
            const data = Buffer.concat(chunks);
            resolve({ status: response.statusCode, headers: response.headers, data });
          });
        }
      )
      .on("error", reject)
      .end(body);
  });
}

async function post(host, path, body) {
  const headers = { "content-type": "application/json" };
  const answer = await call(`${protocol}://${host}${path}`, {
    body: JSON.stringify(body),
    headers,
  });
  const json = JSON.parse(answer.data);
  assert.equal(answer.status, 200, `${path}: ${answer.status} ${json.error}`);
  return json;
}

const wait = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000 + 100));
const tokenOf = (url) => new URL(url).searchParams.get("g");

// A small file would not show it if something on the way cuts off large requests.
const content = Buffer.concat([
  Buffer.from("504b030414000000", "hex"),
  randomBytes(24 * 1024 * 1024),
]);
const boundary = "smoke-test";
const upload = await call(`${protocol}://${main}/api/upload`, {
  headers: { "content-type": `multipart/form-data; boundary=${boundary}` },
  body: Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="smoke test.zip"\r\n\r\n`
    ),
    content,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]),
});
assert.equal(upload.status, 200, upload.data.toString());
const { slug, displayLink } = JSON.parse(upload.data);
console.log("uploaded", displayLink);

const start = await call(`${protocol}://${main}/d/${slug}`);
assert.equal(start.status, 200);
assert.match(start.data.toString(), /smoke test\.zip/);

const ticket = await post(main, "/api/flow/ticket", { publicSlug: slug });
await wait(ticket.timerSeconds);
let step = await post(main, "/api/flow/start", { publicSlug: slug, ticket: ticket.ticket });
for (const site of [one, two]) {
  assert.equal(new URL(step.nextUrl).host, site);
  assert.equal((await call(step.nextUrl)).status, 200);
  const gate = await post(site, "/api/gate/check", { token: tokenOf(step.nextUrl) });
  await wait(gate.timerSeconds);
  step = await post(site, "/api/gate/continue", { token: tokenOf(step.nextUrl) });
  console.log("passed", site);
}
const final = await call(step.nextUrl);
assert.match(final.data.toString(), /Download/);
const seconds = Number(process.env.FINAL_SECONDS ?? 5);
await wait(seconds);
const { downloadUrl } = await post(main, "/api/flow/complete", { token: tokenOf(step.nextUrl) });

const download = await call(downloadUrl);
assert.equal(download.status, 200);
assert.ok(download.data.equals(content), "the download differs from the upload");
console.log("downloaded", download.data.length, "bytes, the same as uploaded");
