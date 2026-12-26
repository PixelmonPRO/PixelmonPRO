# Editing Side B

Open the repository's `index.html` in a browser. The artwork, styles and player are local. A link ending in `#2026-04/record`, `#2026-04/sky` or `#2026-04/ridge` selects an edition and a view. Links in the main profile open the original GitHub calendar. The summary opens [Side B](../ACTIVITY.md).

## Updating the collection

Edit [editions.json](../editions.json). Use a month key in YYYY-MM format. A note, a translation and a public music link are optional. Set all three translation fields together. Set both music fields together for any month that should show a seasonal pick. The footer always links to the artist profile.

```json
{
  "discussion": null,
  "editions": {
    "2026-12": {
      "term": "Save point",
      "translation": "Точка сохранения",
      "reason": "A place where the player can save progress."
    }
  }
}
```

Use `note` for one short paragraph. For a music pick, set `track` to the display title and `url` to its public SoundCloud permalink. The player only links out. No audio is downloaded.

Edit `scripts/album.html.in`, `album.css` and `album.js` for the player. Edit `scripts/sleeve.svg.in`, `scripts/valley.svg.in` and `scripts/album_art.py` for artwork. Run the tests and generator described in [Activity](../ACTIVITY.md#updates) before committing. Keep the generated index, artwork and `archive/calendar.json` together. The calendar stores month keys with pairs of day number and contribution count. On each refresh, GitHub replaces the last twelve months. Older months remain as last captured.

## Publishing the player

1. Choose **GitHub Actions** under **Settings → Pages → Build and deployment** for the profile repository.
2. Under **Settings → Secrets and variables → Actions → Variables**, set the repository variable `SIDE_B_PAGES` to `true`.
3. Run **Refresh the contribution calendar** on `main`. Check the deployment and the link in the Activity page. The link assumes the default project address `https://pixelmonpro.github.io/PixelmonPRO/` without a custom domain.
4. To remove the link and stop new deployments, unset the variable and run the workflow again. Unpublish an existing site separately in Pages settings.

The publishing job receives Pages and identity-token permissions. The package contains the player, calendar art and five public assets. The workflow does not change repository settings. To reproduce the linked edition locally set `SIDE_B_PAGES=true` for the generator.

## Seasonal poll

Enable [GitHub Discussions](https://docs.github.com/en/discussions) for the repository and create a poll in a polls category. Use the three choices **Frost**, **Ember** and **Aurora** shown in the player. Put the published discussion number in `discussion` as a positive integer and regenerate. Both the player and the activity guide link directly to that poll. Vote counts and voting are handled by GitHub. Visiting a link never casts a vote.

After reviewing the result, set the month’s `palette` field in `editions.json` to `frost`, `ember` or `aurora`. Omit this field to keep the automatic monthly colours. Set `discussion` back to `null` to close the invitation. End the poll separately on GitHub.
