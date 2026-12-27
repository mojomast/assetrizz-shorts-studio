# Creating RizzTV content

Before designing a video, search the shared art and motion library. Start with `lib/assets/README.md` and `docs/EPISODE-ASSETS.md`. From the project root:

```sh
npm run assets -- lighthouse
npm run assets -- --episode last-fry
node scripts/episode-assets.mjs --episode night-mail --parts --kind motion
```

If this checkout predates the finder, use `origin/feature/episode-assets` in a separate worktree. The [episode index](https://github.com/mojomast/assetrizz-shorts-studio/blob/feature/episode-assets/docs/EPISODE-ASSETS.md) works without installing anything.

Follow `skills/create-rizztv-content/SKILL.md`. Import shared items by ID or documented source. Keep reusable vector art, actors, motion and effect definitions in source control. Register reusable designs in `lib/assets/episode-packs.mjs` and update the generated asset guide. Record synthetic voice preset names where available. After publication refresh the episode index as documented. Keep large media out of content PRs.
