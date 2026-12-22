# S28 build notes

## Built
- `content/terminal.json`, `src/server/terminal.ts`: `address` reworded; new keys `playersQr`, `screenAddress`, `godAddress`.
- `src/server/app.ts`: `printQr` helper; terminal block prints players, shared screen, God groups, an empty line before each. `printPairing` and `g` unchanged.
- `tests/protocol/terminal.test.ts`: four new [D8] tests; the key-list test gains the three keys (no line removed).
- `README.md`: Start section, two sentences, four checklist lines.
- `scripts/checks/S28.sh`: checks 1 to 5 of the plan. Run on its own: all ok. `scripts/verify.sh` not run, as told.

## Deviations
None. Note: the QR renderer leaves one blank-looking (colour-code only) row at the end of each QR code, so the real
terminal shows two empty lines before the shared screen group (one is that QR row). Tests and the plan's filter are
unchanged; this row existed before for God's code too.

## Red first
`plans/S28/tests-red.txt`: tests 1 to 3 and the key-list test failed (old label, missing lines, missing keys). Test 4
(g key) passed before the change, as the plan says: it pins existing behaviour.

## Test results after the change
```
 ✓ tests/protocol/terminal.test.ts (7 tests) 27ms
      Tests  7 passed (7)
```

Whole tests/protocol: 97 passed. typecheck and lint: clean.

