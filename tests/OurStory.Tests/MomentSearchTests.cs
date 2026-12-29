// Licensed under the MIT License. See LICENSE in the project root.
using OurStory.Core;
using OurStory.Core.Configuration;
using OurStory.Core.Entities;
using OurStory.Core.Models;
using OurStory.Core.Time;
using OurStory.Data;
using OurStory.Services.Moments;
using Xunit;

namespace OurStory.Tests;

public sealed class MomentSearchTests {
    private static readonly MomentViewer Guest = MomentViewer.Anonymous;
    private static readonly MomentViewer Owner = new(true, new HashSet<int>());
    private static readonly MomentViewer WithKey = new(false, new HashSet<int> { 2, 3 });
    private static readonly DateTimeOffset Start = new(2024, 2, 29, 16, 0, 0, TimeSpan.Zero);

    private static async Task<MomentService> Seed(OurStoryDbContext db, int size = 10) {
        _ = db.Users.Add(new User { Id = 1, UserName = "one" });
        db.Moments.AddRange(
            new Moment { Id = 1, AuthorId = 1, Title = "纸飞机", Slug = "flight", Content = "晚风里的 100%！",
                Summary = "去公园", Location = "南岸", Mood = "晴", MomentDate = Start.AddMilliseconds(-1) },
            new Moment { Id = 2, AuthorId = 1, Title = "月亮", Slug = "moon", Content = "晚风里的水母",
                Password = "locked", MomentDate = Start, CoverUrl = "/uploads/2.jpg" },
            new Moment { Id = 3, AuthorId = 1, Title = "草稿", Slug = "draft", Content = "晚风里的水母",
                Status = MomentStatus.Draft, MomentDate = Start, CoverUrl = "/uploads/3.jpg" },
            new Moment { Id = 4, AuthorId = 1, Title = "晚风", Slug = "breeze", Content = "north_pier!",
                MomentDate = Start, CoverUrl = "/uploads/4.jpg" },
            new Moment { Id = 5, AuthorId = 1, Title = "晚风再起", Slug = "again", Content = "north pier!",
                MomentDate = Start, CoverUrl = "/uploads/5.jpg" },
            new Moment { Id = 6, AuthorId = 1, Title = "春天", Slug = "spring", Content = "春天",
                MomentDate = Start.AddDays(31), CoverUrl = "" });
        _ = await db.SaveChangesAsync();
        var site = new OurStoryConfiguration();
        site.Site.TimeZone = "Asia/Shanghai";
        var clock = new SiteClock(new ActiveConfiguration(new ConfigurationStore("."), site));
        return new MomentService(db, new SettingsStub(new SiteSettings { MomentsPageSize = size }), new MarkdownRenderer(),
            TestDoubles.NoPoints(), TestDoubles.Notifications(), TestDoubles.Atmosphere(), clock);
    }

    [Fact]
    public async Task 检索只统计可读的手记且不影响原先的上锁列表() {
        await using var harness = SqliteHarness.Create();
        var service = await Seed(harness.Db);
        var search = new MomentSearch(Text: "水母");
        var guest = await service.FindAsync(search, Guest);
        Assert.Equal(0, guest.TotalCount);
        Assert.Empty(guest.Items);
        var unlocked = await service.FindAsync(search, WithKey);
        Assert.Equal(2, Assert.Single(unlocked.Items).Id);
        var owner = await service.FindAsync(search, Owner);
        Assert.Equal(new[] { 3, 2 }, owner.Items.Select(x => x.Id));
        var original = await service.GetPageAsync(1, Guest);
        Assert.Equal(2, Assert.Single(original.Items, item => item.IsLocked).Id);
    }

    [Fact]
    public async Task 月份按站点当地时间划分支持闰日和有图筛选() {
        await using var harness = SqliteHarness.Create();
        var service = await Seed(harness.Db);
        var month = new MomentSearch(Month: new DateOnly(2024, 2, 29));
        var february = await service.FindAsync(month, Guest);
        Assert.Equal(1, Assert.Single(february.Items).Id);
        var march = await service.FindAsync(month with { Month = new DateOnly(2024, 3, 1) }, Guest);
        Assert.Equal(new[] { 5, 4 }, march.Items.Select(x => x.Id));
        var images = await service.FindAsync(new MomentSearch(PhotosOnly: true, Oldest: true), WithKey);
        Assert.Equal(new[] { 2, 4, 5 }, images.Items.Select(x => x.Id));
    }

    [Fact]
    public async Task 翻页先筛选再按时间和编号稳定排序() {
        await using var harness = SqliteHarness.Create();
        var service = await Seed(harness.Db, 2);
        var query = new MomentSearch(Text: "  晚风  ", Oldest: true);
        var page = await service.FindAsync(query, Guest);
        Assert.Equal(3, page.TotalCount);
        Assert.True(page.HasNext);
        Assert.Equal(new[] { 1, 4 }, page.Items.Select(x => x.Id));
        var next = await service.FindAsync(query with { Page = 2 }, Guest);
        Assert.Equal(5, Assert.Single(next.Items).Id);
        Assert.False(next.HasNext);
        Assert.Empty((await service.FindAsync(query with { Page = int.MaxValue }, Guest)).Items);
    }

