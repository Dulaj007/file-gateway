# File Gateway

Hand in a file, get a link. A small file host for your own server, where the way to a download can lead over your own blogs.

[![CI](https://github.com/Dulaj007/file-gateway/actions/workflows/ci.yml/badge.svg)](https://github.com/Dulaj007/file-gateway/actions/workflows/ci.yml)

![The start page: a yellow ticket to drop files on, and below it the tickets of two uploaded files with link and QR code](docs/upload.webp)

Visitors upload pictures, videos and zip archives without an account. Whoever opens the link gets a ticket and carries it over one or two articles to the download, with a short wait at each stop:

![Four pages on a phone: the start of the way, an article, the ticket below the article, and the download](docs/way.webp)

It is one Next.js app with one SQLite database. The same app answers on every domain and decides by the name whether to show the file host, a blog, or a short link.

## What it can do

**For people who upload**

- Several files at once by drag and drop or file dialog, with progress, cancel and retry
- A link and a QR code for each file. The browser remembers the tickets, so files can be deleted again later.
- The uploader chooses how long a file is kept, up to the limit you set

**For people who download**

- A broken-off download goes on where it stopped, and a checksum shows whether the file is complete
- A form to report a file that should not be there
- Works on a phone and with the keyboard, in light and dark

**For you**

![The dashboard in dark colours: uploads and downloads of the last 30 days, space in use, most downloaded files](docs/overview.webp)

- A dashboard at an address only you know: figures, files, reports, articles, activity
- Name, colour, limits, waiting times and domains are changed there while the site is running
- An editor for the articles with a preview next to it
- Expired files, old log entries and IP addresses are erased on their own

<details>
<summary>The list of files</summary>

![The list of files with search, filters, and buttons to copy the link, download, switch off and delete](docs/files.webp)

</details>

## Try it

You need Node.js 22.12 or newer.

```bash
git clone https://github.com/Dulaj007/file-gateway.git
cd file-gateway
npm install
cp .env.example .env.local
```

Fill in the first part of `.env.local`. For a try at home, set the domains to `main.localhost:3000`, `one.localhost:3000` and `two.localhost:3000`: browsers send these names to your own computer. Then:

```bash
npm run db:migrate
npm run db:seed            # creates the account for the dashboard
npm run db:seed-articles   # two sample articles for each blog
npm run dev
```

Open <http://main.localhost:3000>. The dashboard is at `/<ADMIN_SECRET_PATH>/login`.

## Put it on a server

Point the main domain and the two article domains at the server. Then choose one of the two ways.

### With Docker

```bash
cp .env.example .env       # fill in the secrets, the account and the domains
docker compose up -d --build
docker compose exec app node_modules/.bin/tsx scripts/seed-articles.ts   # if you want the samples
```

This starts the app and [Caddy](https://caddyserver.com), which gets the certificates. Caddy asks the app which domains belong to it, so a domain you enter in the dashboard later works without touching the server.

### Without Docker

```bash
npm ci
cp .env.example .env.local # fill it in
npm run db:migrate && npm run db:seed && npm run build
```

[deploy/file-gateway.service](deploy/file-gateway.service) keeps it running with systemd, and the [Caddyfile](Caddyfile) works as it is with a Caddy on the same machine.

### Behind something else

The app needs the original `Host` header and `X-Forwarded-For`, and the proxy must let large requests through (`client_max_body_size` in nginx). If more than one proxy stands in front of it, set `TRUSTED_PROXIES`. Otherwise all visitors share one address and one daily limit.

### Backup

```bash
npm run backup -- /mnt/backup/file-gateway
```

It can run while the site is in use. The folder then holds the last 14 states of the database and a copy of the uploads. Files that were deleted on the site are deleted from the copy as well. Once a night, as a cron job:

```cron
0 3 * * *  cd /srv/file-gateway && npm run --silent backup -- /mnt/backup/file-gateway
0 3 * * *  cd /srv/file-gateway && docker compose exec -T app node_modules/.bin/tsx scripts/backup.ts
```

The second line is for Docker and writes to `/data/backups` in the volume. To restore, stop the app, put one of the `database-….db` files where `DATABASE_URL` points, copy `uploads` back, and start it again.

### Update

Make a backup, `git pull`, then `docker compose up -d --build`, or `npm ci && npm run db:migrate && npm run build` and a restart.

Coming from version 1: the links you have shared stay valid. You have to sign in again, `SESSION_SECRET` and `TOKEN_SECRET` need at least 32 characters, and downloads that are under way during the update have to be started again.

## Settings

Everything in `.env` is explained in [.env.example](.env.example). The domains, the account and the path of the dashboard are only read when the app starts for the first time. After that, the dashboard is the place to change them.

| Domain       | What it shows                                                              |
| ------------ | -------------------------------------------------------------------------- |
| Main         | Uploads, the start and the end of the way, the dashboard                   |
| Article site | A blog with its own name. The ticket only shows up for someone on the way. |
| Gateway      | Optional. Start and end of the way, in place of the main domain            |
| Short links  | Optional. `go.example.com/abc123` leads to the file                        |

An article site without a domain or without an article is skipped, and the overview of the dashboard tells you so.

## How the way is protected

The waiting time is checked by the server, not only shown by the page.

1. The start page hands out a signed ticket with the time in it. It is refused if it comes back too early.
2. Every stop gives out a token for the next one. It works once, for this file and this visit.
3. The last stop gives out the link to the file. It can be used for six hours, but only from the address that asked for it, so a download can be resumed but not passed on.

Uploads are checked by their content and not by their name, counted per visitor and day in one transaction with the free space, and always sent out as a download with a fixed type. The dashboard has CSRF protection, a limit on failed sign-ins, and a new password signs out every other device. The pages use a content policy without inline scripts.

An IP address counts as personal data. It is erased after the time you set, and the privacy page of the site names that time.

<details>
<summary>Running an article or gateway site as a separate project</summary>

Set its domain in the dashboard. Browsers on exactly these domains may then call the API of the main domain. All calls are `POST` with JSON.

| Call                 | From    | Send                 | Get                                                                                |
| -------------------- | ------- | -------------------- | ---------------------------------------------------------------------------------- |
| `/api/flow/ticket`   | Gateway | `publicSlug`         | `ticket`, `timerSeconds`, `file`                                                   |
| `/api/flow/start`    | Gateway | `publicSlug, ticket` | `nextUrl`                                                                          |
| `/api/gate/check`    | Article | `token` (`g` in URL) | `show`, and if it is true: `timerSeconds`, `totalSeconds`, `step`, `steps`, `file` |
| `/api/gate/continue` | Article | `token`              | `nextUrl`                                                                          |
| `/api/flow/complete` | Gateway | `token` (`g` in URL) | `downloadUrl`                                                                      |

An answer that says no has an `error` for the visitor. With status 425 it also has `waitSeconds`, and `restartUrl` leads back to the start.

</details>

## Working on it

| Command                     | What it does                                                |
| --------------------------- | ----------------------------------------------------------- |
| `npm run dev`               | Development server                                          |
| `npm test`                  | Tests, each file with a real database of its own            |
| `npm run lint`, `typecheck` | ESLint, TypeScript                                          |
| `npm run format`            | Prettier                                                    |
| `npm run cleanup`           | Deletes what has expired. The app does it every 15 minutes. |
| `npx prisma migrate dev`    | New migration after a change of the schema                  |

```
src/proxy.ts          which site a domain shows, content policy
src/app/(main)        uploads, start and end of the way, legal pages
src/app/(article)     the article sites
src/app/[secret]      the dashboard and its API
src/app/api           uploads, the way, the file itself
src/lib               everything that does not draw: flow, uploads, storage, sessions
prisma                database schema and migrations
```

GitHub Actions checks every pull request. It also builds the image, starts it behind Caddy, and sends a 24 MB file through the whole way ([tests/smoke.mjs](tests/smoke.mjs)).

Built with Next.js 16, React 19, Prisma 7 on SQLite, Tailwind CSS 4 and Zod. The first plan of the project is in [file-gateway-SDD.md](file-gateway-SDD.md).
