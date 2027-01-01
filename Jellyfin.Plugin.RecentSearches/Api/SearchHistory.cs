namespace Jellyfin.Plugin.RecentSearches.Api;

/// <summary>A user's search history.</summary>
/// <param name="IsEnabled">Whether searches are saved for the user.</param>
/// <param name="Terms">The search terms, newest first.</param>
public record SearchHistory(bool IsEnabled, IReadOnlyList<string> Terms);
