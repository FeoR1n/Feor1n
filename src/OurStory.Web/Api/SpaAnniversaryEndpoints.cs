// Copyright (c) 2026 Keeleycenc.
// Licensed under the MIT License.
// See LICENSE file in the project root for full license information.

using Microsoft.EntityFrameworkCore;
using OurStory.Core;
using OurStory.Core.Entities;
using OurStory.Core.Models;
using OurStory.Core.Time;
using OurStory.Data;
using OurStory.Services.Anniversaries;
using OurStory.Services.Storage;
using OurStory.Web.Infrastructure;

namespace OurStory.Web.Api;

/// <summary>
/// 纪念日的 SPA 接口：总览、时间轴、即将到来、公历/农历月历与完整故事。
/// 逻辑从原 Razor 页模型移植，载荷形状保持一致。
/// </summary>
public static class SpaAnniversaryEndpoints {
    public static void MapSpaAnniversaryEndpoints(this WebApplication app) {
        ArgumentNullException.ThrowIfNull(app);

        _ = app.MapGet("/api/anniversaries", async (
            bool? summary,
            HttpContext context,
            OurStoryDbContext db,
            IAnniversaryService anniversaries,
            SiteClock clock,
            MediaUrls media,
            CancellationToken cancellationToken) => {
                var today = clock.Today;
                if (summary == true) {
                    var candidates = Visible(db, context.User.IsOwner())
                        .Where(item => item.RepeatYearly || item.AnniversaryDate >= today)
                        .OrderBy(item => item.AnniversaryDate).ThenBy(item => item.Id);
                    var dates = await Dates(candidates).ToListAsync(cancellationToken);
                    var next = dates.Select(item => AnniversaryTimeline.Calculate(item, today))
                        .Where(item => item.DaysUntil >= 0).MinBy(item => item.DaysUntil);
                    return Results.Json(new {
                        today,
                        next = next is null ? null : new {
                            next.Id, next.Title, next.IsToday, next.DaysUntil, next.NextDate, next.OriginalDate
                        }
                    });
                }
                var items = await anniversaries.GetForViewerAsync(context.User.IsOwner(), cancellationToken);
                var privateCount = await anniversaries.CountPrivateAsync(cancellationToken);

                return Results.Json(new {
                    today = today.ToString("yyyy-MM-dd"),
                    privateCount,
                    items = items.Select(item => SpaPayloads.MapAnniversary(item, today, media)).ToArray()
                });
            });

        _ = app.MapGet("/api/anniversaries/timeline", async (
            HttpContext context,
            int? skip,
            int? take,
            bool? compact,
            OurStoryDbContext db,
            IAnniversaryService anniversaries,
            SiteClock clock,
            MediaUrls media,
            CancellationToken cancellationToken) => {
                var today = clock.Today;
                if (compact == true) {
                    return await ListPageAsync(Visible(db, context.User.IsOwner()), today, media,
                        skip ?? 0, take ?? 10, upcoming: false, cancellationToken);
                }
                var source = (await anniversaries.GetForViewerAsync(context.User.IsOwner(), cancellationToken))
                    .OrderByDescending(item => item.OriginalDate)
                    .ThenByDescending(item => item.Id)
                    .ToArray();
                return Results.Json(Page(source, today, media, skip ?? 0, take ?? 10));
            });

        _ = app.MapGet("/api/anniversaries/upcoming", async (
            HttpContext context,
            int? skip,
            int? take,
            bool? compact,
            OurStoryDbContext db,
            IAnniversaryService anniversaries,
            SiteClock clock,
            MediaUrls media,
            CancellationToken cancellationToken) => {
                var today = clock.Today;
                if (compact == true) {
                    return await ListPageAsync(Visible(db, context.User.IsOwner()), today, media,
                        skip ?? 0, take ?? 10, upcoming: true, cancellationToken);
                }
                var source = (await anniversaries.GetForViewerAsync(context.User.IsOwner(), cancellationToken))
                    .Where(item => item.RepeatYearly && !item.IsArchived)
                    .OrderBy(item => item.DaysUntil)
                    .ThenBy(item => item.Title)
                    .ToArray();
                return Results.Json(Page(source, today, media, skip ?? 0, take ?? 10));
            });

        _ = app.MapGet("/api/anniversaries/calendar", async (
            HttpContext context,
            string? calendar,
            int? year,
            int? month,
            bool? leap,
            bool? compact,
            OurStoryDbContext db,
            IAnniversaryService anniversaries,
            SiteClock clock,
            CancellationToken cancellationToken) => {
                var today = clock.Today;
                var lunarMode = string.Equals(calendar, "lunar", StringComparison.OrdinalIgnoreCase);
                var todayLunar = ChineseLunarCalendar.FromSolar(today);

                var viewYear = year ?? (lunarMode ? todayLunar.Year : today.Year);
                var viewMonth = month ?? (lunarMode ? todayLunar.Month : today.Month);
                var isLeap = leap ?? false;

                DateOnly firstDate;
                int days;
                if (lunarMode) {
                    viewYear = Math.Clamp(viewYear, ChineseLunarCalendar.MinimumYear, ChineseLunarCalendar.MaximumYear);
                    viewMonth = Math.Clamp(viewMonth, 1, 12);
                    if (ChineseLunarCalendar.LeapMonth(viewYear) != viewMonth) {
                        isLeap = false;
                    }

                    firstDate = ChineseLunarCalendar.ToSolar(new ChineseLunarDate(viewYear, viewMonth, 1, isLeap));
                    days = ChineseLunarCalendar.DaysInMonth(viewYear, viewMonth, isLeap);
                } else {
                    viewYear = Math.Clamp(viewYear, ChineseLunarCalendar.MinimumYear, ChineseLunarCalendar.MaximumYear);
                    viewMonth = Math.Clamp(viewMonth, 1, 12);
                    isLeap = false;
                    firstDate = new DateOnly(viewYear, viewMonth, 1);
                    days = DateTime.DaysInMonth(viewYear, viewMonth);
                }

                var leading = ((int)firstDate.DayOfWeek + 6) % 7;
                var rows = Math.Max(5, (int)Math.Ceiling((leading + days) / 7d));
                var start = firstDate.AddDays(-leading);
                // 月历最多 42 天，每个纪念日最多出现一次。按窗口起点算一次，避免逐格重复换算农历。
                var owner = context.User.IsOwner();
                IReadOnlyList<AnniversaryOccurrence> items = compact == true
                    ? (await Dates(Visible(db, owner)).ToListAsync(cancellationToken))
                        .Select(item => AnniversaryTimeline.Calculate(item, start)).ToArray()
                    : await anniversaries.GetForViewerAsync(owner, cancellationToken);
                var byDate = compact == true ? items.ToLookup(item => item.NextDate) : null;
                var cells = Enumerable.Range(0, rows * 7).Select(index => {
                    var solarDate = start.AddDays(index);
                    var lunarDate = ChineseLunarCalendar.FromSolar(solarDate);
                    var outside = lunarMode
                        ? lunarDate.Year != viewYear || lunarDate.Month != viewMonth || lunarDate.IsLeapMonth != isLeap
                        : solarDate.Year != viewYear || solarDate.Month != viewMonth;
                    var primary = lunarMode
                        ? ChineseLunarCalendar.DayName(lunarDate.Day)
                        : solarDate.Day.ToString(System.Globalization.CultureInfo.InvariantCulture);
                    var secondary = lunarMode
                        ? $"{solarDate.Month}/{solarDate.Day}"
                        : lunarDate.Day == 1
                            ? ChineseLunarCalendar.MonthName(lunarDate.Month, lunarDate.IsLeapMonth)
                            : ChineseLunarCalendar.DayName(lunarDate.Day);
                    var solarLabel = solarDate.ToString("yyyy 年 M 月 d 日");
                    var lunarLabel = lunarDate.DisplayText;
                    if (byDate is not null) {
                        return (object)new {
                            solarDate, primary, secondary, solarLabel, lunarLabel, outside, isToday = solarDate == today,
                            records = byDate[solarDate].OrderBy(item => item.Title).ThenBy(item => item.Id)
                                .Select(item => new { item.Id, item.Title }).ToArray()
                        };
                    }
                    var records = items.Where(item => AnniversaryTimeline.OccursOn(item, solarDate))
                        .OrderBy(item => item.Title)
                        .Select(CalendarRecord)
                        .ToArray();
                    return new {
                        solarDate = solarDate.ToString("yyyy-MM-dd"),
                        solarYear = solarDate.Year,
                        solarMonth = solarDate.Month,
                        lunarYear = lunarDate.Year,
                        lunarMonth = lunarDate.Month,
                        lunarLeap = lunarDate.IsLeapMonth,
                        primary, secondary, solarLabel, lunarLabel,
                        weekday = WeekdayName(solarDate.DayOfWeek),
                        weekend = solarDate.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday,
                        outside,
                        isToday = solarDate == today,
                        records
                    };
                }).ToArray();

                var months = lunarMode ? LunarMonthOptions(viewYear) : SolarMonthOptions();
                var (Previous, Next) = lunarMode
                    ? LunarNavigation(viewYear, viewMonth, isLeap)
                    : SolarNavigation(viewYear, viewMonth);
                var earliest = items.Select(item => item.OriginalDate).DefaultIfEmpty(today).Min();
                var minimumYear = lunarMode
                    ? Math.Max(ChineseLunarCalendar.MinimumYear, ChineseLunarCalendar.FromSolar(earliest).Year)
                    : Math.Max(ChineseLunarCalendar.MinimumYear, earliest.Year);
                var maximumYear = lunarMode
                    ? Math.Min(ChineseLunarCalendar.MaximumYear, Math.Max(todayLunar.Year + 10, viewYear))
                    : Math.Min(ChineseLunarCalendar.MaximumYear, Math.Max(today.Year + 10, viewYear));

                return Results.Json(new {
                    totalCount = items.Count,
                    privateCount = items.Count(item => item.IsPrivate),
                    calendar = lunarMode ? "lunar" : "solar",
                    year = viewYear,
                    month = viewMonth,
                    leap = isLeap,
                    monthKey = MonthKey(viewMonth, isLeap),
                    minimumYear,
                    maximumYear,
                    rows,
                    months,
                    previous = Previous,
                    next = Next,
                    cells
                });
            });

        _ = app.MapGet("/api/anniversaries/{id:int}", async (
            int id,
            HttpContext context,
            OurStoryDbContext db,
            IAnniversaryService anniversaries,
            ArticleMedia articleMedia,
            SiteClock clock,
            MediaUrls media,
            CancellationToken cancellationToken) => {
                var owner = context.User.IsOwner();
                var item = await anniversaries.GetOccurrenceAsync(id, owner, cancellationToken);
                if (item is null) {
                    return Results.NotFound();
                }

                var visible = Visible(db, owner);
                var date = item.OriginalDate;
                var previous = await visible
                    .Where(day => day.AnniversaryDate > date || day.AnniversaryDate == date && day.Id > id)
                    .OrderBy(day => day.AnniversaryDate).ThenBy(day => day.Id)
                    .Select(day => new { day.Id, day.Title, url = $"/anniversaries/{day.Id}" })
                    .FirstOrDefaultAsync(cancellationToken);
                var next = await visible
                    .Where(day => day.AnniversaryDate < date || day.AnniversaryDate == date && day.Id < id)
                    .OrderByDescending(day => day.AnniversaryDate).ThenByDescending(day => day.Id)
                    .Select(day => new { day.Id, day.Title, url = $"/anniversaries/{day.Id}" })
                    .FirstOrDefaultAsync(cancellationToken);
                var story = await articleMedia.RenderAsync(item.NoteHtml, $"anniversary-{item.Id}", cancellationToken);

                return Results.Json(new {
                    item = SpaPayloads.MapAnniversary(item, clock.Today, media),
                    storyHtml = SpaPayloads.HtmlToString(story),
                    previous,
                    next
                });
            });
    }

