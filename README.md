# jellyjinzheliu.com — static site

Pure HTML/CSS/JS, no build step, no WordPress. Upload the whole folder to any static host
(GitHub Pages, Cloudflare Pages, Netlify, Vercel, OSS/COS, …). Open `index.html` locally to preview.

The site is split in two, so a link sent with a job application never shows the personal half:
send `work.html` (or any page of that half) to recruiters.
Each page says which half it belongs to with `<body data-site="pro|life">`.
Work & study pages never link to the life pages; the life footer links back to work & study.

```
index.html            entry page: two choices, Work & study → work.html, Life → life.html

Work & study (data-site="pro")
work.html             home: research, numbers, highlights
about.html            academic bio, press, supervisor feedback
research.html         Research (PhD)
experience.html       Timeline (+ links to the CV PDFs, Chinese CV and career notes)
projects.html         All project write-ups (BEng, MSc, personal) + demo-day slides
writing/career.html, writing/demo-day.html

Life (data-site="life")
life.html             life home: intro, writing bento, friends, guestbook
gallery.html          Photo gallery
writing.html          List of life articles
games.html            Pocket Jelly, a virtual pet (assets/pocket.js)
celebrate.html        the celebration button; comfort.html is its quiet twin (a menu under the same nav link)
writing/*.html        the other articles
assets/style.css      styles (shared by every page)
assets/main.js        language toggle, scroll reveal, lightbox, open-project-from-link, menus under the nav links (MENUS)
assets/img/           site photos (EXIF/GPS removed)
assets/img/projects/  project screenshots and demo-day slides
assets/img/writing/   article photos (resized, EXIF/GPS removed)
assets/files/         CV (EN + 中文) and MSc dissertation PDFs
cv/                   source of the CV PDFs: en.html, zh.html, cv.css (A4 print layout), build-pdf.js
```

## Editing
- Every page repeats the `<header class="nav">` and `<footer>` of its half (work & study or life); when you
  change the menu or footer, change it in every page of that half (pages in `writing/` use `../` in front of paths).
- Every piece of text exists twice: `<span lang="en">…</span><span lang="zh">…</span>` (or `<div lang="…">`). Edit both.
  Posts written in only one language show that text in both modes.
- Language: saved choice, else browser language. Force with `?lang=zh` or `?lang=en`.
- New article: copy a file in `writing/`, change the title, date and body, then add a card for it in
  `writing.html` (and in "Latest writing" on `life.html` if you want it there).
- Images inside an article: `<a class="zoom" href="../assets/img/writing/x.jpg"><img src="../assets/img/writing/x.jpg" alt=""></a>`
  (click opens the lightbox).
- Projects: each write-up is a `<details class="proj">` in `projects.html`; screenshots go in its `.proj-shots`.
  Personal projects live in the "Life projects / 生活项目" section (`#life-projects`) at the bottom of `projects.html`.
- Home page extras (`work.html`, `life.html`): the typing line reads its phrases from `data-words="a|b|c"`; the
  "By the numbers" figures animate up to `data-to` (add `data-dec="1"` for one decimal); the
  "From my writing" bento cards (`.b-card`) are hand-picked quotes from the posts, so update them when a post changes.
- Gallery: albums are `<div class="g-group" data-cat="travel|inventions|friends">`, picked by the tabs
  (`gallery.html#travel` opens one directly). Add `<a href="assets/img/x.jpg"><img src="assets/img/x.jpg" loading="lazy" alt=""></a>`
  inside an album's `.gallery`. A new album needs a `.g-group` plus a matching button in `.g-tabs`.
- Showcase (陈列馆, its own page `showcase.html`): three halls picked by tabs, each a `.g-group` with its own stage —
  展厅 `data-cat="cars"` (`.showcase.sc-hall`, spotlit turntable), 鞋柜 `shoes` (`.sc-shoes`, walnut shelf with LED),
  橱窗 `tech` (`.sc-window`, shop window with glass and a riser). each thing is a `<figure class="exhibit">` in `.showcase` (photo link `.ex-photo`, then a
  `.plaque` with `h3`, `.ex-meta`, `.ex-note`). The "No. 01" numbers come from CSS, so order = numbering.
  For a cut-out on the lit plinth, give the link `class="ex-photo ex-cut"` and use a transparent PNG/WebP
  (put cut-outs in `assets/img/showcase/`, trimmed tight to the object); the link's `href` can stay the original photo for the lightbox.
  游戏厅 `data-cat="games"` (`.sc-arcade`): games I've played on an 8-bit background. `data-no` on the `.plaque` is the printed number,
  `data-sub` the filter; covers are `assets/img/showcase/games/g-*.webp` (460×215), the background sprites `assets/img/showcase/arcade/`.

