// Licensed under the MIT License. See LICENSE in the project root.

using OurStory.Core;
using OurStory.Core.Entities;
using OurStory.Data;
using OurStory.Services.Moments;
using Xunit;

namespace OurStory.Tests;

public sealed class ReplayTests {
    private static MomentService Service(OurStoryDbContext db) =>
        new(db, new SettingsStub(), new MarkdownRenderer(), TestDoubles.NoPoints(), TestDoubles.Notifications(),
            TestDoubles.Atmosphere(), TestDoubles.Clock());

    [Fact]
    public async Task 漫游遵循草稿和单篇解锁状态并忽略空白封面() {
        await using var harness = SqliteHarness.Create();
        var db = harness.Db;
        _ = db.Users.Add(new User { Id = 1, UserName = "one" });
        var images = new[] { Page(1), Page(2), Page(3), Page(4), Page(5) };
        images[1].Status = MomentStatus.Draft;
        images[2].Password = "locked";
        images[3].CoverUrl = null;
        images[4].CoverUrl = "";
        db.Moments.AddRange(images);
        _ = await db.SaveChangesAsync();
        var service = Service(db);
        var guest = await service.GetReplayAsync(MomentViewer.Anonymous);
        Assert.Equal(1, Assert.Single(guest).Id);
        var unlocked = await service.GetReplayAsync(new MomentViewer(false, new HashSet<int> { 2, 3 }));
        Assert.Equal(new[] { 1, 3 }, unlocked.Select(f => f.Id));
        var owner = await service.GetReplayAsync(new MomentViewer(true, new HashSet<int>()));
        Assert.Equal(new[] { 1, 2, 3 }, owner.Select(f => f.Id));
    }

    [Fact]
    public async Task 漫游先过滤再取最近二十四张同一天按顺序稳定放映() {
        await using var harness = SqliteHarness.Create();
        var db = harness.Db;
        _ = db.Users.Add(new User { Id = 1, UserName = "one" });
        var images = Enumerable.Range(1, 40).Select(Page).ToList();
        foreach (var image in images.Skip(35)) {
            image.Password = "locked";
        }
        db.Moments.AddRange(images);
        _ = await db.SaveChangesAsync();
        var frames = await Service(db).GetReplayAsync(MomentViewer.Anonymous);
        Assert.Equal(Enumerable.Range(12, 24), frames.Select(f => f.Id));
        Assert.All(frames, f => Assert.Equal($"/uploads/{f.Id}.jpg", f.Image));
    }

    private static Moment Page(int id) => new() {
        Id = id, Title = $"手记 {id}", Slug = $"page-{id}", AuthorId = 1,
        CoverUrl = $"/uploads/{id}.jpg",
        MomentDate = DateTimeOffset.UnixEpoch.AddDays(id / 2)
    };
}