    private static IQueryable<Anniversary> Visible(OurStoryDbContext db, bool owner) =>
        db.Anniversaries.AsNoTracking().Where(item => owner || !item.IsPrivate);

    internal static async Task<Anniversary[]> OnDayAsync(OurStoryDbContext db, bool owner, DateOnly date,
        int skip, int take, CancellationToken cancellationToken) {
        var candidates = Dates(Visible(db, owner)
            .Where(a => a.AnniversaryDate == date || a.RepeatYearly && a.AnniversaryDate < date)
            .OrderByDescending(a => a.AnniversaryDate).ThenByDescending(a => a.Id));
        var results = new List<Anniversary>();
        await foreach (var a in candidates.AsAsyncEnumerable().WithCancellation(cancellationToken)) {
            if (!AnniversaryTimeline.OccursOn(a.AnniversaryDate, a.RepeatYearly, a.CalendarType, date)) {
                continue;
            }
            if (skip > 0) {
                skip--;
                continue;
            }
            results.Add(a);
            if (results.Count >= take) {
                break;
            }
        }
        return [.. results];
    }

    // 首页和月历只取日期字段，封面也不需要。完整故事仅在详情或旧版接口中读取。
    private static IQueryable<Anniversary> Dates(IQueryable<Anniversary> query) =>
        query.Select(item => new Anniversary {
            Id = item.Id,
            Title = item.Title,
            AnniversaryDate = item.AnniversaryDate,
            RepeatYearly = item.RepeatYearly,
            CalendarType = item.CalendarType,
            IsPrivate = item.IsPrivate
        });

