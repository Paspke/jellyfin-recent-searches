using Jellyfin.Data.Events.Users;
using MediaBrowser.Controller.Events;

namespace Jellyfin.Plugin.RecentSearches.Data;

/// <summary>
/// Removes a user's searches when the user is deleted.
/// </summary>
/// <param name="store">The search store.</param>
public class UserDeletedCleanup(SearchStore store) : IEventConsumer<UserDeletedEventArgs>
{
    /// <inheritdoc />
    public Task OnEvent(UserDeletedEventArgs eventArgs)
    {
        store.RemoveUser(eventArgs.Argument.Id);
        return Task.CompletedTask;
    }
}
