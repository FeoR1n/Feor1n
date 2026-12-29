// Licensed under the MIT License. See LICENSE in the project root.
using OurStory.Core;
using OurStory.Core.Configuration;
using OurStory.Core.Entities;
using OurStory.Core.Time;
using OurStory.Web.Api;
using Xunit;

namespace OurStory.Tests;

public sealed class DaySheetTests {
    private static SiteClock Clock(string zone) {
        var settings = new OurStoryConfiguration();
        settings.Site.TimeZone = zone;
        return new SiteClock(new ActiveConfiguration(new ConfigurationStore("."), settings));
    }

    [Theory]
    [InlineData("2024-02-29", true)]
    [InlineData("2023-02-29", false)]
    [InlineData("2024-2-9", false)]
    [InlineData("2024-11-01T00:00:00Z", false)]
    [InlineData("2024-07-31 ", false)]
    [InlineData("9999-12-31", false)]
    [InlineData("0001-01-01", false)]
    [InlineData(null, false)]
    public void 只接受能安全计算时区边界的公历整日(string? date, bool valid) =>
        Assert.Equal(valid, SpaDayEndpoints.TryReadDate(date, out _));

    [Theory]
    [InlineData(3, 10, 23)]
    [InlineData(11, 3, 25)]
    public void 夏令时切换日使用当地两个零点(int month, int day, int hours) {
        var clock = Clock("America/New_York");
        var date = new DateOnly(2024, month, day);
        var (from, until) = clock.DayBounds(date);
        Assert.Equal(hours, (until - from).TotalHours);
        Assert.Equal(date, DateOnly.FromDateTime(clock.ToLocal(until.AddTicks(-1))));
        Assert.Equal(date.AddDays(1), DateOnly.FromDateTime(clock.ToLocal(until)));
    }

    [Fact]
    public async Task 按入册日跨相册取照片且同一时刻的照片翻页不重叠() {
        await using var harness = SqliteHarness.Create();
        var db = harness.Db;
        var date = new DateOnly(2024, 3, 1);
        var clock = Clock("Asia/Shanghai");
        var midnight = new DateTimeOffset(2024, 2, 29, 16, 0, 0, TimeSpan.Zero);
        db.PhotoAlbums.AddRange(new PhotoAlbum { Id = 1, Title = "旅行随笔", Description = "走过的路，看过的海。" },
            new PhotoAlbum { Id = 2, Title = "海风" });
        db.AlbumPhotos.AddRange(
            new AlbumPhoto { Id = 1, AlbumId = 1, Url = "/gallery-samples/sample-01.jpg", UploadedAt = midnight.AddMilliseconds(-1) },
            new AlbumPhoto { Id = 2, AlbumId = 1, Url = "/uploads/a.jpg", UploadedAt = midnight },
            new AlbumPhoto { Id = 3, AlbumId = 2, Url = "/uploads/b.jpg", UploadedAt = midnight },
            new AlbumPhoto { Id = 4, AlbumId = 2, Url = "/uploads/c.jpg", UploadedAt = midnight.AddDays(1) });
        _ = await db.SaveChangesAsync();
        var first = Assert.Single(await SpaGalleryEndpoints.OnDayAsync(db, clock, date, 0, 1, default));
        var second = Assert.Single(await SpaGalleryEndpoints.OnDayAsync(db, clock, date, 1, 8, default));
        Assert.Equal(3, first.Photo.Id);
        Assert.False(first.HasSamples);
        Assert.Equal(2, second.Photo.Id);
        Assert.True(second.HasSamples);
        Assert.Equal("沿途", SpaGalleryEndpoints.AlbumCopy(second.Title, second.Description, second.HasSamples).Title);
    }

    [Fact]
    public async Task 纪念日与月历一致遵循隐私农历闰日和首次日期() {
        await using var harness = SqliteHarness.Create();
        var db = harness.Db;
        var date = new DateOnly(2025, 2, 28);
        var original = ChineseLunarCalendar.FromSolar(date);
        var lastYear = ChineseLunarCalendar.ToSolar(original with { Year = original.Year - 1 });
        db.Anniversaries.AddRange(
            new Anniversary { Id = 1, AnniversaryDate = new DateOnly(2024, 2, 29), RepeatYearly = true },
            new Anniversary { Id = 2, AnniversaryDate = date, IsPrivate = true, RepeatYearly = false },
            new Anniversary { Id = 3, AnniversaryDate = lastYear, CalendarType = AnniversaryCalendarType.Lunar, RepeatYearly = true },
            new Anniversary { Id = 4, AnniversaryDate = date.AddYears(1), RepeatYearly = true },
            new Anniversary { Id = 5, AnniversaryDate = date.AddYears(-1), RepeatYearly = false });
        _ = await db.SaveChangesAsync();
        var guest = await SpaAnniversaryEndpoints.OnDayAsync(db, false, date, 0, 12, default);
        Assert.Equal(new[] { 1, 3 }, guest.Select(day => day.Id).Order());
        var owner = await SpaAnniversaryEndpoints.OnDayAsync(db, true, date, 0, 12, default);
        Assert.Equal(new[] { 1, 2, 3 }, owner.Select(day => day.Id).Order());
        var page = await SpaAnniversaryEndpoints.OnDayAsync(db, true, date, 1, 1, default);
        Assert.Equal(owner[1].Id, Assert.Single(page).Id);
        Assert.False(AnniversaryTimeline.OccursOn(lastYear, true, AnniversaryCalendarType.Lunar, new DateOnly(2201, 1, 1)));
    }
}