    private static async Task<IResult> ListPageAsync(IQueryable<Anniversary> visible, DateOnly today,
        MediaUrls media, int skip, int take, bool upcoming, CancellationToken cancellationToken) {
        skip = Math.Max(0, skip);
        take = Math.Clamp(take, 1, 10);
        var counts = await visible.GroupBy(_ => 1)
            .Select(group => new { Total = group.Count(), Private = group.Count(day => day.IsPrivate) })
            .SingleOrDefaultAsync(cancellationToken);
        var totalCount = counts?.Total ?? 0;
        var privateCount = counts?.Private ?? 0;

        var query = upcoming
            ? visible.Where(item => item.RepeatYearly)
            : visible.OrderByDescending(item => item.AnniversaryDate).ThenByDescending(item => item.Id)
                .Skip(skip).Take(take);
        var dates = await query.Select(item => new Anniversary {
            Id = item.Id,
            Title = item.Title,
            AnniversaryDate = item.AnniversaryDate,
            RepeatYearly = item.RepeatYearly,
            CalendarType = item.CalendarType,
            Kind = item.Kind,
            CoverUrl = item.CoverUrl,
            IsPrivate = item.IsPrivate
        }).ToListAsync(cancellationToken);
        var rows = dates.Select(item => AnniversaryTimeline.Calculate(item, today));
        var length = totalCount;
        if (upcoming) {
            // 农历闰月、二月末的重复规则由 AnniversaryTimeline 统一处理，排序后再分页。
            length = dates.Count;
            rows = rows.OrderBy(item => item.DaysUntil).ThenBy(item => item.Title)
                .ThenBy(item => item.OriginalDate).ThenBy(item => item.Id).Skip(skip).Take(take);
        }

        var items = rows.Select(item => new {
            item.Id,
            item.Title,
            item.OriginalDate,
            item.NextDate,
            item.DaysUntil,
            item.IsToday,
            item.IsPrivate,
            item.RepeatYearly,
            kindName = AnniversaryKinds.Name(item.Kind),
            lunarDate = item.CalendarType == AnniversaryCalendarType.Lunar ? item.LunarDate.ShortText : string.Empty,
            coverThumb = media.Journal(item.CoverUrl, ImageVariant.Thumb).Display
        }).ToArray();
        return Results.Json(new { items, totalCount, privateCount, hasMore = skip + items.Length < length });
    }

