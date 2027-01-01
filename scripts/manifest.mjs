// Adds the built version to manifest.json, the file that Jellyfin reads as a plugin repository.
// Usage: node scripts/manifest.mjs <download url of the zip> [changelog]
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const [ sourceUrl, changelog = '' ] = process.argv.slice(2);
if (!sourceUrl) throw new Error('The download URL is missing');

const project = readFileSync('Jellyfin.Plugin.RecentSearches/Jellyfin.Plugin.RecentSearches.csproj', 'utf8');
const plugin = readFileSync('Jellyfin.Plugin.RecentSearches/Plugin.cs', 'utf8');
const version = /<Version>(.+)<\/Version>/.exec(project)[1];
const abi = /Include="Jellyfin\.Controller" Version="(.+?)"/.exec(project)[1];

const manifest = existsSync('manifest.json') ? JSON.parse(readFileSync('manifest.json', 'utf8')) : [ { versions: [] } ];
const versions = manifest[0].versions.filter(entry => entry.version !== version);
versions.unshift({
    version,
    changelog,
    targetAbi: `${abi}.0`,
    sourceUrl,
    checksum: createHash('md5').update(readFileSync(`dist/recent-searches_${version}.zip`)).digest('hex'),
    timestamp: new Date().toISOString().replace(/\.\d+Z$/, 'Z')
});

writeFileSync('manifest.json', JSON.stringify([ {
    guid: /Guid\.Parse\("(.+?)"\)/.exec(plugin)[1],
    name: 'Recent Searches',
    overview: 'Shows each user\'s recent searches on the search page.',
    description: 'Jellyfin forgets what you searched for. This plugin lists your recent searches on the search page, so you can repeat them with one click. Every user has a private list that follows the account.',
    owner: process.env.GITHUB_REPOSITORY_OWNER || 'local',
    category: 'General',
    imageUrl: `https://raw.githubusercontent.com/${process.env.GITHUB_REPOSITORY || 'Paspke/jellyfin-recent-searches'}/main/docs/cover.png`,
    versions
} ], null, 4) + '\n');
