using StudentTaskTracker.Domain;

namespace StudentTaskTracker.Services;

public class SubtaskChain
{
    private readonly TaskItem task;
    private readonly Dictionary<int, SubtaskItem> nodes;

    public SubtaskChain(TaskItem task)
    {
        this.task = task;
        nodes = task.Subtasks.ToDictionary(s => s.Id);
    }

    public SubtaskItem? Head => Find(task.HeadSubtaskId);

    public SubtaskItem? Tail
    {
        get
        {
            SubtaskItem? last = null;
            foreach (var node in Walk()) last = node;
            return last;
        }
    }

    public int Count => Walk().Count();

    public IEnumerable<SubtaskItem> Walk()
    {
        var seen = new HashSet<int>();
        for (var node = Head; node is not null && seen.Add(node.Id); node = Find(node.NextId))
        {
            yield return node;
        }
    }

    public void Append(SubtaskItem node)
    {
        node.NextId = null;
        nodes[node.Id] = node;
        var tail = Tail;
        if (tail is null) task.HeadSubtaskId = node.Id;
        else tail.NextId = node.Id;
    }

    public bool Remove(int id)
    {
        SubtaskItem? previous = null;
        foreach (var node in Walk())
        {
            if (node.Id == id)
            {
                if (previous is null) task.HeadSubtaskId = node.NextId;
                else previous.NextId = node.NextId;
                node.NextId = null;
                nodes.Remove(id);
                return true;
            }
            previous = node;
        }
        return false;
    }

    public bool MoveLater(int id)
    {
        SubtaskItem? previous = null;
        foreach (var node in Walk())
        {
            if (node.Id == id)
            {
                var next = Find(node.NextId);
                if (next is null) return false;
                node.NextId = next.NextId;
                next.NextId = node.Id;
                if (previous is null) task.HeadSubtaskId = next.Id;
                else previous.NextId = next.Id;
                return true;
            }
            previous = node;
        }
        return false;
    }

    public bool MoveEarlier(int id)
    {
        SubtaskItem? previous = null;
        foreach (var node in Walk())
        {
            if (node.Id == id) return previous is not null && MoveLater(previous.Id);
            previous = node;
        }
        return false;
    }

    private SubtaskItem? Find(int? id) =>
        id is int key && nodes.TryGetValue(key, out var node) ? node : null;
}
