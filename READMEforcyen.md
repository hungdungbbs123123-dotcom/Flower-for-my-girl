# Digital Bouquet & Letter

A static web page where you build an animated flower bouquet, write a letter, pick background music, and send it all as one link. The recipient sees the same bouquet, reads the same letter and hears the same music.

Built with plain HTML, CSS and JavaScript. No framework, no build step, no backend. Hosted on GitHub Pages.

> **Status:** this README is the specification for the next version. The starting point is a working-draft single-file `index.html`. The features below marked "new" are not implemented yet.

---

## Instructions for the AI / developer

1. You should receive this README **and** the original single-file `index.html`. If the original is missing, ask for it before writing code.
2. Refactor it into the file structure below. Keep the existing look and animations.
3. Then fix the known issues and add the new features.
4. Keep all user-facing text in **Vietnamese**. Code and comments in English.
5. Deliver complete files, not partial snippets.
6. Check your work against the acceptance checklist at the end.

## File structure

```
.
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── config.js     # flower types, colours, music list, limits
│   ├── flowers.js    # canvas drawing of petals, heads, stems, wrapping
│   ├── scene.js      # layout, animation loop, particles, dragging
│   ├── letter.js     # envelope, typewriter effect, letter editor
│   ├── music.js      # track selection and playback
│   ├── share.js      # encode and decode the share link
│   └── app.js        # state, toolbar, creator/viewer modes, startup
├── assets/
│   └── music/        # optional audio files
└── README.md
```

Use classic `<script defer>` tags in dependency order, not ES modules, so that `index.html` also works when opened directly from disk. All paths must be **relative** (`css/style.css`, not `/css/style.css`) because GitHub Pages serves project sites from a subfolder.

## Existing features to keep

- Canvas bouquet with growing stems, blooming heads, wrapping paper and ribbon
- Flower types: rose, tulip, daisy, lily, sunflower
- 7 colour palettes, maximum 40 flowers
- Tap a flower for a petal burst; drag to rearrange
- Buttons: add flower, rearrange, scatter, petal shower, preview, share
- Envelope opening animation and typewriter letter (tap to skip)
- Editable recipient, message and sender
- Light and dark theme, mobile safe-area support
- Fonts: Dancing Script and Playfair Display

## New features

### 1. Share by link (no server)

The whole creation is stored in the URL fragment: `https://<user>.github.io/<repo>/#d=<data>`

Data to store:

```json
{
  "v": 2,
  "to": "recipient",
  "from": "sender",
  "msg": "letter text",
  "m": "music track id",
  "f": [["rose", 0, 0.12, -0.05, 1, 1.02, 0.1, -0.4]]
}
```

Each flower is `[type, colourIndex, x, y, shrink, size, rotation, bend]`. `x` and `y` are offsets from the bouquet centre divided by the scene scale `S`, as in the current `exportCode()`.

- Encode: JSON → UTF-8 (`TextEncoder`) → compress with `CompressionStream('deflate-raw')` → Base64URL. Do not call `btoa` on the raw string, as it fails on Vietnamese text and emoji.
- Add a one-character prefix to mark compressed or uncompressed data, with an uncompressed fallback for browsers without `CompressionStream`.
- With `#d=` present, open in **viewer mode**: no editing, no dragging, no toolbar. Tapping flowers, opening the letter and muting music still work.
- Without it, open in **creator mode**.
- Validate decoded data: known flower types and track ids, numbers in range, at most 40 flowers, text length limits (suggested: names 60, message 1000 characters).
- Render user text with `textContent` only, never `innerHTML`.
- If the link is broken or cut off, show a friendly Vietnamese error, not a blank page or the default bouquet.
- Handle `hashchange`.
- The share dialog shows the finished link with a "Copy link" button, and uses `navigator.share` where available. Show a manual-copy fallback if copying fails.
- This replaces the current `const CFG=null` copy-and-paste method.

### 2. More flower types

Add: peony, cherry blossom, carnation, hydrangea, lavender, baby's breath.

- Draw each on canvas in the same style, with a distinct silhouette. Each works with all 7 colours.
- Define types in one list in `config.js`, with a stable id, Vietnamese name and toolbar icon.
- Where no suitable emoji exists, draw a small canvas icon.
- The picker must remain usable on a 360 px wide screen (horizontal scroll or wrap).

### 3. Music selection

Choose music the same way as flowers: a row of chips, one selected at a time.

- Options: "No music" plus at least 4 tracks (for example: gentle piano, music box, soft acoustic, calm night).
- Tapping a chip previews the track.
- The chosen track **id** is saved in the link. The audio itself is never put in the URL.
- Default approach: original melodies generated with the Web Audio API, so no files or licences are needed.
- Optional: MP3 files in `assets/music/`, listed in `config.js`. Only use music you have the right to publish, and credit it here.
- Browsers block autoplay. In viewer mode, start the music on the recipient's first tap (for example, opening the letter).
- Always show a mute/unmute button. Loop the track and pause it when the tab is hidden.
- Uploading a personal song is **out of scope**, because it cannot fit in a link.

## Known issues to fix

These come from reading the original code; reproduce them while testing.

| # | Issue | Fix |
|---|---|---|
| 1 | Dragged flowers keep pixel positions after resize or rotation | Store positions normalised to `S` and recompute in `layout()` |
| 2 | A bouquet arranged on a wide screen can fall outside a narrow one | Limit the arrangement area relative to `S`, and scale to fit |
| 3 | Only the letter is saved in `localStorage` | Save the whole draft (flowers, letter, music). A shared link must never overwrite the draft |
| 4 | Flowers cannot be removed, and 9 are always preset | Add "remove selected flower" and "clear all" |
| 5 | The typewriter slices by UTF-16 units, so emoji flicker as broken characters | Split with `Intl.Segmenter`, or `Array.from` as a fallback |
| 6 | The letter can only be edited after opening the envelope | Add a "Write letter" button that opens the editor directly |
| 7 | The toolbar may cover the bouquet on small screens, more so with new options | Group into tabs: Flowers, Colours, Music, Actions |
| 8 | No handling of reduced motion | Respect `prefers-reduced-motion` |
| 9 | No link preview metadata | Add a description and static Open Graph tags |

## Deploy to GitHub Pages

1. Create a repository on GitHub (public, on a free account).
2. Upload all files, keeping the folder structure. `index.html` must be at the root.
3. Go to **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**, then branch `main` and folder `/ (root)`. Save.
5. Wait a few minutes, then open `https://<user>.github.io/<repo>/`.
6. Create your bouquet **on this published address**, so the copied link points to it.

## Privacy and limits

- Anyone who has the link can read the letter. The data is encoded, **not encrypted**. Do not include sensitive information.
- A sent link cannot be edited or revoked. To change something, create and send a new link.
- Long letters and many flowers make long links, which some apps may truncate. Test in the app you plan to use.
- Link previews look the same for every bouquet, since the data after `#` is not sent to the server.
- Keep old data versions and ids working, so that links already sent do not break.

## Acceptance checklist

- [ ] A link created on a computer shows the same flowers, colours, arrangement, letter and music on a phone
- [ ] The link works in a private window with empty storage
- [ ] Vietnamese accents and emoji survive the round trip
- [ ] Viewer mode offers no way to edit
- [ ] A damaged link shows the error message
- [ ] Rotating the screen keeps the bouquet intact
- [ ] All flower types render in all colours
- [ ] Music can be chosen, previewed, muted, and plays for the recipient after a tap
- [ ] No console errors, both on GitHub Pages and when opened from disk
- [ ] Usable at 360 px width, in light and dark themes