- After changing `assets/style.css` or `assets/main.js`, bump the `?v=N` on their links in every `.html`
  file (e.g. `sed -i 's/?v=2"/?v=3"/g' *.html writing/*.html`) so browsers don't keep the old cached copy.

## CV
The two CV PDFs in `assets/files/` are printed from `cv/en.html` and `cv/zh.html` (styles in `cv/cv.css`).
Edit the HTML, then rebuild with `node cv/build-pdf.js` (needs Playwright with Chromium), or open the page in
Chrome and print it to PDF (A4, default margins, background graphics on). Each CV should stay within two pages.
For the Chinese PDF, set `FONTSOURCE_SC` to an unpacked `@fontsource/noto-sans-sc` package (or have Noto Sans SC
installed) so it uses Noto Sans SC instead of the system's fallback font.

## Admin panel (`/admin.html`)
A browser-only editor at https://jellyjinzheliu.com/admin.html. It has no server: it commits straight to this repo
through the GitHub API, and GitHub Pages republishes the site (usually 1–2 minutes).

- **Login** = a GitHub fine-grained personal access token. Create it at GitHub → Settings → Developer settings →
  Personal access tokens → Fine-grained tokens, with *Repository access: Only select repositories → new_home_page*
  and *Permissions → Contents: Read and write*. Nothing else is needed. The token stays in that browser only
  (session storage, or local storage if "记住这台设备" is ticked). Revoke it on GitHub if a device is lost.
- **📝 文章**: write, edit or delete posts. Saving writes `writing/<slug>.html` (from the `writing/mbti.html`
  layout), the card in `writing.html`, and the search entry in `assets/fun.js`, all in one commit. Images can be
  pasted or dragged in. Photos are resized and re-encoded as JPEG (this also strips GPS/EXIF), small PNG/GIF/WebP files are kept as-is; they go into `assets/img/writing/`.
  Unsaved text is kept as a draft on the device.
- **📄 页面**: click-to-edit on the real pages (home, about, research, experience, projects, gallery, writing).
  Only the `<main>` part of a page can be changed. Header, footer and scripts are copied over untouched. Images
  can be replaced (they go to `assets/img/uploads/`), links re-pointed or removed, the typing-line phrases edited.
  On the gallery: add photos to an album, move a photo to another album or along its album, and add/remove
  showcase exhibits. Enter inserts a line break (not a new block), so cards don't get split.
  Before saving, anything a browser extension injected (unknown classes, inline styles, attributes, custom tags)
  is stripped: only what the original page already had is kept.
- Every save is a normal commit ("后台：…"), so any change can be undone from the GitHub history. If the file
  changed on GitHub since it was opened, the save stops instead of overwriting.
- `admin.html` has `noindex` and is not linked from the site.

## Not migrated
- "项目日志" (2026-01-19) was password-protected on WordPress, so its content could not be exported.
- WordPress comments / "leave a message" forms: replaced with an email link.

## Fun extras (`assets/fun.js`)

Loaded after `main.js` on every page; bump its `?v=N` when you change it.

- **Search**: `⌘K` / `Ctrl+K` / `/`, or the search button in the nav. The index is the `ITEMS` list at the top of `fun.js`; add new pages, projects and posts there.
  Each page only searches its own half: items with `s: 'life'` / `s: 'pro'`; without `s`, posts (`k: 'writing'`) are life and everything else is work & study.
- **Terminal**: press `` ` `` or `~` (or search "terminal"). Commands live in `cmds` in `fun.js`.
- **Drone**: follows the mouse in the home hero, flips when clicked; `drone` in the terminal or search flies one across any page.
- **Guestbook** (`life.html#guestbook`): stored in the Front_page Firebase Realtime Database under `guestbook/`, through the REST API. It stays in a "opens soon" state until these rules are added next to the existing `users` rules (Firebase console → Realtime Database → Rules):

```json
"guestbook": {
  ".read": true,
  "$id": {
    ".write": "!data.exists() && newData.exists()",
    ".validate": "newData.hasChildren(['name', 'msg', 'ts'])",
    "name": { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 30" },
    "msg":  { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 500" },
    "ts":   { ".validate": "newData.val() == now" },
    "$other": { ".validate": false }
  }
}
```

  Visitors can only add new messages, never edit or delete. To remove a message, use the **💬 留言** tab in `admin.html`:
  sign in with Google (the same account as the start page), then delete. The first time, the tab shows the one-time setup:
  add the site's domain under Firebase → Authentication → Authorized domains, and change the `$id` write rule to
  `"(!data.exists() && newData.exists()) || (!newData.exists() && auth != null && auth.uid === 'YOUR_UID')"`
  (the tab fills in your UID).

