#!/bin/sh
# Builds the plugin. Uses the local .NET 10 SDK, or Docker if there is none.
# Result: dist/recent-searches_<version>.zip
set -eu
cd "$(dirname "$0")/.."
project=Jellyfin.Plugin.RecentSearches
version=$(sed -n 's:.*<Version>\(.*\)</Version>.*:\1:p' $project/$project.csproj)

rm -rf dist
if dotnet --list-sdks 2>/dev/null | grep -q '^10\.'; then
    dotnet publish $project -c Release -o dist/build
else
    docker run --rm -v "$PWD":/src -v recent-searches-nuget:/root/.nuget -w /src \
        mcr.microsoft.com/dotnet/sdk:10.0 dotnet publish $project -c Release -o dist/build
fi

mkdir -p "dist/Recent Searches_$version"
cp dist/build/$project.dll docs/cover.png "dist/Recent Searches_$version/"
# Without this file Jellyfin cannot tell which of two manually copied versions is newer.
guid=$(sed -n 's/.*Guid.Parse("\(.*\)").*/\1/p' $project/Plugin.cs)
abi=$(sed -n 's/.*Include="Jellyfin.Controller" Version="\([^"]*\)".*/\1/p' $project/$project.csproj)
cat > "dist/Recent Searches_$version/meta.json" <<EOF
{
  "guid": "$guid",
  "name": "Recent Searches",
  "version": "$version",
  "targetAbi": "$abi.0",
  "category": "General",
  "overview": "Shows each user's recent searches on the search page.",
  "description": "Shows each user's recent searches on the search page.",
  "owner": "",
  "changelog": "",
  "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "status": "Active",
  "autoUpdate": true,
  "imagePath": "cover.png",
  "assemblies": []
}
EOF
(cd "dist/Recent Searches_$version" && zip -q -X "../recent-searches_$version.zip" $project.dll cover.png meta.json)
echo "dist/recent-searches_$version.zip"
