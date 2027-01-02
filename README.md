# Sahil's Website
<img src="https://hackatime.hackclub.com/api/v1/badge/U05D9BJD4UC/project/Sahils-Website,website">
Personal portfolio and writing site built with React 18 and Vite 5.

## Run Locally

```sh
npm install
npm run dev
```

Create a production build with `npm run build`, or serve that build locally with `npm run preview`.

## Project Structure

```text
src/
	App.jsx                   Route handling and the shared site shell
	entry-server.jsx          Renders a route to HTML for the build-time prerender
	components/               Navigation, command bar, project rows, seasonal particles, the 404 game, minesweeper
	data/
		pages/                  Content and metadata for the main site pages
		blogPages/              Blog post template and the (currently empty) post list
		readmes/                Snapshots of each project's GitHub README
	lib/                      Navigation, GitHub and Hackatime data, Markdown, and <head> helpers
	pages/                    React views for each route
	index.css                 Shared styles
public/
	projects/                 Cover photos shown behind a project row on hover
scripts/
	fetch-readmes.js          Build step: refresh README snapshots from GitHub
	prerender.js              Build step: static HTML per route, sitemap, llms.txt
```

`npm run build` first refreshes the README snapshots, then runs `scripts/prerender.js`, which writes a static HTML file per route (`projects.html`, `about.html`, `projects/<slug>.html`, ...) with its own title, description, canonical URL, and JSON-LD. The page content in those files is rendered from the same React components the browser runs, so search engines and AI agents see real content without running JavaScript and the two can't drift apart. It also generates `sitemap.xml`, `llms.txt`, `llms-full.txt`, and `plain.html` (the whole site as bare HTML for agents, linked from the footer) from `src/data/`. Per-route titles and descriptions live in `src/data/pages/metadata.js`. Project links in `llms.txt` point at those pages on this site, and each project page names the repo beside the write-up. The share image is `public/og.png`.

The site uses client-side path routes such as `/`, `/projects`, `/projects/<slug>`, `/terminal`, `/play/<slug>`, `/pcb/<slug>`, and `/blog/<slug>`. `/home` still opens the home page and points its canonical URL at `/`. `src/App.jsx` maps those paths to page components, and any link that starts with `/` changes the page without a reload. Keep content in `src/data/` and presentation/layout in `src/pages/` or `src/components/`.

## Features

- **Command bar**: press `/` or `Ctrl+K` (or the `cmd: /` button in the nav) and it lists the commands: `ssh`, `ls`, `play`, `view pcb`, `try`, `readme`, `repo`, `open`, `mail`, `theme`, and `season`. Pick one to see what it can take, or just type, for example `ssh projects`, `play chess`, or `ls hardware`. The commands are built from the same data as the pages in `src/components/CommandBar.jsx`.
- **Shareable project sections**: the open tab on the projects page lives in the URL, such as `/projects?tab=hardware`.
- **Project rows**: hovering a row lifts it and fades in that project's cover photo from `public/projects/`. Expand opens the project's README on this site; repo opens GitHub. On a touch screen the cover stays faintly visible, and the buttons are larger to tap.
- **Project README pages**: `/projects/<slug>` shows the write-up from `src/data/readmes/`, then refreshes it from GitHub in the browser. Long pages get a contents list, and every page links to the previous and next project.
- **Last push dates**: project rows show "pushed 2d ago" from one request to the public GitHub API (`src/lib/github.js`). If GitHub can't be reached, the notes are simply left out.
- **Hackatime hours**: project rows show a "56h logged" badge and the home page shows the all-time total and streak, from one request to Hackatime's public stats (`src/lib/hackatime.js`). Time is matched to a project by its repo name; other names it was tracked under go in that project's `hackatime` list in `src/data/pages/projects.js`. Projects with under an hour logged show no badge.
- **Latest commit**: projects marked `building` show the first line of their newest commit, skipping automatic backup commits, merges, and one-line chores such as `Update README.md`. That is one more GitHub request per in-progress project, cached for the browser session.
- **Demos on the site**: a project with an `embed` entry in `src/data/pages/projects.js` gets a page at `/play/<slug>` that runs the game through itch.io's embeddable player, and a project with a `pcb` list of KiCad files gets a board and schematic viewer at `/pcb/<slug>` (KiCanvas, reading the files straight from the repo). Both are `src/pages/DemoPage.jsx`, and the project's demo button opens that page instead of leaving the site. `upload` is the id from itch.io's "Embed game" link; it changes if a build is re-uploaded as a new file.
- **Terminal**: `/terminal` is a small shell over the same data (`src/pages/TerminalPage.jsx`). `help` lists the commands: `ls`, `cat`, `open`, `cd`, `neofetch`, `theme`, `season`, and a few unlisted ones. Tab completes names and the arrow keys walk through history.
- **Keyboard shortcuts**: `g` then a page's first letter jumps there (`g h` home, `g p` projects, `g a` about, `g t` terminal). `j` and `k` move down and up the project rows, and `Enter` opens the one in focus.
- **Page fades**: moving between pages fades the content area using the browser's View Transitions API (`src/lib/navigate.js`). Browsers without it, and visitors who ask for reduced motion, get an instant change.
- **Visitor counts**: the bottom left panel shows visits, unique visitors, and people here now (`src/lib/visitors.js`). The totals are kept by [Abacus](https://abacus.jasoncameron.dev), a free counter service with no account. Only the live site adds to them; local previews just read. If Abacus is down, the panel doesn't show.
- **Lost cursor**: the not-found page has a one-button jumping game drawn on a canvas (`src/components/LostCursor.jsx`). The best score stays in the browser. `src/components/CursorEscape.jsx` runs the same game on the home page when the title's cursor gets let out.
- **Mines**: `/mines` is a small minesweeper board (`src/components/Minesweeper.jsx`). It is not in the nav. Type `mines` in the terminal, type `mines` in the command bar, or press up up down down left right left right b a. The first square is always safe, and the best time stays in the browser. `ls -a` in the terminal also shows a `.bin` folder with a few notes. The page is left out of the sitemap and marked noindex.
- **Seasons**: an inline script in `index.html` sets `data-season` on `<html>` by date: winter (Dec 1 to Jan 5, snow), spring (Mar 20 to Apr 30, petals), summer (Jun 21 to Aug 31, fireflies), and autumn (Oct 1 to Nov 30, leaves). Every season is a canvas in `src/components/SeasonCanvas.jsx`: snow, petals, fireflies, and leaves drift aside when the pointer moves through them. Type `season spring` in the command bar to preview one.

## Page Data

Files in `src/data/pages/` hold the content for the main pages. For example, edit `home.js` for the home-page title and description, `projects.js` for project rows and category tabs, and `about.js` for About-page sections. `navigation.js` controls the primary navigation links, and `metadata.js` controls browser tab titles. Cover photos belong in `public/projects/`, and a project's `cover` field should point at that local file.

## Blog

The blog is paused: `/blog` shows a "coming soon" page and `blogEntries` in `src/data/blogPages/index.js` is empty. The home page hides its writing column until a post exists. `template.js` shows the shape of a post, and `src/pages/BlogPostPage.jsx` can render one at `/blog/<slug>` (supported Markdown: `##` sections, `###` subsections, paragraphs, `-` lists, and `>` quotes). The archive page that lists posts still needs to be rebuilt before the blog comes back.
