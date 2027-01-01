using Jellyfin.Data.Events.Users;
using Jellyfin.Plugin.RecentSearches.Data;
using Jellyfin.Plugin.RecentSearches.Web;
using MediaBrowser.Controller;
using MediaBrowser.Controller.Events;
using MediaBrowser.Controller.Plugins;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;

namespace Jellyfin.Plugin.RecentSearches;

/// <summary>
/// Registers the plugin's services.
/// </summary>
public class ServiceRegistrator : IPluginServiceRegistrator
{
    /// <inheritdoc />
    public void RegisterServices(IServiceCollection serviceCollection, IServerApplicationHost applicationHost)
    {
        serviceCollection.AddSingleton<SearchStore>();
        serviceCollection.AddSingleton<IStartupFilter, ScriptInjectionFilter>();
        serviceCollection.AddScoped<IEventConsumer<UserDeletedEventArgs>, UserDeletedCleanup>();
    }
}
