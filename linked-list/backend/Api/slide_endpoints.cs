using Microsoft.EntityFrameworkCore;
using StudentTaskTracker.Data;
using StudentTaskTracker.Domain;
using StudentTaskTracker.Services;

namespace StudentTaskTracker.Api;

public record SlideDto(string Id, string? Title, string? Body, string? Next, string? Sport = null, string? Layout = null);
public record SlideDeck(string? Head, List<SlideDto>? Nodes);

public static class SlideEndpoints
{
    public static void MapSlideEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/slides").RequireAuthorization();

        group.MapGet("", async (HttpContext http, AppDbContext db) =>
        {
            var userId = http.User.Id();
            var rows = await db.Slides.AsNoTracking().Where(s => s.UserId == userId).ToListAsync();
            var head = rows.FirstOrDefault(r => r.IsHead)?.Id;
            return Results.Ok(new
            {
                head,
                nodes = rows.Select(r => new { id = r.Id, title = r.Title, body = r.Body, sport = r.Sport, layout = r.Layout, next = r.NextId })
            });
        });

        group.MapPut("", async (SlideDeck deck, HttpContext http, AppDbContext db) =>
        {
            var userId = http.User.Id();
            var nodes = deck.Nodes ?? new List<SlideDto>();
            if (nodes.Count > 200) return Results.BadRequest();
            var ids = nodes.Select(n => n.Id).ToHashSet();
            if (ids.Count != nodes.Count || nodes.Any(n => string.IsNullOrWhiteSpace(n.Id) || n.Id.Length > 40)) return Results.BadRequest();

            await using var tx = await db.Database.BeginTransactionAsync();
            await db.Slides.Where(s => s.UserId == userId).ExecuteDeleteAsync();
            foreach (var n in nodes)
            {
                db.Slides.Add(new SlideNode
                {
                    UserId = userId,
                    Id = n.Id,
                    Title = Clip(n.Title, 200),
                    Body = Clip(n.Body, 4000),
                    Sport = Clip(n.Sport, 40),
                    Layout = Clip(n.Layout, 40),
                    NextId = n.Next is not null && ids.Contains(n.Next) ? n.Next : null,
                    IsHead = n.Id == deck.Head
                });
            }
            await db.SaveChangesAsync();
            await tx.CommitAsync();
            return Results.NoContent();
        });
    }

    private static string Clip(string? value, int max) =>
        string.IsNullOrEmpty(value) ? "" : value.Length > max ? value[..max] : value;
}
