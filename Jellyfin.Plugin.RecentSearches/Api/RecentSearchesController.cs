using System.Diagnostics.CodeAnalysis;
using Jellyfin.Plugin.RecentSearches.Data;
using Jellyfin.Plugin.RecentSearches.Web;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace Jellyfin.Plugin.RecentSearches.Api;

/// <summary>
/// The plugin's API. Every call acts for the signed-in user, nobody can read the searches of others.
/// </summary>
/// <param name="store">The search store.</param>
[ApiController]
[Authorize]
[Route("RecentSearches")]
[Produces("application/json")]
public class RecentSearchesController(SearchStore store) : ControllerBase
{
    private const int MaxTermLength = 200;

    /// <summary>Gets the script that runs in the web client.</summary>
    /// <returns>The script.</returns>
    [HttpGet("client.js")]
    [AllowAnonymous]
    [Produces("text/javascript")]
    public ActionResult GetClientScript()
    {
        // The injected tag carries the build id, so a new plugin version gets a new address.
        Response.Headers.CacheControl = Request.Query["v"] == ClientScript.Version ? "public, max-age=31536000, immutable" : "no-cache";
        return File(ClientScript.Content, "text/javascript; charset=utf-8");
    }

    /// <summary>Gets the user's recent searches.</summary>
    /// <returns>The search history.</returns>
    [HttpGet]
    public ActionResult<SearchHistory> GetSearches()
        => TryGetUser(out var userId) ? new SearchHistory(store.IsEnabled(userId), store.Get(userId)) : Forbid();

    /// <summary>Switches the user's search history on or off. Switching it off deletes the saved searches.</summary>
    /// <param name="input">The choice.</param>
    /// <returns>No content.</returns>
    [HttpPost("Enabled")]
    public ActionResult SetEnabled([FromBody] EnabledInput input)
    {
        if (!TryGetUser(out var userId))
        {
            return Forbid();
        }

        store.SetEnabled(userId, input.IsEnabled == true);
        return NoContent();
    }

    /// <summary>Remembers a search. Ignored if the user has switched the history off.</summary>
    /// <param name="input">The search.</param>
    /// <returns>No content.</returns>
    [HttpPost]
    public ActionResult AddSearch([FromBody] SearchInput input)
    {
        if (!TryGetUser(out var userId))
        {
            return Forbid();
        }

        var term = input.Term?.Trim();
        if (string.IsNullOrEmpty(term) || term.Length > MaxTermLength)
        {
            return BadRequest();
        }

        store.Add(userId, term);
        return NoContent();
    }

    /// <summary>Forgets one search.</summary>
    /// <param name="term">The search term.</param>
    /// <returns>No content.</returns>
    [HttpDelete("Term")]
    public ActionResult RemoveSearch([FromQuery] string term)
    {
        if (!TryGetUser(out var userId))
        {
            return Forbid();
        }

        store.Remove(userId, term);
        return NoContent();
    }

    /// <summary>Forgets all searches of the user.</summary>
    /// <returns>No content.</returns>
    [HttpDelete]
    public ActionResult ClearSearches()
    {
        if (!TryGetUser(out var userId))
        {
            return Forbid();
        }

        store.Clear(userId);
        return NoContent();
    }

    private bool TryGetUser([NotNullWhen(true)] out Guid userId)
        => Guid.TryParse(User.FindFirst("Jellyfin-UserId")?.Value, out userId) && userId != Guid.Empty;
}
