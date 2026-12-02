using Microsoft.EntityFrameworkCore;
using StudentTaskTracker.Data;
using StudentTaskTracker.Domain;
using StudentTaskTracker.Services;

namespace StudentTaskTracker.Api;

public record SlideDto(string Id, string? Title, string? Body, string? Next, string? Sport = null, string? Layout = null);
public record SlideDeck(string? Head, List<SlideDto>? Nodes);
public record SlideReview(int UserId, string Id, bool Approve, string? Title, string? Body, string? Sport, string? Layout);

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
                nodes = rows.Select(r => new { id = r.Id, title = r.Title, body = r.Body, sport = r.Sport, layout = r.Layout, status = r.Status, next = r.NextId })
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
            var old = await db.Slides.AsNoTracking().Where(s => s.UserId == userId).ToDictionaryAsync(s => s.Id);
            var isAdmin = http.User.IsAdmin();
            await db.Slides.Where(s => s.UserId == userId).ExecuteDeleteAsync();
            foreach (var n in nodes)
            {
                var slide = new SlideNode
                {
                    UserId = userId,
                    Id = n.Id,
                    Title = Clip(n.Title, 200),
                    Body = Clip(n.Body, 4000),
                    Sport = Clip(n.Sport, 40),
                    Layout = Clip(n.Layout, 40),
                    NextId = n.Next is not null && ids.Contains(n.Next) ? n.Next : null,
                    IsHead = n.Id == deck.Head
                };
                slide.Status = isAdmin ? "approved"
                    : old.TryGetValue(n.Id, out var prev) && SameContent(prev, slide.Title, slide.Body, slide.Sport, slide.Layout) ? prev.Status
                    : "pending";
                db.Slides.Add(slide);
            }
            await db.SaveChangesAsync();
            await tx.CommitAsync();
            return Results.NoContent();
        });

        var review = group.MapGroup("/review").RequireAuthorization("AdminOnly");

        review.MapGet("", async (AppDbContext db) =>
        {
            var rows = await db.Slides.AsNoTracking().Where(s => s.Status == "pending" && (s.Title != "" || s.Body != "")).ToListAsync();
            var ids = rows.Select(r => r.UserId).Distinct().ToList();
            var owners = (await db.Users.AsNoTracking().Where(u => ids.Contains(u.Id)).ToListAsync()).ToDictionary(u => u.Id, u => u.FullName);
            return Results.Ok(rows.Select(r => new { userId = r.UserId, owner = owners.GetValueOrDefault(r.UserId, "Unknown"), id = r.Id, title = r.Title, body = r.Body, sport = r.Sport, layout = r.Layout }));
        });

        review.MapPost("", async (SlideReview input, AppDbContext db) =>
        {
            var slide = await db.Slides.FirstOrDefaultAsync(s => s.UserId == input.UserId && s.Id == input.Id);
            if (slide is null) return Results.NotFound();
            if (!SameContent(slide, input.Title ?? "", input.Body ?? "", input.Sport ?? "", input.Layout ?? "")) return Results.Conflict();
            slide.Status = input.Approve ? "approved" : "rejected";
            await db.SaveChangesAsync();
            return Results.NoContent();
        });
    }

    private static bool SameContent(SlideNode s, string title, string body, string sport, string layout) =>
        s.Title == title && s.Body == body && s.Sport == sport && s.Layout == layout;

    private static string Clip(string? value, int max) =>
        string.IsNullOrEmpty(value) ? "" : value.Length > max ? value[..max] : value;
}
