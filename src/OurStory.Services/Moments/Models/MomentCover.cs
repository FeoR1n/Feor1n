// Licensed under the MIT License. See LICENSE in the project root.

namespace OurStory.Services.Moments;

/// <summary>照片漫游只读取定位手记和显示封面需要的字段。</summary>
public sealed record MomentCover(int Id, string Slug, string Title, DateTimeOffset Date, string Image);
