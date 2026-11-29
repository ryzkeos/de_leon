using System.Data;
using System.Data.Common;
using Microsoft.EntityFrameworkCore;

namespace StudentTaskTracker.Data;

public static class SchemaUpgrade
{
    public static void Run(AppDbContext db)
    {
        var connection = db.Database.GetDbConnection();
        var wasOpen = connection.State == ConnectionState.Open;
        if (!wasOpen) connection.Open();
        try
        {
            AddMissing(db, connection, "Profiles", ("AvatarFileName", "TEXT"), ("AvatarOriginalName", "TEXT"), ("AvatarSize", "INTEGER"));
            AddMissing(db, connection, "Tasks", ("HeadSubtaskId", "INTEGER"));
            AddMissing(db, connection, "Subtasks", ("NextId", "INTEGER"));
            LinkLegacySubtasks(db, connection);
        }
        finally
        {
            if (!wasOpen) connection.Close();
        }
    }

    private static HashSet<string> Columns(DbConnection connection, string table)
    {
        var columns = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        using var command = connection.CreateCommand();
        command.CommandText = $"PRAGMA table_info('{table}')";
        using var reader = command.ExecuteReader();
        while (reader.Read()) columns.Add(reader.GetString(1));
        return columns;
    }

    private static void AddMissing(AppDbContext db, DbConnection connection, string table, params (string Column, string Type)[] wanted)
    {
        var existing = Columns(connection, table);
        foreach (var (column, type) in wanted)
        {
            if (existing.Contains(column)) continue;
            db.Database.ExecuteSqlRaw($"ALTER TABLE {table} ADD COLUMN {column} {type} NULL");
        }
    }

    private static void LinkLegacySubtasks(AppDbContext db, DbConnection connection)
    {
        if (!Columns(connection, "Subtasks").Contains("SortOrder")) return;

        var byTask = new Dictionary<int, List<int>>();
        using (var command = connection.CreateCommand())
        {
            command.CommandText = "SELECT TaskId, Id FROM Subtasks ORDER BY TaskId, SortOrder, Id";
            using var reader = command.ExecuteReader();
            while (reader.Read())
            {
                var taskId = reader.GetInt32(0);
                if (!byTask.TryGetValue(taskId, out var ids)) byTask[taskId] = ids = new List<int>();
                ids.Add(reader.GetInt32(1));
            }
        }

        foreach (var (taskId, ids) in byTask)
        {
            db.Database.ExecuteSqlRaw("UPDATE Tasks SET HeadSubtaskId = {0} WHERE Id = {1}", ids[0], taskId);
            for (var i = 0; i < ids.Count; i++)
            {
                object next = i + 1 < ids.Count ? ids[i + 1] : DBNull.Value;
                db.Database.ExecuteSqlRaw("UPDATE Subtasks SET NextId = {0} WHERE Id = {1}", next, ids[i]);
            }
        }

        db.Database.ExecuteSqlRaw("ALTER TABLE Subtasks DROP COLUMN SortOrder");
    }
}
