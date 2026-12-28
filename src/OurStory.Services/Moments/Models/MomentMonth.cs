// Licensed under the MIT License. See LICENSE in the project root.

namespace OurStory.Services.Moments;

/// <summary>邮册只保留每月的匹配数和一张可见封面。</summary>
public sealed record MomentMonth(int Year, int Month, int Count, int Id, string? CoverUrl);