- **Visit stats** (`assets/stats.js`): Cloudflare Web Analytics (or GoatCounter), no cookies. Off until `CF_TOKEN`
  (or `GC_CODE`) in that file is filled in. Loaded in the `<head>` of every page except `admin.html`; logging in to the admin page sets
  `localStorage.skipgc = 't'`, so your own devices are not counted.
- **Home-screen icon**: `apple-touch-icon.png` (root, 180 px), `assets/icons/` (192, 512, maskable) and `site.webmanifest`.

- **Lately / 最近的感悟** (`life.html#lately`): diary entries shared from the Front_page start page. In Front_page's
  diary, ticking "🌐 分享到主页" copies that one entry to `thoughts/<YYYY-MM-DD>` in the same Firebase database
  (unticking deletes it); all other entries stay private under `users/<uid>/journal`. The life page reads the latest 6
  over REST and hides the section while there are none. It needs this rule next to `users` and `guestbook`, with your
  own Firebase user ID (Firebase console → Authentication → Users → User UID) in place of `YOUR_UID`:

```json
"thoughts": {
  ".read": true,
  "$date": {
    ".write": "auth != null && auth.uid === 'YOUR_UID'",
    ".validate": "$date.matches(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/) && newData.hasChildren(['text', 'date'])",
    "text": { ".validate": "newData.isString() && newData.val().length <= 2000" }
  }
}
```

- **Showcase likes** (`showcase.html`): every exhibit gets a ♥ button. Each browser makes a random 16-character id
  (`localStorage` `sc-liker`); a like is stored at `likes/<image file name>/<that id>: true` and the count is the
  number of ids. Tapping again deletes it. The id comes from the exhibit's image name, so renaming an image resets its
  likes. Without this rule the buttons still work locally but show no count:

```json
"likes": {
  ".read": true,
  "$exhibit": {
    "$who": {
      ".write": true,
      ".validate": "newData.val() === true && $exhibit.matches(/^[a-z0-9_-]{1,60}$/) && $who.matches(/^[a-zA-Z0-9]{16}$/)"
    }
  }
}
```

## Pocket Jelly (`games.html`, `assets/pocket.js`)

