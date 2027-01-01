# Jellyfin Recent Searches

[English](README.md) · **Deutsch**

Ein Jellyfin-Plugin, das deine letzten Suchen auf der Suchseite anzeigt. Ein Klick wiederholt die Suche.

![Letzte Suchen auf der Suchseite von Jellyfin](docs/search.png)

- **Privat.** Jeder Nutzer hat seine eigene Liste. Sie gilt für das Konto, also auch auf anderen Geräten.
- **Nur echte Suchen.** Jellyfin sucht schon beim Tippen, das Plugin speichert aber nicht jedes halbe Wort. Gespeichert wird, wenn du ein Ergebnis öffnest, Enter drückst, die Seite verlässt oder eine neue Suche beginnst.
- **Schnell aufgeräumt.** Einzelne Suchen oder alle lassen sich löschen.
- **Abschaltbar.** Jeder Nutzer kann seinen Verlauf auf der Suchseite ausschalten. Das löscht die gespeicherten Suchen, und der Server speichert keine neuen.
- **Passt zu jedem Theme** und lässt sich im TV-Layout mit der Fernbedienung bedienen.

Für Jellyfin 12, getestet mit 12.0 und 12.4. Die Oberfläche gibt es auf Deutsch und Englisch.

## Installation

**Über den Jellyfin-Katalog**

1. *Dashboard > Plugins > Repositories verwalten* öffnen und diese Adresse hinzufügen:

   ```
   https://raw.githubusercontent.com/Paspke/jellyfin-recent-searches/main/manifest.json
   ```

2. „Recent Searches“ in der Plugin-Liste installieren.
3. Jellyfin neu starten und die Seite im Browser neu laden.

**Von Hand**

1. Die ZIP-Datei des [neuesten Releases](https://github.com/Paspke/jellyfin-recent-searches/releases/latest) herunterladen und in einen neuen Ordner `Recent Searches` im `plugins`-Ordner von Jellyfin entpacken. Im offiziellen Docker-Image ist das `/config/plugins`.
2. Jellyfin neu starten und die Seite im Browser neu laden.

## Gut zu wissen

- **Wo es funktioniert:** im Web-Client und in Apps, die ihn von deinem Server laden. Native Apps wie Android TV, Swiftfin oder Roku haben eine eigene Suche und zeigen die Liste nicht. Apps mit einer eigenen Kopie des Web-Clients laden das Plugin nicht.
- **Daten:** Die letzten 10 Suchen pro Nutzer liegen in `plugins/configurations/Jellyfin.Plugin.RecentSearches.json`. Andere Nutzer sehen sie nicht, wer Zugriff auf die Dateien des Servers hat, schon. Mit dem Nutzer werden auch seine Suchen gelöscht.
- **Technik:** Das Plugin fügt beim Ausliefern der `index.html` ein Script ein. Es ändert keine Dateien von Jellyfin. Der Web-Client muss dafür von Jellyfin selbst ausgeliefert werden.

Entwicklung und Releases: siehe [README.md](README.md#development).

## Lizenz

[GPL-3.0](LICENSE)
