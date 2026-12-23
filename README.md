<div align="center">

# Utsav Kamboj, media kit

An architect who explains how India builds, on a page that builds itself as you scroll.

**[utsavkamboj.pages.dev](https://utsavkamboj.pages.dev)**

<a href="https://utsavkamboj.pages.dev"><img src=".github/readme/hero.webp" width="100%" alt="The first screen: Utsav turns her head to follow the cursor while her reels circle behind her"></a>

</div>

Utsav Kamboj is an architect, urban designer and creator with 640K+ followers. Brands open her media kit to decide whether to work with her. This one answers that in a single scroll, and each section is staged as something an architect would recognise: a house front, a corridor, a floor plan.

It is hand-written HTML, CSS and JavaScript. No framework, no animation library, no build step to run it.

## A plan becomes a house

<img src=".github/readme/house.webp" width="100%" alt="A floor plan draws itself, rises into walls and floors, and turns into a lit house">

"How I work with brands" has three steps, so the page draws a plan, raises the walls, then switches the lights on. The drawing is a small 3D engine on a plain 2D canvas, about 80 lines, working in metres. Its camera slides from straight above to a visitor standing on the lawn, and the final picture lies exactly on top of the drawing.

## A walk through her talks

<img src=".github/readme/talks.webp" width="100%" alt="Moving down a corridor of door frames, with a photo from each talk passing by">

Each talk is a room off a corridor. A picture that is `t` rooms ahead is drawn at `1 / (1 + t)` of its size, which is all the perspective the scene needs.

## The rest of the page

<table>
<tr><td width="50%"><img src=".github/readme/desi.webp" alt="Four windows in a brick wall, each opening onto a reel"></td><td width="50%"><img src=".github/readme/podcasts.webp" alt="A recording studio with the current episode on its screen"></td></tr>
<tr><td>Her most watched reels sit behind shutters that open one after another.</td><td>Episodes play in a pop-up. YouTube loads only after a click.</td></tr>
</table>

## On a phone

<img src=".github/readme/phones.webp" width="100%" alt="Four phone screens: the first screen, the reels, the house and the contact section">

Phones get their own layout, not a squeezed one: a single type scale, long stacks turned into rows you swipe, and smaller pictures.

## How it stays smooth

| Problem | What the page does |
|---|---|
| A head turn that steps from picture to picture | 86 frames, placed by how far her face really travels between them. The two nearest frames are mixed on every screen refresh. |
| Decoding pictures while someone moves the mouse | Frames are decoded ahead of the turn, off the main thread. Only the ones near the current frame stay in memory. |
| Blur, masks and blend modes that are slow on some laptops | None run live. Every soft edge, glow and colour split is baked into the pictures. |
| Animation that keeps running unseen | One loop drives both scroll scenes, and it sleeps when nothing on screen has moved. |
| Visitors who prefer less motion | The page respects `prefers-reduced-motion`. |

## Run it

```bash
git clone https://github.com/arpit-pixels/utsav-mediakit.git
cd utsav-mediakit
python -m http.server 8000
```

Then open `http://localhost:8000`.

| File | What is in it |
|---|---|
| `index.html` | All the words and sections |
| `styles.css` | Type, colour, grid and the calm sections |
| `scenes.css`, `scenes.js` | The house front, the corridor and the closing wall |
| `house.js` | The floor plan that becomes a house |
| `main.js` | Header, head turn, film ring, podcasts and pop-ups |

Hosted on Cloudflare Pages.

## Credits

Designed by [Arpit Yadav](https://arpit-ai.pages.dev) and made in Claude. Photos, reels, words and the Utsav Kamboj name belong to [Utsav Kamboj](https://www.instagram.com/utsav_kamboj/), and logos to their owners. Please do not reuse them.
