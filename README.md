# Study Group Matcher

Local prototype for **Ideathon by Skill Learners**.

This folder includes the working prototype, the presentation brief source, and a PDF copy of that brief. A student picks a subject, runs a local matcher on seeded classmates, and confirms a study group. No paid API key is required.

This package is local project packaging only. It does not register, submit, or pay for anything on Unstop or the Skill Learners portal.

## Layout

```
20-ideathon-study-group-matcher/
  README.md
  package.json
  server.js
  presentation-brief.md
  presentation-brief.pdf
  generate_pdf.py
  data/seed.json
  public/index.html
  public/styles.css
  public/app.js
```

## Requirements

- Node.js 18 or newer
- npm

Python is needed only if you want to regenerate the PDF from `generate_pdf.py`. The PDF is already included.

## Run

From the folder that contains this README:

```bash
cd 20-ideathon-study-group-matcher
npm install
npm start
```

There is no separate build step. The server serves the frontend from `public/`.

Open:

- URL: http://127.0.0.1:3020
- Port: **3020**

To use another port:

```bash
PORT=4020 npm start
```

## Demo workflow

1. Open the page. Ten fictional students are listed.
2. Choose **Data Structures** and click **Find groups**.
3. Review the suggested groups, shared slots, and match reasons. Suggested groups start with three members so a fourth can join.
4. Confirm one group.
5. Join that group as another seeded student, for example Kabir Das for Data Structures.
6. Use **Reset demo data** to restore `data/seed.json`.

Progress is saved in `data/runtime.json`, which is created on first start.

## Presentation brief

- Source: `presentation-brief.md`
- PDF: `presentation-brief.pdf`

To regenerate the PDF after editing the source:

```bash
python3 generate_pdf.py
```

That script needs the `reportlab` package.

## Seeded data

`data/seed.json` holds fictional students, subjects, slots, and study styles for Demo City College.

## GitHub Pages demo

The docs/ folder is a static copy of this app for GitHub Pages. It runs entirely in the browser. There is no Node or Python server on Pages.

The original server behavior is included in docs/static-api.js, with the seeded demo data. Requests the app would send to /api are handled in the page. Changes that the original app saved on the server are stored in this browser's localStorage, so they stay after a reload on the same browser and are not shared with anyone else. Asset paths are relative, so the demo works from https://mondaylin999-oss.github.io/study-group-matcher/docs/.

To publish it, set GitHub Pages to deploy from the main branch and the /docs folder. To try it locally, serve this repository folder with any static file server and open /docs/. Opening docs/index.html directly from disk may not load the scripts.

The source app at the repository root is unchanged and still runs with its own local server, as described above.
