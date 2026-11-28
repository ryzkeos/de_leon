using Microsoft.AspNetCore.Razor.TagHelpers;

namespace StudentTaskTracker.Ui;

[HtmlTargetElement("ui-row")]
public class UiRowTagHelper : TagHelper
{
    private static readonly HashSet<string> Allowed = new() { "start", "center", "end", "between", "around", "evenly" };

    public string Justify { get; set; } = "start";
    public bool Wrap { get; set; }

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        var justify = Allowed.Contains(Justify) ? Justify : "start";
        output.TagName = "div";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.AddClass(Wrap ? $"row row_{justify} row_wrap" : $"row row_{justify}");
    }
}
