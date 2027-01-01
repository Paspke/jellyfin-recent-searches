namespace Jellyfin.Plugin.RecentSearches.Api;

/// <summary>A search to remember.</summary>
/// <param name="Term">The search term.</param>
public record SearchInput(string? Term);
