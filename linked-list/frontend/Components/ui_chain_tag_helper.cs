using System.Text;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Razor.TagHelpers;

namespace StudentTaskTracker.Ui;

public record ChainNode(string Label, bool Done);

[HtmlTargetElement("ui-chain")]
public class UiChainTagHelper : TagHelper
{
    private static readonly HtmlEncoder Encoder = HtmlEncoder.Default;

    public IEnumerable<ChainNode> Nodes { get; set; } = Array.Empty<ChainNode>();
    public string Caption { get; set; } = "Linked list";

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        var html = new StringBuilder();
        html.Append($"<div class=\"chain_wrapper\" role=\"region\" tabindex=\"0\" aria-label=\"{Encoder.Encode(Caption)}\">");
        html.Append("<ol class=\"chain\">");
        html.Append("<li class=\"chain_end\"><span>Head</span></li>");
        var index = 0;
        foreach (var node in Nodes)
        {
            index++;
            var state = node.Done ? "Done" : "Open";
            html.Append($"<li class=\"chain_node{(node.Done ? " chain_node_done" : "")}\" title=\"{Encoder.Encode(node.Label)}\">");
            html.Append($"<span class=\"chain_index\">Node {index}</span>");
            html.Append($"<span class=\"chain_label\">{Encoder.Encode(node.Label)}</span>");
            html.Append($"<span class=\"chain_state\">{state}</span>");
            html.Append("</li>");
        }
        html.Append("<li class=\"chain_end\"><span>Null</span></li>");
        html.Append("</ol></div>");
        output.TagName = null;
        output.Content.SetHtmlContent(html.ToString());
    }
}