    private static object Page(AnniversaryOccurrence[] source, DateOnly today, MediaUrls media, int skip, int take) {
        skip = Math.Max(0, skip);
        take = Math.Clamp(take, 1, 10);
        var items = source.Skip(skip).Take(take)
            .Select(item => SpaPayloads.MapAnniversary(item, today, media))
            .ToArray();
        return new {
            items,
            hasMore = skip + items.Length < source.Length
        };
    }

    private static object CalendarRecord(AnniversaryOccurrence item) => new {
        item.Id,
        item.Title,
        item.Url,
        kind = item.Kind.ToString().ToLowerInvariant(),
        kindName = AnniversaryKinds.Name(item.Kind),
        kindIcon = AnniversaryKinds.Icon(item.Kind),
        item.RepeatYearly,
        item.IsPrivate,
        item.AuthorName,
        calendarName = item.CalendarName
    };

    private static string WeekdayName(DayOfWeek day) => day switch {
        DayOfWeek.Sunday => "星期日",
        DayOfWeek.Monday => "星期一",
        DayOfWeek.Tuesday => "星期二",
        DayOfWeek.Wednesday => "星期三",
        DayOfWeek.Thursday => "星期四",
        DayOfWeek.Friday => "星期五",
        _ => "星期六"
    };

    private static CalendarMonthOption[] SolarMonthOptions() => [.. Enumerable.Range(1, 12).Select(month =>
        new CalendarMonthOption(MonthKey(month, false), $"{month} 月"))];

