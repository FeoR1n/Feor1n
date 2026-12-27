// Licensed under the MIT License. See LICENSE in the project root.

using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using OurStory.Core.Entities;
using OurStory.Web.Api;
using System.Security.Claims;
using Xunit;

namespace OurStory.Tests;

public class GalleryTests {
    [Theory]
    [InlineData("旅行随笔", "走过的路，看过的海。", "沿途")]
    [InlineData("四季光影", "春樱、夏夜、秋叶、冬雪。", "岁时记")]
    [InlineData("日常碎片", "不需要理由的随手一拍。", "幕间")]
    public void 只有未改过的样片相册显示新文案(string title, string description, string updated) {
        Assert.Equal(updated, SpaGalleryEndpoints.AlbumCopy(title, description, true).Title);
        Assert.Equal((title, description), SpaGalleryEndpoints.AlbumCopy(title, description, false));
        Assert.Equal((title, "我们拍的"), SpaGalleryEndpoints.AlbumCopy(title, "我们拍的", true));
        Assert.Equal(("小册子", description), SpaGalleryEndpoints.AlbumCopy("小册子", description, true));
    }

    [Theory]
    [InlineData("/gallery-samples/sample-01.svg", "/gallery-samples/sample-01.webp?v=3")]
    [InlineData("/gallery-samples/sample-03.svg", "/gallery-samples/sample-03.webp?v=3")]
    [InlineData("/gallery-samples/sample-04.svg", "/gallery-samples/sample-04.webp?v=3")]
    [InlineData("/gallery-samples/sample-09.svg", "/gallery-samples/sample-09.webp?v=3")]
    [InlineData("/gallery-samples/sample-10.svg", "/gallery-samples/sample-10.webp?v=3")]
    [InlineData("/gallery-samples/sample-12.svg", "/gallery-samples/sample-12.webp?v=3")]
    [InlineData("/gallery-samples/sample-02.svg", "/gallery-samples/sample-02.webp")]
    [InlineData("/gallery-samples/sample-08.svg", "/gallery-samples/sample-08.webp")]
    [InlineData("/gallery-samples/sample-13.svg", "/gallery-samples/sample-13.svg")]
    [InlineData("/gallery-samples/sample-+1.svg", "/gallery-samples/sample-+1.svg")]
    [InlineData("/uploads/sample-01.svg", "/uploads/sample-01.svg")]
    [InlineData("/uploads/sample-09.webp?v=4", "/uploads/sample-09.webp?v=4")]
    public void 仅内置的插画样片更新缓存版本(string url, string expected) =>
        Assert.Equal(expected, SpaGalleryEndpoints.AlbumImage(url));

    [Fact]
    public async Task 题注保留换行且不会覆盖另一人刚保存的内容() {
        await using var harness = await WithPhotoAsync();
        Assert.Equal(200, await WriteAsync(harness, "  海边\n一封信  "));
        Assert.Equal(409, await WriteAsync(harness, "另一封信"));
        Assert.Equal("海边\n一封信", await ReadAsync(harness));
        Assert.Equal(200, await WriteAsync(harness, " ", original: "海边\n一封信"));
        Assert.Null(await ReadAsync(harness));
        var limit = new string('海', 120);
        Assert.Equal(200, await WriteAsync(harness, limit));
        Assert.Equal(400, await WriteAsync(harness, limit + "风", original: limit));
        Assert.Equal(limit, await ReadAsync(harness));
    }

    [Fact]
    public async Task 编辑题注需要主人身份有效请求并且照片属于当前相册() {
        await using var harness = await WithPhotoAsync();
        Assert.Equal(403, await WriteAsync(harness, "访客", owner: false));
        Assert.Equal(400, await WriteAsync(harness, "无效请求", valid: false));
        Assert.Equal(404, await WriteAsync(harness, "其他相册", album: 2));
        Assert.Null(await ReadAsync(harness));
    }

