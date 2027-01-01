using System.ComponentModel.DataAnnotations;

namespace Jellyfin.Plugin.RecentSearches.Api;

/// <summary>Switches the search history on or off.</summary>
/// <param name="IsEnabled">Whether searches are saved from now on.</param>
public record EnabledInput([Required] bool? IsEnabled);
