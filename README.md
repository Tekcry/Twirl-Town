# ✨ Twirl Town ✨

A free dress-up and life game for kids: walk around your house, look after your character, and visit the town. It runs in any modern browser, installs to the home screen, and works offline.

There is nothing to buy: no coins, no locks and no ads. Everything is free from the start.

## How it plays

There are no menus to read. Press ▶️ and you're in your character's house.

* **Walk around:** swipe to look, tap the floor to walk, or hold ◀ ▶. She steps, blinks, breathes, wanders around by herself and smiles at you.
* **Tickle and play:** tap her tummy (or rub it) to tickle, pat her head, boop her nose, high-five her hands or tap her feet to make her jump.
* **Emoji, not words:** she shows what she wants or thinks in emoji thought bubbles (🍓 hungry, 🛁 muddy, 🪥 teeth, 😴 tired, 🎈 bored). The spot she needs bounces so kids can find it.
* **Do things where they happen:** every activity lives at a spot in the house. Tap it and she walks there.

| Spot | Activity |
| --- | --- |
| 🪥 Bathroom sink | Brush teeth: close-up of her dirty teeth, put toothpaste on the brush, scrub back and forth until it foams and the teeth are clean, then rinse. |
| 🛁 Bathtub | Bath time: fill the tub, pour bubble bath, scrub the mud off with a sponge, rinse with the shower, dry with a towel. |
| 🍓 Fridge | Snack time: open the fridge, put food on her plate and feed her bite by bite. She reacts to every food. |
| 🧁 Stove | Bake cupcakes: mix, stir, fill the cases, bake, decorate, then share one with her. |
| 😴 Bed | Bedtime: pyjamas, tuck her in, teddy, a picture storybook, lights out, dreams, then the morning alarm. |
| 👗 Wardrobe | Dress up: 11 drawers with 286 pieces of clothing. Swipe, then hold and drag onto her. |
| 💄 Vanity | Makeup: cleanse, moisturise, then brush on eyeshadow, blush and lipstick. |
| 💬 Sofa | Hang out: tickles, toys, a dance party, photos, and a 🎤 that repeats what you say in a silly voice. |
| 🚪 Front door | Out into town. |

**Town:** walk down the street and go into the 💇‍♀️ Hair Salon (wash, shampoo, rinse, towel, blow-dry, then style), the 💅 Nail Spa (soak, clean, file, brush on polish, dry, decorate), the 📱 Phone Shop (paint and sticker a phone case), the 🎡 Playground (Bubble Pop, Memory Match, Star Catcher, Copy Me) or any of the four homes: 🏡 Family Home, 🏖️ Beach House, 🌆 Penthouse and 💖 Pink Palace. Each home keeps its own furniture.

**Decorate:** in the house, 🪄 opens the furniture drawer: 96 pieces (239 colour versions), 32 wallpapers and 21 floors. Drag them anywhere.

Her look is the same everywhere: clothes, hair, nails and makeup follow her into every room, shop and game. There is nothing to buy, nothing locked and no way to fail.

## Saving and privacy

* Progress saves automatically on the device in the browser's `localStorage`.
* There are no accounts, servers, analytics or network calls. Nothing leaves the device.
* **Microphone:** the talk-back (sofa → 🎤) only turns on when the 🎤 button is pressed, and the browser asks first. What it hears is kept in memory just long enough to play back, then thrown away. It is never saved or sent anywhere. Microphone access needs `https://` (GitHub Pages is fine) or `localhost`.
* **Photos** from 📸 are made on the device and saved to it, or handed to the device's own share sheet.
* Each device and browser keeps its own save.
* To wipe a save, a grown-up holds **"Grown-ups: hold 3s to start over"** on the home screen for 3 seconds.

## Offline

A service worker (`sw.js`) caches every file on the first visit, so after that the game runs with no connection. Fonts and art are all bundled: the art is drawn in code as SVG, and the sound effects are synthesised in the browser.

When you change any file, bump `CACHE` in `sw.js` (for example `twirltown-v5`) so devices pick up the new version.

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
js/app.js             game state, title, house (walking, activity spots), salons, saving
js/activity.js        shared kit for hands-on activities, needs, emoji bubbles
js/town.js            the street and its buildings
js/act-bath.js        brushing teeth, bath time
js/act-kitchen.js     snack time, cupcake baking
js/act-bed.js         bedtime
js/act-hair.js        hair salon visit (wash, dry, style)
js/act-beauty.js      nail spa and makeup steps
js/voice.js           mouth movement, talk-back voices
js/buddy.js           hang-out room: tickles, toys, dancing, photos, talk-back
js/games.js           mini-games
sw.js                 offline cache
manifest.webmanifest  install-to-home-screen settings
fonts/                Fredoka (SIL Open Font License, see fonts/OFL.txt)
icons/                app icons
```

## Credits

* Font: [Fredoka](https://github.com/hafontia/Fredoka-One), SIL Open Font License 1.1.
* All other art and code are original to this project.
