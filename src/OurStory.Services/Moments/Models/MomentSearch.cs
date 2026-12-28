// Licensed under the MIT License. See LICENSE in the project root.

namespace OurStory.Services.Moments;

/// <summary>按站点时区筛选可读手记。抽取旧页时有其它结果就不重复上一页。</summary>
public sealed record MomentSearch(
    string? Text = null,
    DateOnly? Month = null,
    bool PhotosOnly = false,
    bool Oldest = false,
    int Page = 1,
    bool Surprise = false,
    int? PreviousId = null);
