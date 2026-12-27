# gerber-online

Upload Gerber files, get a public share link, and let anyone view the board in the browser.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## How it works

- Upload a `.zip` Gerber bundle or select a folder of Gerber files.
- The server stores the uploaded files under a unique board id.
- The app gives you a public `/b/:id` link that opens the browser viewer.