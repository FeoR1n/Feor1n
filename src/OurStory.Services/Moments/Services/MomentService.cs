// Copyright (c) 2026 Keeleycenc.
// Licensed under the MIT License.
// See LICENSE file in the project root for full license information.

using Microsoft.EntityFrameworkCore;
using OurStory.Core;
using OurStory.Core.Entities;
using OurStory.Core.Models;
using OurStory.Core.Text;
using OurStory.Core.Time;
using OurStory.Data;
using OurStory.Services.HeartPoints;
using OurStory.Services.LlmAtmosphere;
using OurStory.Services.Notifications;
using OurStory.Services.Settings;

namespace OurStory.Services.Moments;

internal class MomentService(
    OurStoryDbContext db,
    ISettingsService settings,
    IMarkdownRenderer markdown,
    IHeartPointService heartPoints,
    INotificationQueue notifications,
    ILlmAtmosphereScheduler atmosphere,
    SiteClock clock) : IMomentService {
    public Task<PagedList<MomentCard>> GetPageAsync(int page, MomentViewer viewer, CancellationToken cancellationToken = default) =>
        PageAsync(Visible(viewer), new MomentSearch(Page: page), viewer, cancellationToken);

    public Task<PagedList<MomentCard>> FindAsync(
        MomentSearch search, MomentViewer viewer, CancellationToken cancellationToken = default) {
        ArgumentNullException.ThrowIfNull(search);
        return PageAsync(Matches(search, viewer), search, viewer, cancellationToken);
    }

    public async Task<IReadOnlyList<MomentMonth>> FindMonthsAsync(
        MomentSearch search, MomentViewer viewer, CancellationToken cancellationToken = default) {
        ArgumentNullException.ThrowIfNull(search);
        // Only dates and cover references cross the database boundary. A fixed
        // UTC offset would group some entries in the wrong month across DST.
        var rows = Matches(search with { Month = null, Surprise = false }, viewer)
            .OrderByDescending(m => m.MomentDate).ThenByDescending(m => m.Id)
            .Select(m => new { m.MomentDate, m.Id, m.CoverUrl });
        var months = new Dictionary<int, MomentMonth>();
        await foreach (var row in rows.AsAsyncEnumerable().WithCancellation(cancellationToken)) {
            var date = clock.ToLocal(row.MomentDate);
            if (date.Year is < 2 or > 9998) {
                continue;
            }
            var key = date.Year * 100 + date.Month;
            if (!months.TryGetValue(key, out var part)) {
                months[key] = new(date.Year, date.Month, 1, row.Id, row.CoverUrl);
            } else if (string.IsNullOrEmpty(part.CoverUrl) && !string.IsNullOrEmpty(row.CoverUrl)) {
                months[key] = part with { Count = part.Count + 1, Id = row.Id, CoverUrl = row.CoverUrl };
            } else {
                months[key] = part with { Count = part.Count + 1 };
            }
        }
        return [.. months.OrderByDescending(pair => pair.Key).Select(pair => pair.Value)];
    }

    private IQueryable<Moment> Matches(MomentSearch search, MomentViewer viewer) {
        var query = Readable(viewer);
        if (search.Surprise) {
            query = query.Where(m => m.Status == MomentStatus.Published);
        }
        if (search.PhotosOnly) {
            query = query.Where(m => !string.IsNullOrEmpty(m.CoverUrl));
        }
        if (search.Month is { } month) {
            var start = new DateTime(month.Year, month.Month, 1);
            var from = clock.ToUtc(start);
            var until = clock.ToUtc(start.AddMonths(1));
            query = query.Where(m => m.MomentDate >= from && m.MomentDate < until);
        }
        if (search.Text?.Trim() is { Length: > 0 } text) {
            // Treat punctuation in a caption as literal text, including LIKE wildcards.
            var pattern = "%" + text.Replace("!", "!!", StringComparison.Ordinal)
                .Replace("%", "!%", StringComparison.Ordinal).Replace("_", "!_", StringComparison.Ordinal) + "%";
            query = query.Where(m => EF.Functions.Like(m.Title, pattern, "!") ||
                EF.Functions.Like(m.Summary, pattern, "!") || EF.Functions.Like(m.Location, pattern, "!") ||
                EF.Functions.Like(m.Mood, pattern, "!") || EF.Functions.Like(m.Content, pattern, "!"));
        }
        return query;
    }

    private async Task<PagedList<MomentCard>> PageAsync(IQueryable<Moment> query, MomentSearch search,
        MomentViewer viewer, CancellationToken cancellationToken) {
        var site = await settings.GetAsync(cancellationToken);
        var total = await query.CountAsync(cancellationToken);
        var pageSize = search.Surprise ? 1 : site.MomentsPageSize;
        var page = search.Surprise ? 1 : Math.Max(1, search.Page);
        var ordered = search.Oldest
            ? query.OrderBy(m => m.MomentDate).ThenBy(m => m.Id)
            : query.OrderByDescending(m => m.MomentDate).ThenByDescending(m => m.Id);
        if (search.Surprise) {
            ordered = query.OrderBy(m => m.Id == search.PreviousId).ThenBy(m => EF.Functions.Random());
        }
        var moments = await ordered
            .Skip((int)Math.Min((long)(page - 1) * pageSize, total))
            .Take(pageSize)
            .Include(moment => moment.Author)
            .AsNoTracking()
            .ToListAsync(cancellationToken);

        var counts = await CommentCountsAsync(moments, cancellationToken);
        var cards = moments.Select(moment => ToCard(moment, viewer, site, counts)).ToList();

        return new PagedList<MomentCard>(cards, page, pageSize, total);
    }

    public async Task<IReadOnlyList<MomentCover>> GetReplayAsync(
        MomentViewer viewer, CancellationToken cancellationToken = default) {
        var reel = await Readable(viewer).Where(m => !string.IsNullOrEmpty(m.CoverUrl)).AsNoTracking()
            .OrderByDescending(m => m.MomentDate).ThenByDescending(m => m.Id)
            .Take(24)
            .Select(m => new MomentCover(m.Id, m.Slug, m.Title, m.MomentDate, m.CoverUrl!))
            .ToListAsync(cancellationToken);
        reel.Reverse();
        return reel;
    }

    public async Task<IReadOnlyList<MomentCover>> GetOnDayAsync(DateOnly date, MomentViewer viewer, int skip, int take,
        CancellationToken cancellationToken = default) {
        var (from, until) = clock.DayBounds(date);
        return await Readable(viewer).AsNoTracking()
            .Where(m => m.Status == MomentStatus.Published && m.MomentDate >= from && m.MomentDate < until)
            .OrderByDescending(m => m.MomentDate).ThenByDescending(m => m.Id)
            .Skip(skip).Take(take)
            .Select(m => new MomentCover(m.Id, m.Slug, m.Title, m.MomentDate, m.CoverUrl ?? ""))
            .ToArrayAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<MomentCard>> GetLatestAsync(int count, MomentViewer viewer, CancellationToken cancellationToken = default) {
        var site = await settings.GetAsync(cancellationToken);

        var moments = await Visible(viewer)
            .OrderByDescending(moment => moment.MomentDate)
            .ThenByDescending(moment => moment.Id)
            .Take(count)
            .Include(moment => moment.Author)
            .AsNoTracking()
            .ToListAsync(cancellationToken);

        var counts = await CommentCountsAsync(moments, cancellationToken);
        return [.. moments.Select(moment => ToCard(moment, viewer, site, counts))];
    }

    public Task<int> CountPublishedAsync(CancellationToken cancellationToken = default) =>
        db.Moments.CountAsync(moment => moment.Status == MomentStatus.Published, cancellationToken);

    public Task<int> CountAsync(CancellationToken cancellationToken = default) =>
        db.Moments.CountAsync(cancellationToken);

    public async Task<MomentDetail?> GetDetailAsync(string slug, MomentViewer viewer, CancellationToken cancellationToken = default) {
        var moment = await Visible(viewer)
            .Include(item => item.Author)
            .AsNoTracking()
            .FirstOrDefaultAsync(item => item.Slug == slug, cancellationToken);

        if (moment is null) {
            return null;
        }

        var site = await settings.GetAsync(cancellationToken);
        var locked = viewer.IsLockedFor(moment);
        var localDate = clock.ToLocal(moment.MomentDate);

        var previous = await Visible(viewer)
            .Where(item => item.MomentDate < moment.MomentDate)
            .OrderByDescending(item => item.MomentDate)
            .Select(item => new MomentLink(item.Title, item.Slug))
            .FirstOrDefaultAsync(cancellationToken);

        var next = await Visible(viewer)
            .Where(item => item.MomentDate > moment.MomentDate)
            .OrderBy(item => item.MomentDate)
            .Select(item => new MomentLink(item.Title, item.Slug))
            .FirstOrDefaultAsync(cancellationToken);

        var commentCount = await db.Comments
            .CountAsync(comment => comment.MomentId == moment.Id && comment.IsApproved, cancellationToken);

        return new MomentDetail {
            Id = moment.Id,
            Title = moment.Title,
            Slug = moment.Slug,
            ContentHtml = locked ? string.Empty : moment.ContentHtml,
            Mood = Fallback(moment.Mood, "日常"),
            Location = moment.Location ?? string.Empty,
            MomentDate = localDate,
            IsLocked = locked,
            IsProtected = moment.IsProtected,
            AllowComment = moment.AllowComment && !locked,
            AuthorName = AuthorName(moment, site),
            LoveDay = LoveTimeline.ElapsedDays(localDate, site.LoveStartedAt),
            CommentCount = commentCount,
            Previous = previous,
            Next = next
        };
    }

    public async Task<int?> UnlockAsync(string slug, string password, CancellationToken cancellationToken = default) {
        var moment = await db.Moments.AsNoTracking()
            .FirstOrDefaultAsync(item => item.Slug == slug, cancellationToken);

        if (moment is null || !moment.IsProtected) {
            return null;
        }

        // 访问密码是给自己人用的暗号，不是账号口令，比对明文即可
        return string.Equals(moment.Password, password, StringComparison.Ordinal) ? moment.Id : null;
    }

    public async Task<PagedList<Moment>> ListForAdminAsync(int page, int pageSize, int? authorId = null, CancellationToken cancellationToken = default) {
        page = page < 1 ? 1 : page;
        pageSize = pageSize < 1 ? 20 : pageSize;

        var query = authorId is { } id
            ? db.Moments.Where(moment => moment.AuthorId == id)
            : db.Moments;

        var total = await query.CountAsync(cancellationToken);
        var items = await query
            .OrderByDescending(moment => moment.MomentDate)
            .ThenByDescending(moment => moment.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Include(moment => moment.Author)
            .AsNoTracking()
            .ToListAsync(cancellationToken);

        return new PagedList<Moment>(items, page, pageSize, total);
    }

    public Task<Moment?> GetByIdAsync(int id, CancellationToken cancellationToken = default) =>
        db.Moments.AsNoTracking().FirstOrDefaultAsync(moment => moment.Id == id, cancellationToken);

    public async Task<Moment> CreateAsync(MomentEditModel model, int authorId, CancellationToken cancellationToken = default) {
        ArgumentNullException.ThrowIfNull(model);

        var moment = new Moment {
            AuthorId = authorId,
            CreatedAt = DateTimeOffset.UtcNow
        };

        await ApplyAsync(moment, model, cancellationToken);
        _ = db.Moments.Add(moment);
        _ = await db.SaveChangesAsync(cancellationToken);
        await AwardAsync(moment, cancellationToken);
        await NotifyAsync(moment, cancellationToken);
        Stir(moment);
        return moment;
    }

    public async Task<bool> UpdateAsync(int id, MomentEditModel model, CancellationToken cancellationToken = default) {
        ArgumentNullException.ThrowIfNull(model);

        var moment = await db.Moments.FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (moment is null) {
            return false;
        }

        var wasDraft = moment.Status == MomentStatus.Draft;

        await ApplyAsync(moment, model, cancellationToken);
        _ = await db.SaveChangesAsync(cancellationToken);

        // 只有「草稿转正」才算一次发布
        if (wasDraft) {
            await AwardAsync(moment, cancellationToken);
            await NotifyAsync(moment, cancellationToken);
            Stir(moment);
        }

        return true;
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken cancellationToken = default) {
        var moment = await db.Moments.FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (moment is null) {
            return false;
        }

        // 留言之间还有父子关系，外键设成了 Restrict，所以先按层级从下往上删
        var comments = await db.Comments.Where(comment => comment.MomentId == id).ToListAsync(cancellationToken);
        db.Comments.RemoveRange(comments.Where(comment => comment.ParentId is not null));
        db.Comments.RemoveRange(comments.Where(comment => comment.ParentId is null));
        _ = db.Moments.Remove(moment);

        _ = await db.SaveChangesAsync(cancellationToken);
        return true;
    }

    #region 私有方法

    private async Task AwardAsync(Moment moment, CancellationToken cancellationToken) {
        if (moment.Status != MomentStatus.Published) {
            return;
        }

        _ = await heartPoints.AwardDailyAsync(
            moment.AuthorId,
            HeartPointReason.MomentPublished,
            clock.TodayKey,
            cancellationToken);
    }

    private async Task NotifyAsync(Moment moment, CancellationToken cancellationToken) {
        if (moment.Status != MomentStatus.Published) {
            return;
        }

        var site = await settings.GetAsync(cancellationToken);
        var author = site.RoleName(await AuthorRoleAsync(moment.AuthorId, cancellationToken));

        var body = moment.IsProtected
            ? $"「{moment.Title}」上了锁，打开看看吧"
            : Preview(moment);

        _ = notifications.Enqueue(NotificationRequest.ToPartner(
            NotificationTopic.Moment,
            moment.AuthorId,
            new PushMessage(
                $"{author}发布了一篇点滴",
                body,
                $"/moments/{moment.Slug}",
                $"moment-{moment.Id}")));
    }

    private void Stir(Moment moment) {
        if (moment.Status != MomentStatus.Published || !moment.AllowComment) {
            return;
        }

        atmosphere.OnMomentPublished(moment.Id, moment.IsProtected);
    }

    private async Task<UserRole> AuthorRoleAsync(int authorId, CancellationToken cancellationToken) =>
        await db.Users
            .Where(user => user.Id == authorId)
            .Select(user => user.Role)
            .FirstOrDefaultAsync(cancellationToken);

    private static string Preview(Moment moment) {
        var summary = (moment.Summary ?? HtmlText.Excerpt(moment.ContentHtml, 60)).Trim();
        return summary.Length == 0 ? moment.Title : $"{moment.Title} · {summary}";
    }

    private async Task ApplyAsync(Moment moment, MomentEditModel model, CancellationToken cancellationToken) {
        moment.Title = model.Title.Trim();
        moment.Content = model.Content ?? string.Empty;
        moment.ContentHtml = markdown.ToHtml(moment.Content);
        moment.Mood = Trim(model.Mood);
        moment.Location = Trim(model.Location);
        moment.Password = Trim(model.Password);
        moment.Status = model.Status;
        moment.AllowComment = model.AllowComment;
        moment.MomentDate = clock.ToUtc(model.MomentDate);
        moment.UpdatedAt = DateTimeOffset.UtcNow;

        moment.Summary = Trim(model.Summary) ?? HtmlText.Excerpt(moment.ContentHtml, 140);
        moment.CoverUrl = Trim(model.CoverUrl) ?? NullIfEmpty(HtmlText.FirstImage(moment.ContentHtml));

        var desired = SlugFactory.Normalize(model.Slug);
        if (desired.Length == 0) {
            desired = SlugFactory.FromTitle(moment.Title, model.MomentDate);
        }

        if (!string.Equals(desired, moment.Slug, StringComparison.Ordinal)) {
            moment.Slug = await UniqueSlugAsync(desired, moment.Id, cancellationToken);
        }
    }

    private async Task<string> UniqueSlugAsync(string desired, int selfId, CancellationToken cancellationToken) {
        var candidate = desired;
        var suffix = 2;

        while (await db.Moments.AnyAsync(moment => moment.Slug == candidate && moment.Id != selfId, cancellationToken)) {
            candidate = $"{desired}-{suffix++}";
        }

        return candidate;
    }

    private IQueryable<Moment> Visible(MomentViewer viewer) =>
        viewer.IsOwner
            ? db.Moments
            : db.Moments.Where(moment => moment.Status == MomentStatus.Published);

    // Apply the same rule as MomentViewer.IsLockedFor before any matching,
    // counting, drawing or limiting. An inaccessible text cannot affect hits.
    private IQueryable<Moment> Readable(MomentViewer viewer) {
        var query = Visible(viewer);
        if (viewer.IsOwner) {
            return query;
        }
        var unlocked = viewer.UnlockedIds?.ToArray() ?? [];
        return query.Where(m => string.IsNullOrEmpty(m.Password) || unlocked.Contains(m.Id));
    }

    private async Task<Dictionary<int, int>> CommentCountsAsync(List<Moment> moments, CancellationToken cancellationToken) {
        if (moments.Count == 0) {
            return [];
        }

        var ids = moments.Select(moment => moment.Id).ToList();
        return await db.Comments
            .Where(comment => ids.Contains(comment.MomentId) && comment.IsApproved)
            .GroupBy(comment => comment.MomentId)
            .Select(group => new { MomentId = group.Key, Count = group.Count() })
            .ToDictionaryAsync(item => item.MomentId, item => item.Count, cancellationToken);
    }

    private MomentCard ToCard(Moment moment, MomentViewer viewer, SiteSettings site, Dictionary<int, int> commentCounts) {
        var locked = viewer.IsLockedFor(moment);
        var localDate = clock.ToLocal(moment.MomentDate);

        return new MomentCard {
            Id = moment.Id,
            Title = moment.Title,
            Slug = moment.Slug,
            Excerpt = locked ? "这段回忆已上锁，输入密码后才能查看" : moment.Summary ?? string.Empty,
            CoverUrl = locked ? string.Empty : moment.CoverUrl ?? string.Empty,
            Mood = Fallback(moment.Mood, "日常"),
            Location = moment.Location ?? string.Empty,
            MomentDate = localDate,
            IsLocked = locked,
            IsProtected = moment.IsProtected,
            AuthorName = AuthorName(moment, site),
            CommentCount = commentCounts.GetValueOrDefault(moment.Id),
            LoveDay = LoveTimeline.ElapsedDays(localDate, site.LoveStartedAt)
        };
    }

    private static string AuthorName(Moment moment, SiteSettings site) =>
        moment.Author is null ? "我们" : site.RoleName(moment.Author.Role);

    private static string Fallback(string? value, string fallback) =>
        string.IsNullOrWhiteSpace(value) ? fallback : value;

    private static string? Trim(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static string? NullIfEmpty(string value) =>
        string.IsNullOrWhiteSpace(value) ? null : value;

    #endregion
}
