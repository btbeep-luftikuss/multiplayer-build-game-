# Claw Inc.: the store page

Everything to paste into a game platform's page, written for itch.io. The pictures are in this folder, and all of them come from the game itself (`node scripts/store-art.cjs` retakes them).

## Upload steps (itch.io)

1. **Check the phones' page first.** Open <https://btbeep-luftikuss.github.io/multiplayer-build-game-/>. The game has to load there: the QR code in the uploaded game sends phones to it. If it doesn't, turn on GitHub Pages (README, "Putting it online").
2. Run `npm install`, then `npm run package`. The upload is `dist/claw-inc-1.0.0-web.zip`.
3. On itch.io: **Upload new project**. Kind of project: **HTML**.
4. Upload the zip and tick **This file will be played in the browser**.
5. Embed options: **1280 × 720**, with the **fullscreen button** on. Leave "Automatically start on page load" off: the click that starts the game also lets it play sound. Leave "Mobile friendly" off: phones join with the QR code.
6. Cover: `cover-1260x1000.png` (or `cover-630x500.png` if it wants the exact size). Screenshots: `screenshot-1` to `screenshot-8`, in that order.
7. Paste the text below. Answer the **generative AI** question truthfully: the code was written with Claude, and the scenery pictures were rendered with AssetForge scripts.
8. Save as a **draft**, open it, and join with a real phone on mobile data (not only on your Wi-Fi). Then make it public.

For every update: upload the new zip **and** push the same version to GitHub Pages, since phones use that copy.

## Title

Claw Inc.

## Short description

You order it. We stack it. Build one wobbly tower together with swinging claws: the TV is the game, your phones are the controllers.

## Description

**You order it. We stack it. Claw Inc. delivers towers anywhere, no matter what!**

A mad scientist builder has founded a new company, and its success is in your hands. A customer calls, two helicopters fly in the bar with the claws, and trucks bring the pieces. Now your crew has to finish the tower before time runs out.

Claw Inc. is a couch party game for 1 to 8 players. Everyone gets a claw on a rope and a truck full of blocks, and you all build the same tower. Get it over the finish line before the time runs out, then take your hands off: if it still stands after five seconds, you win.

Put the game on a TV or a laptop and scan the code with your phones. There's no app and no account.

- **Free Play**: one tower, everyone together. Pick the time, the height and the power-ups.
- **Tie it together**: a stack of blocks isn't a tower. Lay beams and planks across to tie every floor, or it doesn't count.
- **Fits your crew**: from 1 to 8 players, each level sets its height, its floors and its hazards to match.
- **21 levels**: wind, jelly ground, magnets, rising lava, ice, earthquakes, meteors, a bottomless gap, mixed-up controls and lights out. Each one is built somewhere else: at a funfair, on the moon, by the sea, on a volcano, in candy land… Then the Endless Remix.
- **VS**: two or three teams build side by side from one pile of random pieces. Then come the cannons.
- **Real physics**: every block has weight, grip and balance. Two claws can lift a heavy one together.
- **Power-ups**: sticky goo, magnets, balloons, rope and the Super Claw.
- **Short cut scenes**: the boss of Claw Inc. briefs you on each new job, and flies in to see how it went. Any button skips them.
- **Record builds**: your fastest tower for every level, kept just as it stood.

No phone at hand? One player can use the keyboard, so you can also play alone.

## How to play

1. **Join**: scan the QR code with your phone.
2. **Pick a piece**: tap it on your phone and it lands on your truck.
3. **Grab it**: drag the pad to move and lower your claw, then press GRAB. Or press DROP: the claw lowers and grabs by itself.
4. **Tie the floors**: lay a long piece across two others below each floor line. A column alone doesn't count.
5. **Build up**: get the tower over the finish line and hold still for five seconds.

| On the keyboard | |
|---|---|
| Arrow keys or WASD | move the claw, lower and lift it |
| Space | grab, let go |
| X | drop: lower and grab (or let go) by itself |
| Q, E | turn the new piece on your truck |
| 1 to 9 | take a piece |
| Esc | menu and pause |

## Good to know

- **Flashing lights**: "Lights Out" (level 18) and "Grand Finale" (level 20) have lightning flashes, and so can the Endless Remix.
- **You need the internet** for phones to find the game. They connect through PeerJS's free public server, and through free public MQTT servers when that doesn't work. After that they usually talk to each other directly.
- **Privacy**: no accounts, adverts or tracking. Player names go only to the game you join; if the backup route is used, they pass through a public server where others could in theory see them, so a nickname is best. Settings, progress and records stay in the browser of the screen the game runs on.
- VS needs 2, 3, 4 or 6 players.
- Slow computer? Settings, Graphics: Low.

## Details

- **Genre**: Puzzle (or Action)
- **Tags**: party-game, local-multiplayer, co-op, couch-co-op, physics, building, casual, funny, phone-controller, 3d
- **Players**: 1–8 on the same screen; co-op and versus
- **Inputs**: smartphone, keyboard, mouse, touchscreen
- **Average session**: a few minutes to half an hour
- **Language**: English
- **Made with**: three.js, planck.js, PeerJS

## Credits

Libraries and fonts, with their licences, are listed in the game under Settings, "Credits and licences" (`licenses.txt` in the zip).
