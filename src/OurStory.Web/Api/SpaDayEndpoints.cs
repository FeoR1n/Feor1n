// Licensed under the MIT License. See LICENSE in the project root.
using OurStory.Core;
using OurStory.Core.Time;
using OurStory.Data;
using OurStory.Services.Moments;
using OurStory.Services.Storage;
using OurStory.Web.Infrastructure;
using System.Globalization;

namespace OurStory.Web.Api;

/// <summary>把一个站点日历日的可读手记、入册照片和纪念日装在同一页。</summary>
public static class SpaDayEndpoints {
    private const int PageSize = 12;

    public static void MapSpaDayEndpoints(this WebApplication app) {
        ArgumentNullException.ThrowIfNull(app);
        _ = app.MapGet("/api/day", async (
            HttpContext context,
            string? date,
            int? page,
            SiteClock clock,
            OurStoryDbContext db,
            IMomentService moments,
            MomentUnlockStore unlockStore,
            MediaUrls media,
            CancellationToken cancellationToken) => {
                context.Response.Headers.CacheControl = "private, no-store";
                if (!TryReadDate(date, out var selected) || page is < 1 or > int.MaxValue / PageSize) {
                    return Results.BadRequest();
                }

                var skip = ((page ?? 1) - 1) * PageSize;
                var viewer = new MomentViewer(context.User.IsOwner(), unlockStore.UnlockedIds());
                // Share one scoped context. A single spare row in each section indicates another page.
                var pages = await moments.GetOnDayAsync(selected, viewer, skip, PageSize + 1, cancellationToken);
                var frames = await SpaGalleryEndpoints.OnDayAsync(db, clock, selected, skip, PageSize + 1, cancellationToken);
                var days = await SpaAnniversaryEndpoints.OnDayAsync(db, viewer.IsOwner, selected, skip, PageSize + 1, cancellationToken);

                return Results.Json(new {
                    date = selected,
                    notes = pages.Take(PageSize).Select(p => new {
                        p.Id,
                        p.Slug,
                        p.Title,
                        coverThumb = media.Journal(p.Image, ImageVariant.Thumb).Display
                    }),
                    photos = frames.Take(PageSize).Select(frame => SpaGalleryEndpoints.FramePayload(frame, clock, media)),
                    anniversaries = days.Take(PageSize).Select(d => new {
                        d.Id,
                        d.Title,
                        originalDate = d.AnniversaryDate,
                        lunar = d.CalendarType == AnniversaryCalendarType.Lunar
                    }),
                    hasMore = pages.Count > PageSize || frames.Length > PageSize || days.Length > PageSize
                });
            });
    }

    internal static bool TryReadDate(string? text, out DateOnly date) =>
        DateOnly.TryParseExact(text, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out date)
        && date.Year is >= 2 and <= 9998;
}
