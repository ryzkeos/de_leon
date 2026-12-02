using System.Data;
using Microsoft.EntityFrameworkCore;

namespace StudentTaskTracker.Data;

public static class SchemaUpgrade
{
    private static readonly (string Column, string Type)[] ProfileColumns =
    {
        ("AvatarFileName", "TEXT"),
        ("AvatarOriginalName", "TEXT"),
        ("AvatarSize", "INTEGER")
    };

    public static void Run(AppDbContext db)
    {
        var connection = db.Database.GetDbConnection();
        var wasOpen = connection.State == ConnectionState.Open;
        if (!wasOpen) connection.Open();

        var existing = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        using (var command = connection.CreateCommand())
        {
            command.CommandText = "PRAGMA table_info('Profiles')";
            using var reader = command.ExecuteReader();
            while (reader.Read()) existing.Add(reader.GetString(1));
        }
        if (!wasOpen) connection.Close();

        db.Database.ExecuteSqlRaw("CREATE TABLE IF NOT EXISTS Slides (UserId INTEGER NOT NULL, Id TEXT NOT NULL, Title TEXT NOT NULL, Body TEXT NOT NULL, Sport TEXT NOT NULL DEFAULT '', Layout TEXT NOT NULL DEFAULT '', Status TEXT NOT NULL DEFAULT 'pending', NextId TEXT NULL, IsHead INTEGER NOT NULL, PRIMARY KEY (UserId, Id))");

        var slideColumns = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var slideConnection = db.Database.GetDbConnection();
        var slideOpen = slideConnection.State == ConnectionState.Open;
        if (!slideOpen) slideConnection.Open();
        using (var command = slideConnection.CreateCommand())
        {
            command.CommandText = "PRAGMA table_info('Slides')";
            using var reader = command.ExecuteReader();
            while (reader.Read()) slideColumns.Add(reader.GetString(1));
        }
        if (!slideOpen) slideConnection.Close();
        foreach (var column in new[] { "Sport", "Layout" })
        {
            if (slideColumns.Contains(column)) continue;
            db.Database.ExecuteSqlRaw($"ALTER TABLE Slides ADD COLUMN {column} TEXT NOT NULL DEFAULT ''");
        }

        if (!slideColumns.Contains("Status")) db.Database.ExecuteSqlRaw("ALTER TABLE Slides ADD COLUMN Status TEXT NOT NULL DEFAULT 'pending'");

        foreach (var (column, type) in ProfileColumns)
        {
            if (existing.Contains(column)) continue;
            db.Database.ExecuteSqlRaw($"ALTER TABLE Profiles ADD COLUMN {column} {type} NULL");
        }
    }
}