## Real output (stopped by SIGTERM after 3 s; port 18080, temporary DATA_DIR)
```
=== npm run start
Game server started.

Players' address; open this on the phones:
http://192.168.2.100:18080/
Or scan this code with a player's phone:
 ▄▄▄▄▄▄▄ ▄ ▄ ▄  ▄  ▄▄▄▄▄▄▄ 
 █ ▄▄▄ █  ▄▀█▄▀▄▀▀ █ ▄▄▄ █ 
 █ ███ █ █▄▀▀ ▀▄▀▀ █ ███ █ 
 █▄▄▄▄▄█ █ ▄▀▄▀▄ ▄ █▄▄▄▄▄█ 
 ▄   ▄ ▄▄█ ▀▀ ▄█▀▀▄▄▄▄▄  ▄ 
 █▀██▀▀▄ ██▀▀▀▀█ █▀█ ██▄▀  
 ███ ▀ ▄▀▄▄▄ ▀▀███ ▀█▄▄██▄ 
 ▀▀ ███▄ ▄▀▄▄██▀ ▀█ ▀█▄▄▀  
 ▄▄▀ ▄ ▄▀ ██▀▄▀▄██▄▄▄▄▀█▀  
 ▄▄▄▄▄▄▄ ██▄  ▀ ▄█ ▄ █▄▄   
 █ ▄▄▄ █ ▄ ▄▄▀▄▄▄█▄▄▄██▄█▄ 
 █ ███ █  ██▄█▄█ ▀  ▄▄▀▀▄▀ 
 █▄▄▄▄▄█ ▄▀▀▀▄█ █ █▄▀█ ▄█▄ 
▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀


Shared screen's address; open this on the laptop:
http://192.168.2.100:18080/screen

God's address; open this on God's phone:
http://192.168.2.100:18080/god
God, scan this code with your phone camera:
 ▄▄▄▄▄▄▄ ▄▄▄▄▄  ▄▄▄▄   ▄▄▄▄▄▄▄ 
 █ ▄▄▄ █ ▀▀█▀▀▄▀█▀▀▄▄█ █ ▄▄▄ █ 
 █ ███ █ ▀▄█  ▄▄▀▄█ ▄█ █ ███ █ 
 █▄▄▄▄▄█ ▄ ▄ █ █▀▄▀█ ▄ █▄▄▄▄▄█ 
 ▄ ▄▄ ▄▄▄▀▄▄█▀███▄███▀ ▄  ▄ ▄▄ 
  █ ▄▀▄▄ ▀▀▀ ▄ ▄▄█▀██ ██▀▀ ▄▄▀ 
 █▀▄  █▄▀   █ ▀▀ █▄▀▀▀ ▄▄▄▀▄ ▀ 
 ▀ ██▄ ▄▄▄ █▄▄▀▄ ▄▀▄▄█  █▀▄▀██ 
 ▀▀▄▀▀▀▄ ▀  ▀█▀ ▀▄ ▀▄█▄▄ █▄▀█  
 ▄▀█▄▀▀▄▀▀▀▀██▀ ▄█▄▄ ▄██▄▀▄█▀  
  ▄▀█▀ ▄▀ █▀██▄ ▄▀██ ▄▄▄▄██▄   
 ▄▄▄▄▄▄▄ █▄  ▄█▀  ▄ ██ ▄ ██ █▀ 
 █ ▄▄▄ █ ▀▄▄█  ▄██▄ ██▄▄▄█▄█ ▀ 
 █ ███ █ █  █ ▀▀▀▀▀ ▀ ▀█▄ ▄█ ▄ 
 █▄▄▄▄▄█ ▄▄█▀█▄██  ▄ ▄▀    ▄█  
▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀

Or type this 6-digit code on the God page:
491799
This code works only once.
If God's phone is lost, press g for a new code.
To stop the server, press Ctrl+C.
While the server runs, the laptop and its display will not sleep.
Server stopped. Good night!
=== npm run netcheck
Game server started.
Network check mode: a demo timer only, no game.

Players' address; open this on the phones:
http://192.168.2.100:18080/
Or scan this code with a player's phone:
 ▄▄▄▄▄▄▄ ▄ ▄ ▄  ▄  ▄▄▄▄▄▄▄ 
 █ ▄▄▄ █  ▄▀█▄▀▄▀▀ █ ▄▄▄ █ 
 █ ███ █ █▄▀▀ ▀▄▀▀ █ ███ █ 
 █▄▄▄▄▄█ █ ▄▀▄▀▄ ▄ █▄▄▄▄▄█ 
 ▄   ▄ ▄▄█ ▀▀ ▄█▀▀▄▄▄▄▄  ▄ 
 █▀██▀▀▄ ██▀▀▀▀█ █▀█ ██▄▀  
 ███ ▀ ▄▀▄▄▄ ▀▀███ ▀█▄▄██▄ 
 ▀▀ ███▄ ▄▀▄▄██▀ ▀█ ▀█▄▄▀  
 ▄▄▀ ▄ ▄▀ ██▀▄▀▄██▄▄▄▄▀█▀  
 ▄▄▄▄▄▄▄ ██▄  ▀ ▄█ ▄ █▄▄   
 █ ▄▄▄ █ ▄ ▄▄▀▄▄▄█▄▄▄██▄█▄ 
 █ ███ █  ██▄█▄█ ▀  ▄▄▀▀▄▀ 
 █▄▄▄▄▄█ ▄▀▀▀▄█ █ █▄▀█ ▄█▄ 
▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀


Shared screen's address; open this on the laptop:
http://192.168.2.100:18080/screen

God's address; open this on God's phone:
http://192.168.2.100:18080/god
God, scan this code with your phone camera:
 ▄▄▄▄▄▄▄ ▄   ▄▄▄▄▄ ▄▄▄ ▄▄▄▄▄▄▄ 
 █ ▄▄▄ █ ▄▄▀▄ ▄▄▀ ▄ ▄  █ ▄▄▄ █ 
 █ ███ █  █▄▀▄ ▄▀▀██ █ █ ███ █ 
 █▄▄▄▄▄█ █ ▄ ▄▀█ ▄▀█▀▄ █▄▄▄▄▄█ 
 ▄ ▄   ▄▄ ▀ █ █  ▄ ▀█▄  ▄  ▄ ▄ 
  ▄▄▀██▄▀█▄█  ▄▄▄ ▀ ▀  ▀▀▄▄▄▀█ 
   ▀▄ ▀▄█▄▄█ ▄▄█▀  ▀▄█ ▀ ▄▄  ▄ 
 █▄█▄█▀▄▄ ▀▀██▀▀▄▄▄ ▄ ▄  █▄▄▀█ 
 █▀▀ ██▄▄  ▄  █ ▄  ▄ █▀    ▀ ▄ 
 ▄█▀██▄▄  █ ██▄▄▄  ▄█ █  ▀▀▀▀█ 
 ▄▄█▄▀▀▄▀█   █▄█ ▀ ▀ █▄▄███▀▄  
 ▄▄▄▄▄▄▄ ██▀█ ▀▀█▄▄█▀█ ▄ █▀  █ 
 █ ▄▄▄ █  █▀███ █    █▄▄▄█▀▀ ▄ 
 █ ███ █ ▄█▄   ▄█▀▄▄▀███▀▄▄ ▄▄ 
 █▄▄▄▄▄█ ▄▄ ██▀▀ ▄ ▀▄▄▄▄ █▄▄ ▄ 
▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀

Or type this 6-digit code on the God page:
776506
This code works only once.
If God's phone is lost, press g for a new code.
To stop the server, press Ctrl+C.
While the server runs, the laptop and its display will not sleep.
Server stopped. Good night!
```
