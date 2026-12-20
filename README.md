# ✨ Twirl Town ✨

A free dress-up, talking-friend and dollhouse game for kids. It runs in any modern browser, installs to the home screen, and works offline.

There is nothing to buy: no coins, no locks and no ads. Everything is free from the start.

## What's inside

| Area | What kids can do |
| --- | --- |
| 💬 **Play with Me** | A talking, animated friend. Tap her nose, tummy, hands, feet or head, or stroke her hair, and she giggles, jumps and chats. Her eyes follow your finger and she blinks and breathes. Press 🎤 and talk: she listens, then repeats you in a Squeaky, Fairy, Giant, Robot or Echo voice. Feed her 27 foods by dragging them to her mouth (she loves cupcakes, scrunches up at lemons and fans her mouth after chillies). Care for her with 7 items: toothbrush, bubble bath, shower, hairbrush, towel, perfume and plaster. Play with 7 toys: ball, balloon, bubbles, teddy, magic wand, drum and microphone. 💃 starts a dance party with music and disco lights, 😴 tucks her in for a nap, and 📸 saves a photo of her. Four gentle meters (food, clean, energy, fun) show what she'd like next. She never gets sick or sad. Tap her name to rename her. |
| 🎮 **Games** | Bubble Pop, Memory Match, Star Catcher (your character catches falling stars) and Copy Me (a music-memory game). There's no losing: just scores, best records and cheering from your friend. |
| 👗 **Wardrobe** | 11 drawers: tops, bottoms, dresses, jackets, shoes, socks, hats, necklaces, things to hold, glasses and wings. That's 286 pieces. Swipe through, then hold and drag a piece onto the character. The 🎲 button picks a surprise outfit. |
| 💇‍♀️ **Hair Salon** | 16 hairstyles, 22 colours (including rainbow, ombre and galaxy), plus clips, bows, tiaras, ears and hats. |
| 💅 **Nail Salon** | A child-sized hand with 24 polishes, 12 nail-art designs, 8 gems and 6 nail shapes. Drop a polish on one nail to paint only that nail, or on the hand to paint them all. |
| 💄 **Makeup Table** | Eyeshadow, lipstick, blush, lashes, face stickers, eye colour and skin tone. |
| 📱 **Phone Case Studio** | Colours, patterns, finger painting (with undo), 26 stickers you can move, resize and spin, and dangling charms. Your character can carry the finished case (Wardrobe → Holding). |
| 🏠 **My House** | Four houses, each saved separately. Tap 🏘️ to move between them: **Family Home** (6 rooms), **Beach House** (5 rooms, with sea views), **Penthouse** (5 rooms, with city views) and **Pink Palace** (6 rooms, including a dressing room and a pool). Swipe or use ◀ ▶ to walk through the rooms. Drag any of 96 pieces of furniture (239 colour versions) anywhere in a room, including the beach, penthouse and Pink Palace sets. Tap an item to resize it, flip it, change its colour or bin it. Each room has its own wallpaper (32) and floor (21). |

The look stays the same everywhere: hair, makeup and nails done in the salons show on the full character in the Wardrobe, on the home screen, with your talking friend, in the games and in the house.

## Saving and privacy

* Progress saves automatically on the device in the browser's `localStorage`.
* There are no accounts, servers, analytics or network calls. Nothing leaves the device.
* **Microphone:** the talk-back only turns on when the 🎤 button is pressed, and the browser asks first. What it hears is kept in memory just long enough to play back, then thrown away. It is never saved or sent anywhere. Microphone access needs `https://` (GitHub Pages is fine) or `localhost`.
* **Photos** from 📸 are made on the device and saved to it, or handed to the device's own share sheet.
* Spoken phrases use the device's built-in voice. If there isn't one, she babbles in a cute sound instead.
* Each device and browser keeps its own save.
* To wipe a save, a grown-up holds **"Grown-ups: hold 3s to start over"** on the home screen for 3 seconds.

## Offline

A service worker (`sw.js`) caches every file on the first visit, so after that the game runs with no connection. Fonts and art are all bundled: the art is drawn in code as SVG, and the sound effects are synthesised in the browser.

When you change any file, bump `CACHE` in `sw.js` (for example `twirltown-v3`) so devices pick up the new version.

## Run it locally

You need any static web server. The service worker only runs over `http://localhost` or `https://`.

```bash
cd twirl-town
python3 -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` straight from disk also works, but it won't cache for offline play.

## Publish on GitHub Pages

1. Create a new repository named `twirl-town`, then upload these files to its root.
2. Open **Settings → Pages**, set **Source** to **Deploy from a branch** with branch `main` and folder `/ (root)`, then save.
3. After about a minute the game is live at `https://<your-username>.github.io/twirl-town/`.
4. On a phone or tablet, open that link and choose **Add to Home Screen** (Safari: Share button; Chrome: ⋮ menu). It then opens full-screen like an app and works offline.

## Project layout

```
index.html            page shell
css/style.css         layout, themes, animations
js/util.js            colours, SVG patterns, shapes, sound effects
js/wardrobe.js        every clothing item and accessory
js/character.js       body, face, expressions, hair, makeup, nails, the big hand
js/house.js           furniture, wallpapers, floors, family home
js/houses.js          beach house, penthouse, Pink Palace, themed furniture
js/phone.js           phone case, stickers, charms
js/ui.js              swipe carousel, hold-and-drag, sparkles, toolbars
js/app.js             game state, scenes, saving
js/voice.js           speaking, mouth movement, talk-back voices
js/buddy.js           Play with Me: the talking friend
js/games.js           mini-games
sw.js                 offline cache
manifest.webmanifest  install-to-home-screen settings
fonts/                Fredoka (SIL Open Font License, see fonts/OFL.txt)
icons/                app icons
```

## Credits

* Font: [Fredoka](https://github.com/hafontia/Fredoka-One), SIL Open Font License 1.1.
* All other art and code are original to this project.
