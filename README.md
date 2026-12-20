# ✨ Twirl Town ✨

A free dress-up and dollhouse game for kids. It runs in any modern browser, installs to the home screen, and works offline.

There is nothing to buy: no coins, no locks and no ads. Everything is free from the start.

## What's inside

| Area | What kids can do |
| --- | --- |
| 👗 **Wardrobe** | 11 drawers: tops, bottoms, dresses, jackets, shoes, socks, hats, necklaces, things to hold, glasses and wings. That's 286 pieces. Swipe through, then hold and drag a piece onto the character. The 🎲 button picks a surprise outfit. |
| 💇‍♀️ **Hair Salon** | 16 hairstyles, 22 colours (including rainbow, ombre and galaxy), plus clips, bows, tiaras, ears and hats. |
| 💅 **Nail Salon** | 24 polishes, 12 nail-art designs, 8 gems and 6 nail shapes. Drop a polish on one nail to paint only that nail, or on the hand to paint them all. |
| 💄 **Makeup Table** | Eyeshadow, lipstick, blush, lashes, face stickers, eye colour and skin tone. |
| 📱 **Phone Case Studio** | Colours, patterns, finger painting (with undo), 26 stickers you can move, resize and spin, and dangling charms. Your character can carry the finished case (Wardrobe → Holding). |
| 🏠 **My House** | Six rooms: bedroom, living room, kitchen, bathroom, playroom and garden. Swipe or use ◀ ▶ to walk through them. Drag any of 86 pieces of furniture (215 colour versions), including beds, sofas, lights, pets, decor and garden things, anywhere in a room. Tap an item to resize it, flip it, change its colour, switch lights on or off, or bin it. You can also change wallpaper and floors per room, and the 🌙 button switches to night so the lamps glow. |

The look stays the same everywhere: hair, makeup and nails done in the salons show on the full character in the Wardrobe, on the home screen and in the house.

## Saving and privacy

* Progress saves automatically on the device in the browser's `localStorage`.
* There are no accounts, servers, analytics or network calls. Nothing leaves the device.
* Each device and browser keeps its own save.
* To wipe a save, a grown-up holds **"Grown-ups: hold 3s to start over"** on the home screen for 3 seconds.

## Offline

A service worker (`sw.js`) caches every file on the first visit, so after that the game runs with no connection. Fonts and art are all bundled: the art is drawn in code as SVG, and the sound effects are synthesised in the browser.

When you change any file, bump `CACHE` in `sw.js` (for example `twirltown-v2`) so devices pick up the new version.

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
js/character.js       body, face, hair, makeup, nails, the big hand
js/house.js           furniture, wallpapers, floors, starting house
js/phone.js           phone case, stickers, charms
js/ui.js              swipe carousel, hold-and-drag, sparkles, toolbars
js/app.js             game state, scenes, saving
sw.js                 offline cache
manifest.webmanifest  install-to-home-screen settings
fonts/                Fredoka (SIL Open Font License, see fonts/OFL.txt)
icons/                app icons
```

## Credits

* Font: [Fredoka](https://github.com/hafontia/Fredoka-One), SIL Open Font License 1.1.
* All other art and code are original to this project.