A virtual pet of me, drawn in HD vector shapes on a canvas (96×72 world units). Its state is saved in the visitor's browser
(`localStorage` key `pj-v1`) and keeps changing in real time while the page is closed (catch-up capped at two days; he never dies).
The whole game is played on the handheld: holding ◀ ▶ walks him along a room that is about twice as wide as the screen (the camera
follows, `BOUNDS` holds the edges) and through the door at each end into the next of seven rooms (living room, bedroom, kitchen, study,
workshop, garage, shop). Every object drawn in a room is a hotspot: walk up to it and press A, pick it with ▲ ▼, or tap it and he walks over; B goes back or pats him,
MAP jumps to a room, MENU has today's tasks, achievements, auto life and help. Keyboard: arrows, Z/Enter = A, X/Esc = B.
Menus open over the screen. The side panel shows status (coins, stats, today's tasks, controls)
and one list of things to arrange (`plans()`: jobs, decorating, friends over, savings, cabinet, diary), also under MENU; they are not in his phone.
Once the player has moved him he stays exactly where he was left (`stay`); he only strolls by himself before that.

Everything that can be bought has its own animation and use, one entry each in the `FX` table (`fx(id)` plays it): gadgets, clothes
(`o0`–`o13`, with a `perk`), furniture, smart-home devices, car parts, filament, supplies. An entry gives the pose of his two hands, what he holds,
what is drawn behind or in front, and what changes in `S`. `openings()` draws the doors, lids and drawers that open (fridge, wardrobe, washer…).
His arms are only ever drawn once: a `pose` replaces the default arms, so never draw an extra hand on top of him.

The devices from `writing/devices.html` are in `GEAR` (cameras, lenses, sound, consoles, speakers, desk gear): a portrait in `MINI`, an `FX` entry,
a place in the study's display cabinet (`gearCabinet()`), sold by the second-hand camera & audio shop, eBay and the gadget counter.

Rooms and their hotspots are defined in `spots()` in `assets/pocket.js` (rectangles in room units, 72 high), the art of
each room in `home()`, `bedroom()`, `kitchen()`, `lab()`, `garage()`, `shop()`, and the menus in the `M` object.
A yellow ! is drawn on a hotspot whose `alert` is true (dirty dishes, finished paper, low fuel…).

He also lives on his own (the "life" block in `assets/pocket.js`). A fixed personality (`PERSONA`, shown in the side panel,
a game setting only) steers what `autoStep()` picks every 20 minutes: late-night research, rarely washing up, shopping when
he has coins, going out on nice days, contacting friends, building things in the workshop. `lifeTick()` runs every 10 minutes
for parcels (delivered in real time, Royal Mail delays), Home Assistant automations and random life events (`EVENTS`).
Everything he does goes into `S.log`; at midnight `compose()` turns the day's log into a diary entry (`S.diaries`, last 30 days)
with mood, coins spent and PhD progress, readable from the side list, the calendar or MENU. Shops are in `SHOPS`/`ITEMS`,
friends in `FRIENDS` (names only: the game invents nothing about real people), workshop projects in `BUILDS`.
New achievements are hidden (5th field of a `BADGES` entry) until unlocked. While catching up on time away, `simNow`
holds the simulated clock so each day's spending and diary land on the right date.

## Road to Skye (`road-to-skye.html`)

A road trip from Bristol to Skye. Seven scripts, loaded in this order (`rt-town.js` and `rt-way.js` draw the towns and the way between them):
- `assets/rt-art.js`: the pixel renderer (320×240, layered scenery per region, light by the hour, weather, people, the Jazz, the dashboard).
- `assets/rt-sound.js`: radio tapes and effects, all made in code. Off until the visitor turns them on.
- `assets/rt-story.js`: the words: who you are, luggage, passengers' stories, small talk, traits, garage parts, endings.
- `assets/rt-bloom.js`: the twelve wildflowers: where they grow, how they look, the ones along the road, the jar on the dashboard.
- `assets/roadtrip.js`: map, rules, scenes (`DRAW`), saving, and the controls.

Notes:
- **Controls**: all in the picture. `.rt-ui` lies over the canvas and holds real buttons placed in picture pixels (`hot(id, x, y, w, h, {...})`).
  `place()` is a stop (roadside or high street), `paintFight()` road trouble, `show()` turns any other scene (`btn()` choices) into a note plus icons. `px()` turns an emoji into a pixel icon.
  Choices in `TWICE` explain themselves on the first tap and happen on the second. Map, boot and travel book unfold in `.rt-sheet`.
- The trip is saved in `localStorage` as `road-to-skye-v1` (`upgrade()` fills in fields older saves lack). Garage parts and found endings outlive a trip: `road-to-skye-meta`.
- **Road trouble** (`TR`, `RULE`): a row of icons (`KIND`). A move (`moves()`) clears the tapped icon and its neighbours to the right (`reach()`); `bites()` says how many bite; `mark()` picks them when the turn begins, so clearing a red one really avoids it.
  A new trouble needs a `TR` entry, a `RULE` line and a drawing in `DRAW.ev`.
- **Wildflowers** (`wild` in `roadtrip.js`): one to three go by on each drive; `.rt-wild` is a real button that moves with the flower. `S.fl` counts the kinds of this trip (eight on Skye in time: ending `bloom`), `S.stems` is the jar, `META.fl` the travel book.
  `bloom()` says how much grows beside the road: flowers picked, bunches given, people dropped off, friends made.
- **Roads** (`ROAD`, `MWAY`): motorway, country road or single track, each with its own cost.
- **Cars** (`car` in `rt-story.js`, `CARS` in `rt-art.js`): chosen before the trip, kept in `S.ride` (`S.car` is the condition). Seats, boot and effects (`e`, summed by `mod()`) come from the story file, shapes from the art file. Text says "Jazz"; `T()` swaps in the name and colour of the car being driven.
- **Car parts** (`parts`, `places` in `rt-story.js`): 48 parts, six for each of eight places, fitted together unless two share a `g` (tyres, ride height, big roof loads, body colour). `META.fit` lists what is on the car, `META.parts` what is owned.
  `e` holds the effects; `mod('fuel')` adds up what is fitted. A new kind of effect needs a `mod()` call where it acts. How a part looks on the car is in `jazz()` in `rt-art.js`.
- **Boot** (`ITEM`, `LUG`): 8 spaces (more with a roof box). Keep `size` at 1 or 2 so the grid always packs.
- Words in the picture (`TX`, `TXo`) are not pixels: `rt-art.js` puts them on `.rt-ink`, a layer as sharp as the screen, and notes which pixel shows which word, so things drawn later still cover them.
- `ojbk` in the site terminal (`~`) on this page switches unlimited money on and off (`META.cheat`, `purse()`); the real sum waits in `S.cash`, and best scores are not kept while it is on.
- `?rtdebug` exposes `window.__rt` (`__rt.trouble('sheep')`, `__rt.ends('band')`).
