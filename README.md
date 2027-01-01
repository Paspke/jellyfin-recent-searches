# Jellyfin Recent Searches

**English** · [Deutsch](README.de.md)

A Jellyfin plugin that shows your recent searches on the search page. One click repeats a search.

![Recent searches on the Jellyfin search page](docs/search.png)

- **Private.** Every user has their own list. It follows the account to other devices.
- **Only real searches.** Jellyfin searches while you type, the plugin does not save every half-typed word. A search is saved when you open a result, press Enter, leave the page or start a new search.
- **Easy to clean up.** Remove single searches or all of them.
- **Optional.** Every user can turn their history off on the search page. That deletes the saved searches, and the server saves no new ones.
- **Fits every theme** and works with a remote control in the TV layout.

Made for Jellyfin 12, tested with 12.0 and 12.4. The interface is available in English and German.

## Installation

**From the Jellyfin catalog**

1. Open *Dashboard > Plugins > Manage Repositories* and add this address:

   ```
   https://raw.githubusercontent.com/Paspke/jellyfin-recent-searches/main/manifest.json
   ```

2. Install "Recent Searches" from the plugin list.
3. Restart Jellyfin and reload the page in your browser.

**By hand**

1. Download the ZIP file of the [latest release](https://github.com/Paspke/jellyfin-recent-searches/releases/latest) and unpack it into a new folder `Recent Searches` inside Jellyfin's `plugins` folder. In the official Docker image that is `/config/plugins`.
2. Restart Jellyfin and reload the page in your browser.

## Good to know

- **Where it works:** in the web client and in apps that load it from your server. Native apps such as Android TV, Swiftfin or Roku have their own search page and do not show the list. Apps that bring their own copy of the web client do not load the plugin.
- **Data:** the last 10 searches per user are stored in `plugins/configurations/Jellyfin.Plugin.RecentSearches.json`. Other users cannot see them, but anyone with access to the server's files can. They are deleted together with the user.
- **How it works:** the plugin adds a script to the `index.html` while it is being sent. No Jellyfin files are changed. This needs a web client that is served by Jellyfin itself.

## Development

You need Docker and Node.js. The .NET 10 SDK is optional.

```sh
npm ci && npx playwright install chromium
npm run build   # dist/recent-searches_<version>.zip
npm test        # starts test servers in Docker, other version: JELLYFIN_VERSION=12.0 npm test
npm run dev     # test server to try things out, login: admin / test-password
npm run cover   # redraws docs/cover.png
```

To release, set `<Version>` in the `.csproj`, commit, and push a matching tag such as `v1.0.0.0`. The *Release* workflow tests, builds, publishes the ZIP file and adds the version to `manifest.json`, the plugin repository for the Jellyfin catalog.

## Credits

The cover uses the colors of Glassly and the Figtree font (OFL).

## License

[GPL-3.0](LICENSE)