    [Fact]
    public async Task 夜航只取相册照片并处理空相册和单张相册() {
        await using var harness = SqliteHarness.Create();
        var album = new PhotoAlbum { Title = "夜航" };
        _ = harness.Db.PhotoAlbums.Add(album);
        _ = await harness.Db.SaveChangesAsync();
        Assert.Empty(await SpaGalleryEndpoints.DrawFramesAsync(harness.Db, CancellationToken.None));
        album.Photos.Add(new AlbumPhoto { Url = "/gallery-samples/sample-01.svg", Caption = "自己的题注" });
        _ = await harness.Db.SaveChangesAsync();
        var single = Assert.Single(await SpaGalleryEndpoints.DrawFramesAsync(harness.Db, CancellationToken.None));
        Assert.True(single.HasSamples);
        Assert.Equal("夜航", single.Title);
        Assert.Equal("自己的题注", single.Photo.Caption);
        _ = harness.Db.PhotoAlbums.Remove(album);
        _ = await harness.Db.SaveChangesAsync();
        Assert.Empty(await SpaGalleryEndpoints.DrawFramesAsync(harness.Db, CancellationToken.None));
    }

    [Fact]
    public async Task 夜航每卷限十二张不重复并保留相册归属() {
        await using var harness = SqliteHarness.Create();
        foreach (var title in new[] { "海边", "岛上" }) {
            var album = new PhotoAlbum { Title = title };
            for (var i = 0; i < 10; i++) {
                album.Photos.Add(new AlbumPhoto { Url = $"/{title}/{i}.webp", Caption = title });
            }
            _ = harness.Db.PhotoAlbums.Add(album);
        }
        _ = await harness.Db.SaveChangesAsync();
        var frames = await SpaGalleryEndpoints.DrawFramesAsync(harness.Db, CancellationToken.None);
        Assert.Equal(12, frames.Length);
        Assert.Equal(12, frames.Select(frame => frame.Photo.Id).Distinct().Count());
        Assert.Equal(2, frames.Select(frame => frame.Title).Distinct().Count());
        Assert.All(frames, frame => {
            Assert.False(frame.HasSamples);
            Assert.Equal(frame.Title, frame.Photo.Caption);
        });
    }

    private static async Task<SqliteHarness> WithPhotoAsync() {
        var harness = SqliteHarness.Create();
        _ = harness.Db.PhotoAlbums.Add(new PhotoAlbum {
            Id = 1, Title = "沿途", Photos = [new AlbumPhoto { Id = 42, Url = "/image.webp" }]
        });
        _ = await harness.Db.SaveChangesAsync();
        return harness;
    }

    private static Task<string?> ReadAsync(SqliteHarness harness) =>
        harness.Db.AlbumPhotos.AsNoTracking().Select(photo => photo.Caption).SingleAsync();

    private static async Task<int> WriteAsync(SqliteHarness harness, string text,
        string? original = null, bool owner = true, bool valid = true, int album = 1) {
        var context = new DefaultHttpContext();
        if (owner) {
            context.User = new ClaimsPrincipal(new ClaimsIdentity("test"));
        }
        await using var db = harness.CreateContext();
        var result = await SpaGalleryEndpoints.SaveCaptionAsync(album, 42, new(text, original), context,
            db, new Validation(valid), CancellationToken.None);
        return Assert.IsAssignableFrom<IStatusCodeHttpResult>(result).StatusCode ?? StatusCodes.Status200OK;
    }

    private sealed class Validation(bool valid) : IAntiforgery {
        public Task<bool> IsRequestValidAsync(HttpContext httpContext) => Task.FromResult(valid);
        public AntiforgeryTokenSet GetAndStoreTokens(HttpContext httpContext) => throw new NotSupportedException();
        public AntiforgeryTokenSet GetTokens(HttpContext httpContext) => throw new NotSupportedException();
        public void SetCookieTokenAndHeader(HttpContext httpContext) => throw new NotSupportedException();
        public Task ValidateRequestAsync(HttpContext httpContext) => throw new NotSupportedException();
    }
}
