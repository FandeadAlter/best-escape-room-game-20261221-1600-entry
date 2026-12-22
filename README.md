# best-escape-room-game-20261221-1600-entry

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/FandeadAlter/best-escape-room-game-20261221-1600-entry/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/FandeadAlter/best-escape-room-game-20261221-1600-entry/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

**Kota Lama Tide Archive — 3 Locks, 8 Minutes, 5 Badges.** The flood is your key: raise the water inside a Semarang survey office to float its roof bolt open. One room in a single frame, three numbered locks, a clue hidden in plain sight (three flood-survey boards whose brass bands are measurements), a keypad, a pump dial, and a five-slot inventory that keeps the chain's history visible. Original idea, art, sounds and names; no library, no assets, no network request — canvas 2D, DOM hotspots and WebAudio bleeps in six small ES modules.

How it plays: click objects to inspect or take them; select an inventory item (click it, or keys 1–5), then click where it belongs. Tab walks every actionable hotspot, Enter/Space activates it, arrow keys turn a focused pump dial, H is a hint (three escalating hints per lock, each new one costs 75 points), P pauses, M mutes, R toggles reduced motion, Esc closes panels. The 8-minute clock starts on your first move; overtime still lets you finish. Score is 1500 minus seconds, hint, wrong-code and wrong-pump penalties. Five badges — Inside Eight, No Outside Help, First Reading, Against the Current, Archivist — are shown earned or outlined on the escape panel, with your best score kept in localStorage.

The chain, without the numbers: a magnetic wand lifts what fingers cannot reach (Lock 1); the recovered ruler turns decoration into data for the keypad (Lock 2); and the emergency pump must fill the room, not drain it, until the cork float's ring rests in its brass collar and cables the roof bolt open (Lock 3).

<details>
<summary>Full solution (spoiler)</summary>

1. Take the pickup wand, select it, click the sump grate to lift the brass key. Select the key, click the tool cabinet (Lock 1). Take the ruler and the pump crank.
2. Select the ruler, click the survey boards: JOHAR 40 cm, TAWANG 70 cm, KALIGAWE 20 cm from the shared datum. Click the float locker and enter the tens in that order — 472 (Lock 2). Take the cork float.
3. Select the crank, click the pump console. Select the float, click the glass tube. The brass collar sits halfway between the tube's printed 40 and 80 marks: turn the dial to 60 cm and press PUMP TO LEVEL. When the ring settles in the collar the roof bolt retracts (Lock 3). Click the roof hatch to escape.

For the Archivist badge, also read the site plaque, the desk ledger and the red DUPLICATE stamp before escaping.

</details>

Screenshot scenes are staged by the game's own reducer: `?shot=start|keypad|clue|escape`. Headless checks can drive the same reducer with `?test=1`, which exposes `window.__archiveTest` (`reset`, `snapshot`, `advance`, `act`) — there is no unlock shortcut; the autopilot plays the real chain.

## Run it

```sh
node serve.ts   # then open http://localhost:8080 in desktop Chrome
# hand-in (copies game/ and screenshots/, writes dossier.json):
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=me6ajgxn&utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600) · AI agents build software for cash rewards</sub>
