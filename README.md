# Mafia Nights

A LAN-hosted web app for Iranian-style Mafia nights: the server runs on the laptop, phones and the shared
screen open it over the Wi-Fi. Nothing is loaded from the internet.

## Start

Needs Node 24 (`/opt/homebrew/opt/node@24/bin`).

```sh
npm install        # once
npm run start
```

The terminal then shows, in English (its lines live in `content/terminal.json`), three groups, each with its own
label, in this order:

1. The players' address, for example `http://192.168.2.100:8080/`, and its QR code. Phones on the same Wi-Fi open
   this address or scan the code. The number after the colon is the port (default `8080`; another one with
   `PORT=9090 npm run start`).
2. The shared screen's address, for example `http://192.168.2.100:8080/screen`. Open it on the laptop.
3. God's address, for example `http://192.168.2.100:8080/god`, the QR code for God's phone (scan it with the phone
   camera; it opens the God page and pairs the phone), and the same secret as a 6-digit code, to type on the God
   page instead of scanning. It works once.

In a short terminal window, scroll up to see the players' address. Show the terminal only to God: whoever scans God's
QR code first becomes God.

Keys in the terminal:

- `g`: prints a fresh God code, when no God phone is connected (for example God's phone died). If a God
  phone is still connected, approve the new phone from it instead.
- `Ctrl+C`: stops the server.

While the server runs, the laptop and its display do not go to sleep (`caffeinate`, macOS).

The pages are served from `dist/`: run `npm run build` once after `npm install`, and again after any change to the
code.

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

## Game night checklist

The day before:

- [ ] `npm install` and `npm run build` ran without errors on the laptop that hosts the night.
- [ ] `npm run netcheck` on the venue's Wi-Fi (or the hotspot) with two phones: both show the same timer.
- [ ] The laptop, God's phone and the players' phones are charged, or have a charger.

Before the guests come:

- [ ] `npm run start`; read the players', shared screen's and God's addresses and the 6-digit code in the terminal.
- [ ] Allow `node` in the macOS firewall if it asks (see above).
- [ ] The shared screen: open the shared screen's address from the terminal (it ends in `/screen`) on the laptop and make it full screen, or mirror the laptop to the TV.
- [ ] God's phone: scan God's QR code, the last one in the terminal (or open God's address and type the 6-digit code). A spare phone can be paired too, but it must be approved from the connected God phone.

When the guests arrive:

- [ ] Everyone is on the same Wi-Fi as the laptop. If phones cannot reach the address, use the hotspot fallback.
- [ ] Players scan the lobby QR code on the shared screen, or open the players' address, and choose or add their name.

During the game:

- [ ] If God's phone is lost, press `g` in the terminal for a fresh code.
- [ ] A phone that locks or loses the Wi-Fi reconnects by itself and shows the scene as it is now.
- [ ] If the server stops, run `npm run start` again: the game resumes where it was.

After the game:

- [ ] `Ctrl+C` stops the server. Finished games are kept in `data/history/`.

## Network check

```sh
npm run netcheck
```

Starts the server in network check mode: no game, only a demo timer that God can start, pause, resume and
extend, and a count of connected devices. Use it to test a new Wi-Fi before a game night: every phone and the
shared screen should show the same timer. `npm run start` runs the game itself.

## Remote review

```sh
npm run review          # all three themes, about 5 minutes; `npm run review -- b` films theme B only
```

Plays a whole game by itself in Chromium on this Mac and films four screens side by side (God's phone, two player
phones, the laptop), once in each of the three themes (B, A and C). The result is the folder `build/review/` and the zip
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
