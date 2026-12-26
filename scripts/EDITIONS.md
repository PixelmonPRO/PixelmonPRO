# Editing Side B

Open `index.html` in a browser to explore the collection locally. A link ending in `#2026-04/record`, `#2026-04/sky` or `#2026-04/ridge` selects an edition and a view. On the profile, the record opens [Side B](../ACTIVITY.md) and the monthly icons open the corresponding dates on GitHub.

## Updating the collection

Edit [editions.json](../site/editions.json). Use a month key in YYYY-MM format. Keep public notes in English. The footer links to Telegram and email.

```json
{
  "discussion": null,
  "editions": {
    "2026-12": {
      "note": "A save point marks a place in a game. On a button, a single word will do — “Save”."
    }
  }
}
```

Use `note` for one short paragraph. The optional glossary fields `term`, `translation` and `reason` must be supplied together. For a music pick, set `track` to the display title and `url` to its public SoundCloud permalink. The player only links out. No audio is downloaded.

The [site directory](../site/) contains the player scripts, styles and templates. Edit the HTML and SVG files in [templates](../site/templates/) and the artwork logic in [album_art.py](album_art.py). The two HTML files at the repository root are generated for offline use. Run the tests and generator described in [Activity](../ACTIVITY.md#updates) before committing.

Keep the generated index, artwork and `archive/calendar.json` together. The calendar stores month keys with pairs of day number and contribution count. On each refresh, GitHub replaces the last twelve months. Older months remain as last captured.

## Publishing the player

1. Choose **GitHub Actions** under **Settings → Pages → Build and deployment** for the profile repository.
2. Under **Settings → Secrets and variables → Actions → Variables**, set the repository variable `SIDE_B_PAGES` to `true`.
3. Run **Refresh the contribution calendar** on `main`. Check the deployment and the link in the Activity page. The link assumes the default project address `https://pixelmonpro.github.io/PixelmonPRO/` without a custom domain.
4. To remove the link and stop new deployments, unset the variable and run the workflow again. Unpublish an existing site separately in Pages settings.

The publishing job receives Pages and identity-token permissions. The workflow does not change repository settings. To reproduce the linked edition locally, set `SIDE_B_PAGES=true` for the generator. Run `python -B scripts/package_site.py` from the repository root with a fresh `_site/` directory, then `node scripts/motion/visit.mjs --site` for special scenes. The package keeps the public URLs of the scripts and styles at the site root.

## Seasonal poll

Enable [GitHub Discussions](https://docs.github.com/en/discussions) for the repository and create a poll in a polls category. Use the three choices **Frost**, **Ember** and **Aurora** shown in the player. Put the published discussion number in `discussion` as a positive integer and regenerate. Both the player and the activity guide link directly to that poll. Vote counts and voting are handled by GitHub. Visiting a link never casts a vote.

After reviewing the result, set the month’s `palette` field in `editions.json` to `frost`, `ember` or `aurora`. Omit this field to keep the automatic monthly colours. Set `discussion` back to `null` to close the invitation. End the poll separately on GitHub.
