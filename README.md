# Mafia Nights

A LAN-hosted web app for Iranian-style Mafia nights: the server runs on the laptop, phones and the shared
screen open it over the Wi-Fi. Nothing is loaded from the internet.

## Start

Needs Node 24 (`/opt/homebrew/opt/node@24/bin`).

```sh
npm install        # once
npm run start
```

The terminal then shows, in English (its lines live in `content/terminal.json`), each on its own line:

1. The game address, for example `http://192.168.2.100:8080/`. Phones on the same Wi-Fi open this address.
   The number after the colon is the port (default `8080`; another one with `PORT=9090 npm run start`).
2. A QR code for God's phone. Scan it with the phone camera; it opens the God page and pairs the phone.
3. The same secret as a 6-digit code, to type on the God page instead of scanning. It works once.

Keys in the terminal:

- `g`: prints a fresh God code, when no God phone is connected (for example God's phone died). If a God
  phone is still connected, approve the new phone from it instead.
- `Ctrl+C`: stops the server.

While the server runs, the laptop and its display do not go to sleep (`caffeinate`, macOS).

Until the screens are built (step S2), the server answers pages with an empty 404 and says so in the
terminal; `npm run build` will build them.

Where the server keeps its files: `data/` (change with `DATA_DIR=...`). Pages are served from `dist/`
(change with `DIST_DIR=...`).

## macOS firewall

If phones cannot open the address, the macOS firewall may be blocking Node:

1. System Settings > Network > Firewall.
2. If the firewall is on: Options... > add or find `node` > "Allow incoming connections".
3. Or answer "Allow" when macOS asks whether `node` may accept incoming connections the first time the server
   starts.

## Hotspot fallback

Some routers block phones from talking to each other or to the laptop (client isolation, common on guest
networks). If phones cannot reach the address even with the firewall open:

1. Turn on the personal hotspot on one phone.
2. Join the laptop and every other phone to that hotspot.
3. Restart the server (`Ctrl+C`, then `npm run start`) and use the new address it prints.

## Network check

```sh
npm run netcheck
```

Starts the server in network check mode: no game, only a demo timer that God can start, pause, resume and
extend, and a count of connected devices. Use it to test a new Wi-Fi before a game night: every phone and the
shared screen should show the same timer. Until the game itself is built, `npm run start` runs this mode too.

## Remote review

```sh
npm run review          # both themes, about 12 minutes; `npm run review -- b` films theme B only
```

Plays a whole game by itself in Chromium on this Mac and films four screens side by side (God's phone, two player
phones, the laptop), once in theme B and once in theme A. The result is the folder `build/review/` and the zip
`build/mafia-review.zip`. Unzip it and open `index.html` in a browser on a computer: no internet and no server are
needed. Each stage has stills, a "play from here" button, a tick and a note box; the export button gives the notes as
text to send back. It does not replace the practice night with real phones (real Wi-Fi, buzz, phone clocks).

## Development

```sh
npm run typecheck
npm run lint
npm test             # writes reports/vitest.xml
scripts/verify.sh S1 # the step's checks
```
