using System.Text.Encodings.Web;
using System.Text.Json;
using MediaBrowser.Common.Configuration;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.RecentSearches.Data;

/// <summary>
/// Keeps the recent searches of all users in one JSON file.
/// </summary>
public sealed class SearchStore
{
    /// <summary>The number of searches that are kept per user.</summary>
    public const int MaxSearches = 10;

    private static readonly JsonSerializerOptions _jsonOptions = new() { WriteIndented = true, Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping };

    private readonly Lock _lock = new();
    private readonly string _path;
    private readonly ILogger<SearchStore> _logger;

    // Null instead of a list: the user has switched the history off.
    private readonly Dictionary<Guid, List<string>?> _searches;

    /// <summary>
    /// Initializes a new instance of the <see cref="SearchStore"/> class.
    /// </summary>
    /// <param name="applicationPaths">The application paths.</param>
    /// <param name="logger">The logger.</param>
    public SearchStore(IApplicationPaths applicationPaths, ILogger<SearchStore> logger)
    {
        // Not the plugin's own folder: that one is replaced on every plugin update.
        _path = Path.Combine(applicationPaths.PluginConfigurationsPath, "Jellyfin.Plugin.RecentSearches.json");
        _logger = logger;
        _searches = Load();
    }

    /// <summary>
    /// Gets a user's searches.
    /// </summary>
    /// <param name="userId">The user id.</param>
    /// <returns>The search terms, newest first.</returns>
    public IReadOnlyList<string> Get(Guid userId)
    {
        lock (_lock)
        {
            return _searches.TryGetValue(userId, out var terms) && terms is not null ? [.. terms] : [];
        }
    }

    /// <summary>
    /// Checks whether a user's searches are saved.
    /// </summary>
    /// <param name="userId">The user id.</param>
    /// <returns>False if the user has switched the history off.</returns>
    public bool IsEnabled(Guid userId)
    {
        lock (_lock)
        {
            return !_searches.TryGetValue(userId, out var terms) || terms is not null;
        }
    }

    /// <summary>
    /// Switches the history on or off for a user. Switching it off deletes the saved searches.
    /// </summary>
    /// <param name="userId">The user id.</param>
    /// <param name="enabled">Whether searches are saved from now on.</param>
    public void SetEnabled(Guid userId, bool enabled)
    {
        lock (_lock)
        {
            if (enabled == IsEnabled(userId))
            {
                return;
            }

            if (enabled)
            {
                _searches.Remove(userId);
            }
            else
            {
                _searches[userId] = null;
            }

            Write();
        }
    }

    /// <summary>
    /// Puts a search at the top of a user's list. A term that only differs in case is replaced.
    /// Does nothing if the user has switched the history off.
    /// </summary>
    /// <param name="userId">The user id.</param>
    /// <param name="term">The search term.</param>
    public void Add(Guid userId, string term)
    {
        lock (_lock)
        {
            if (!_searches.TryGetValue(userId, out var terms))
            {
                _searches[userId] = terms = [];
            }

            if (terms is null)
            {
                return;
            }

            terms.RemoveAll(t => IsSame(t, term));
            terms.Insert(0, term);
            if (terms.Count > MaxSearches)
            {
                terms.RemoveRange(MaxSearches, terms.Count - MaxSearches);
            }

            Write();
        }
    }

    /// <summary>
    /// Removes one search of a user.
    /// </summary>
    /// <param name="userId">The user id.</param>
    /// <param name="term">The search term.</param>
    public void Remove(Guid userId, string term)
    {
        lock (_lock)
        {
            if (_searches.TryGetValue(userId, out var terms) && terms?.RemoveAll(t => IsSame(t, term)) > 0)
            {
                Write();
            }
        }
    }

    /// <summary>
    /// Removes all searches of a user. The history stays on or off.
    /// </summary>
    /// <param name="userId">The user id.</param>
    public void Clear(Guid userId)
    {
        lock (_lock)
        {
            if (IsEnabled(userId) && _searches.Remove(userId))
            {
                Write();
            }
        }
    }

    /// <summary>
    /// Removes everything about a deleted user.
    /// </summary>
    /// <param name="userId">The user id.</param>
    public void RemoveUser(Guid userId)
    {
        lock (_lock)
        {
            if (_searches.Remove(userId))
            {
                Write();
            }
        }
    }

    private static bool IsSame(string a, string b) => string.Equals(a, b, StringComparison.OrdinalIgnoreCase);

    private Dictionary<Guid, List<string>?> Load()
    {
        if (!File.Exists(_path))
        {
            return [];
        }

        try
        {
            using var stream = File.OpenRead(_path);
            return JsonSerializer.Deserialize<Dictionary<Guid, List<string>?>>(stream, _jsonOptions) ?? [];
        }
        catch (JsonException ex)
        {
            // Keep the unreadable file so that the next save does not destroy it.
            var backup = $"{_path}.broken-{DateTime.UtcNow:yyyyMMddHHmmss}";
            File.Move(_path, backup);
            _logger.LogError(ex, "Could not read the recent searches. The file was moved to {Backup} and the lists start empty", backup);
            return [];
        }
    }

    private void Write()
    {
        Directory.CreateDirectory(Path.GetDirectoryName(_path)!);
        var temp = _path + ".tmp";
        File.WriteAllBytes(temp, JsonSerializer.SerializeToUtf8Bytes(_searches, _jsonOptions));
        File.Move(temp, _path, true);
    }
}
