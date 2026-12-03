# Arbor Forge

## Local development

Use Node.js 22.13 or newer.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The home page is in `app/page.tsx`.

## Design system

The app uses [Astryx](https://astryx.atmeta.com/) with the Neutral theme. The shared providers are in `app/providers.tsx`, and `app/layout.tsx` loads the prebuilt styles.

Import components from their Astryx subpaths, such as `@astryxdesign/core/Button`. Run `npx astryx component Button` for props and examples.
