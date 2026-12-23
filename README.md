# Adam's Sport Chief redesign

A clickable preview of the new adamssportchief.com, for Adam to look at before it becomes a Shopify theme.

Pages: `index.html`, `events.html`, `build.html`, `giveaways.html`. They are plain files, so any static host can serve this folder as it is.

## Change something

```
npm install
npm run dev     # serves the site and rebuilds assets/site.js as you edit
npm run build   # writes the final assets/site.js, which is committed
```

- Words and layout: the `<template>` blocks in each page. `desktop` is used above 860px wide, `phone` below.
- Styles: `assets/site.css`
- Events: `src/data/events.json`
- Globe, menu and footer buttons: `src/effects/`

## Good to know

- The events are a snapshot of Adam's calendar from December 22, 2026. New events on Teamup do not show up here yet.
- Every page carries a `noindex` tag so the preview stays out of Google. Remove it at launch.
- Turbo's rainbow moves slowly enough not to be a seizure risk. Keep it at 3 seconds or more per pass.
