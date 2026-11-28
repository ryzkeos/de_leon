using Microsoft.EntityFrameworkCore;
using StudentTaskTracker.Domain;
using StudentTaskTracker.Services;

namespace StudentTaskTracker.Data;

public static class SeedData
{
    public static void Run(AppDbContext db, PasswordService passwords, IConfiguration config, ILogger logger)
    {
        SeedAdmin(db, passwords, config, logger);
        if (config.GetValue("Seed:SampleData", true)) SeedAcademics(db);
    }

    private static void SeedAdmin(AppDbContext db, PasswordService passwords, IConfiguration config, ILogger logger)
    {
        if (db.Users.Any(u => u.Role == UserRole.Admin)) return;

        var email = (config["Seed:AdminEmail"] ?? "admin@school.local").Trim().ToLowerInvariant();
        var password = config["Seed:AdminPassword"];
        var generated = string.IsNullOrWhiteSpace(password);
        if (generated) password = PasswordService.Generate();

        db.Users.Add(new AppUser
        {
            Email = email,
            PasswordHash = passwords.Hash(password!),
            FirstName = "System",
            LastName = "Admin",
            Role = UserRole.Admin,
            IsActive = true,
            CreatedAtUtc = DateTime.UtcNow,
            Profile = new UserProfile { SchoolNumber = "ADMIN-001", Department = "Administration" }
        });
        db.SaveChanges();

        if (generated)
        {
            logger.LogWarning("First admin created. Email: {Email} Password: {Password} (shown once, change it after login)", email, password);
        }
        else
        {
            logger.LogInformation("First admin created with email {Email}.", email);
        }
    }

    private static void SeedAcademics(AppDbContext db)
    {
        if (db.Terms.Any()) return;

        var program = new AcademicProgram { Code = "BSIT", Name = "Bachelor of Science in Information Technology" };
        db.Programs.Add(program);
        db.Programs.Add(new AcademicProgram { Code = "BSCS", Name = "Bachelor of Science in Computer Science" });
        db.SaveChanges();

        db.Sections.Add(new Section { ProgramId = program.Id, YearLevel = 2, Name = "A" });
        db.Sections.Add(new Section { ProgramId = program.Id, YearLevel = 2, Name = "B" });

        var year = DateTime.UtcNow.Year;
        var term = new Term
        {
            Name = $"First Semester {year}-{year + 1}",
            StartDate = new DateOnly(year, 8, 11),
            EndDate = new DateOnly(year, 12, 19),
            IsCurrent = true
        };
        db.Terms.Add(term);
        db.SaveChanges();

        db.Subjects.AddRange(
            new Subject { TermId = term.Id, Code = "DSA101", Name = "Data Structures and Algorithms", Units = 3, Color = "#4f8cff" },
            new Subject { TermId = term.Id, Code = "DBS101", Name = "Database Systems", Units = 3, Color = "#1fb5a3" },
            new Subject { TermId = term.Id, Code = "WEB101", Name = "Web Development", Units = 3, Color = "#e0a43a" });
        db.SaveChanges();
    }
}