    [Fact]
    public async Task 邮册按站点月份汇总且计数和封面都不包含不可读内容() {
        await using var harness = SqliteHarness.Create();
        var service = await Seed(harness.Db, 1);
        var query = new MomentSearch(Month: new DateOnly(2024, 3, 1));
        var guest = await service.FindMonthsAsync(query, Guest);
        Assert.Equal(new[] { (4, 1, 6), (3, 2, 5), (2, 1, 1) },
            guest.Select(m => (m.Month, m.Count, m.Id)));
        foreach (var month in guest) {
            var result = await service.FindAsync(query with { Month = new DateOnly(month.Year, month.Month, 1) }, Guest);
            Assert.Equal(result.TotalCount, month.Count);
        }
        query = query with { Text = "水母", PhotosOnly = true };
        Assert.Empty(await service.FindMonthsAsync(query, Guest));
        var unlocked = Assert.Single(await service.FindMonthsAsync(query, WithKey));
        Assert.Equal(new MomentMonth(2024, 3, 1, 2, "/uploads/2.jpg"), unlocked);
        var owner = Assert.Single(await service.FindMonthsAsync(query, Owner));
        Assert.Equal(new MomentMonth(2024, 3, 2, 3, "/uploads/3.jpg"), owner);
    }

    [Fact]
    public async Task 邮册跨年排序并优先选择月内最新有图手记() {
        await using var harness = SqliteHarness.Create();
        var service = await Seed(harness.Db);
        harness.Db.Moments.AddRange(
            new Moment { Id = 7, AuthorId = 1, Title = "跨年", Slug = "year",
                MomentDate = new DateTimeOffset(2024, 12, 31, 16, 0, 0, TimeSpan.Zero) },
            new Moment { Id = 8, AuthorId = 1, Title = "纯文字", Slug = "text", MomentDate = Start.AddDays(20) });
        _ = await harness.Db.SaveChangesAsync();
        var months = await service.FindMonthsAsync(new MomentSearch(), Guest);
        Assert.Equal((2025, 1, 1, 7), (months[0].Year, months[0].Month, months[0].Count, months[0].Id));
        Assert.True(string.IsNullOrEmpty(months[0].CoverUrl));
        Assert.Equal(new MomentMonth(2024, 3, 3, 5, "/uploads/5.jpg"), months[2]);
        var photos = await service.FindMonthsAsync(new MomentSearch(PhotosOnly: true), Guest);
        Assert.Equal(new MomentMonth(2024, 3, 2, 5, "/uploads/5.jpg"), Assert.Single(photos));
    }

    [Fact]
    public async Task 同日纸页按当地日期只显示当前可读的已发布手记() {
        await using var harness = SqliteHarness.Create();
        var service = await Seed(harness.Db);
        var date = new DateOnly(2024, 3, 1);
        Assert.Equal(new[] { 5, 4 }, (await service.GetOnDayAsync(date, Guest, 0, 12)).Select(m => m.Id));
        foreach (var reader in new[] { WithKey, Owner }) {
            Assert.Equal(new[] { 5, 4, 2 }, (await service.GetOnDayAsync(date, reader, 0, 12)).Select(m => m.Id));
        }
        Assert.Equal(4, Assert.Single(await service.GetOnDayAsync(date, Guest, 1, 1)).Id);
        Assert.Equal(1, Assert.Single(await service.GetOnDayAsync(date.AddDays(-1), Guest, 0, 12)).Id);
        Assert.Empty(await service.GetOnDayAsync(date.AddDays(1), Owner, 0, 12));
    }

    [Theory]
    [InlineData("_", 4)]
    [InlineData("NORTH_PIER!", 4)]
    [InlineData("%", 1)]
    [InlineData("晴", 1)]
    [InlineData("南岸", 1)]
    [InlineData("公园", 1)]
    public async Task 字面搜索保留标点并匹配心情地点和摘要(string text, int id) {
        await using var harness = SqliteHarness.Create();
        var service = await Seed(harness.Db);
        Assert.Equal(id, Assert.Single((await service.FindAsync(new MomentSearch(Text: text), Guest)).Items).Id);
    }

    [Fact]
    public async Task 随机翻页只从已发布的匹配项抽取且有其它结果时不重复() {
        await using var harness = SqliteHarness.Create();
        var service = await Seed(harness.Db);
        var query = new MomentSearch(PhotosOnly: true, Surprise: true, PreviousId: 4);
        var page = await service.FindAsync(query, Guest);
        Assert.Equal(2, page.TotalCount);
        Assert.Equal(5, Assert.Single(page.Items).Id);
        var only = query with { Text = "水母", PreviousId = 2 };
        Assert.Empty((await service.FindAsync(only, Guest)).Items);
        Assert.Equal(2, Assert.Single((await service.FindAsync(only, Owner)).Items).Id);
    }
}