    private static CalendarMonthOption[] LunarMonthOptions(int year) {
        var leapMonth = ChineseLunarCalendar.LeapMonth(year);
        var result = new List<CalendarMonthOption>(13);
        for (var month = 1; month <= 12; month++) {
            result.Add(new CalendarMonthOption(MonthKey(month, false), ChineseLunarCalendar.MonthName(month)));
            if (leapMonth == month) {
                result.Add(new CalendarMonthOption(MonthKey(month, true), ChineseLunarCalendar.MonthName(month, true)));
            }
        }

        return [.. result];
    }

    private static (object Previous, object Next) SolarNavigation(int year, int month) {
        var current = new DateOnly(year, month, 1);
        return (CalendarTarget(current.AddMonths(-1).Year, current.AddMonths(-1).Month, false),
            CalendarTarget(current.AddMonths(1).Year, current.AddMonths(1).Month, false));
    }

    private static (object Previous, object Next) LunarNavigation(int year, int month, bool leap) {
        var values = LunarMonthOptions(year)
            .Select(option => option.Value)
            .ToArray();
        var key = MonthKey(month, leap);
        var index = Array.IndexOf(values, key);
        if (index > 0 && index + 1 < values.Length) {
            return (CalendarTarget(year, values[index - 1]), CalendarTarget(year, values[index + 1]));
        }

        if (index == 0) {
            var previousYear = Math.Max(ChineseLunarCalendar.MinimumYear, year - 1);
            var previousValues = LunarMonthOptions(previousYear)
                .Select(option => option.Value)
                .ToArray();
            return (CalendarTarget(previousYear, previousValues[^1]), CalendarTarget(year, values[1]));
        }

        var nextYear = Math.Min(ChineseLunarCalendar.MaximumYear, year + 1);
        var nextValues = LunarMonthOptions(nextYear)
            .Select(option => option.Value)
            .ToArray();
        return (CalendarTarget(year, values[^2]), CalendarTarget(nextYear, nextValues[0]));
    }

    private static object CalendarTarget(int year, int month, bool leap) => new { year, month, leap };

    private static object CalendarTarget(int year, string key) {
        var values = key.Split('-');
        return CalendarTarget(year, int.Parse(values[0], System.Globalization.CultureInfo.InvariantCulture), values.Length == 2);
    }

    private static string MonthKey(int month, bool leap) => $"{month}{(leap ? "-leap" : string.Empty)}";

    private sealed record CalendarMonthOption(string Value, string Label);
}
