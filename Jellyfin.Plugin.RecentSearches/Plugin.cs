using MediaBrowser.Common.Configuration;
using MediaBrowser.Common.Plugins;
using MediaBrowser.Model.Plugins;
using MediaBrowser.Model.Serialization;

namespace Jellyfin.Plugin.RecentSearches;

/// <summary>
/// The Recent Searches plugin. The searches live in <see cref="Data.SearchStore"/>, not in the plugin configuration.
/// </summary>
/// <param name="applicationPaths">The application paths.</param>
/// <param name="xmlSerializer">The XML serializer.</param>
public class Plugin(IApplicationPaths applicationPaths, IXmlSerializer xmlSerializer)
    : BasePlugin<BasePluginConfiguration>(applicationPaths, xmlSerializer)
{
    /// <inheritdoc />
    public override string Name => "Recent Searches";

    /// <inheritdoc />
    public override string Description => "Shows each user's recent searches on the search page.";

    /// <inheritdoc />
    public override Guid Id => Guid.Parse("c56e5904-3402-4a54-98f5-cd96c94cec07");
}
