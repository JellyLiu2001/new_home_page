# jellyjinzheliu.com — static site

Pure HTML/CSS/JS, no build step, no WordPress. Upload the whole folder to any static host
(GitHub Pages, Cloudflare Pages, Netlify, Vercel, OSS/COS, …). Open `index.html` locally to preview.

```
index.html            home: intro + links to every section + latest writing
about.html            About
research.html         Research (PhD)
experience.html       Timeline
projects.html         All project write-ups (BEng & MSc) + demo-day slides
gallery.html          Photo gallery
writing.html          List of articles
writing/*.html        One page per article (migrated from the old WordPress posts)
assets/style.css      styles (shared by every page)
assets/main.js        language toggle, scroll reveal, lightbox, open-project-from-link
assets/img/           site photos (EXIF/GPS removed)
assets/img/projects/  project screenshots and demo-day slides
assets/img/writing/   article photos (resized, EXIF/GPS removed)
assets/files/         CV (EN + 中文) and MSc dissertation PDFs
```

## Editing
- Every page repeats the same `<header class="nav">` and `<footer>`; when you change the menu or footer,
  change it in every `.html` file (pages in `writing/` use `../` in front of paths).
- Every piece of text exists twice: `<span lang="en">…</span><span lang="zh">…</span>` (or `<div lang="…">`). Edit both.
  Posts written in only one language show that text in both modes.
- Language: saved choice, else browser language. Force with `?lang=zh` or `?lang=en`.
- New article: copy a file in `writing/`, change the title, date and body, then add a card for it in
  `writing.html` (and in "Latest writing" on `index.html` if you want it there).
- Images inside an article: `<a class="zoom" href="../assets/img/writing/x.jpg"><img src="../assets/img/writing/x.jpg" alt=""></a>`
  (click opens the lightbox).
- Projects: each write-up is a `<details class="proj">` in `projects.html`; screenshots go in its `.proj-shots`.
  Personal projects live in the "Life projects / 生活项目" section (`#life-projects`) at the bottom of `projects.html`.
- Home page extras (`index.html`): the typing line reads its phrases from `data-words="a|b|c"`; the
  "By the numbers" figures animate up to `data-to` (add `data-dec="1"` for one decimal); the
  "From my writing" bento cards (`.b-card`) are hand-picked quotes from the posts, so update them when a post changes.
- Gallery: add `<a href="assets/img/x.jpg"><img src="assets/img/x.jpg" loading="lazy" alt=""></a>` inside `.gallery`.

- After changing `assets/style.css` or `assets/main.js`, bump the `?v=N` on their links in every `.html`
  file (e.g. `sed -i 's/?v=2"/?v=3"/g' *.html writing/*.html`) so browsers don't keep the old cached copy.

## Not migrated
- "项目日志" (2026-01-19) was password-protected on WordPress, so its content could not be exported.
- WordPress comments / "leave a message" forms: replaced with an email link.
