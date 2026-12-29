// Copyright (c) 2026 Keeleycenc.
// Licensed under the MIT License.
// See LICENSE file in the project root for full license information.

using Microsoft.AspNetCore.Antiforgery;
using Microsoft.EntityFrameworkCore;
using OurStory.Core.Entities;
using OurStory.Core.Time;
using OurStory.Data;
using OurStory.Services.Storage;
using OurStory.Web.Infrastructure;

namespace OurStory.Web.Api;

/// <summary>
/// 相册接口：独立于点滴的相册体系。
/// 访客可以浏览相册和照片，管理员可以自定义分类、上传与删除照片。
/// </summary>
public static partial class SpaGalleryEndpoints {
    public static void MapSpaGalleryEndpoints(this WebApplication app) {
        ArgumentNullException.ThrowIfNull(app);

        _ = app.MapGet("/api/gallery/albums", async (
            bool? preview,
            OurStoryDbContext db,
            SiteClock clock,
            MediaUrls media,
            CancellationToken cancellationToken) => {
                // 用相册、上传时间索引找封面，列表不再加载全部照片实体。
                var query = db.PhotoAlbums.AsNoTracking()
                    .OrderBy(album => album.SortOrder)
                    .ThenBy(album => album.Id)
                    .Select(album => new {
                        album.Id,
                        album.Title,
                        album.Description,
                        count = album.Photos.Count,
                        hasSamples = album.Photos.Any(p => p.Url.StartsWith("/gallery-samples/sample-")),
                        latest = album.Photos.OrderByDescending(p => p.UploadedAt).ThenByDescending(p => p.Id)
                            .Select(p => new { p.Url, p.UploadedAt }).FirstOrDefault()
                    });
                var albums = await (preview == true ? query.Take(3) : query).ToArrayAsync(cancellationToken);

                return Results.Json(new {
                    albums = albums.Select(album => {
                        var copy = AlbumCopy(album.Title, album.Description, album.hasSamples);
                        return new {
                            album.Id,
                            copy.Title,
                            copy.Description,
                            cover = album.latest is null ? null : AlbumImage(album.latest.Url, media),
                            photoCount = album.count,
                            latestUpload = album.latest is null ? null : clock.ToLocal(album.latest.UploadedAt).ToString("yyyy-MM-dd")
                        };
                    }),
                    total = albums.Sum(album => album.count)
                });
            });

        _ = app.MapGet("/api/gallery/reel", async (
            HttpContext context,
            OurStoryDbContext db,
            SiteClock clock,
            MediaUrls media,
            CancellationToken cancellationToken) => {
                context.Response.Headers.CacheControl = "private, no-store";
                var frames = await DrawFramesAsync(db, cancellationToken);
                return Results.Json(frames.Select(frame => FramePayload(frame, clock, media)));
            });

        _ = app.MapGet("/api/gallery/albums/{id:int}", async (
            int id,
            OurStoryDbContext db,
            SiteClock clock,
            MediaUrls media,
            CancellationToken cancellationToken) => {
                var album = await db.PhotoAlbums
                    .Include(item => item.Photos)
                    .AsNoTracking()
                    .FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
                if (album is null) {
                    return Results.NotFound();
                }

                return Results.Json(new {
                    album = AlbumCard(album, clock, media),
                    photos = album.Photos
                        .OrderByDescending(photo => photo.UploadedAt)
                        .ThenByDescending(photo => photo.Id)
                        .Select(photo => PhotoPayload(photo, clock, media))
                });
            });

        _ = app.MapPost("/api/gallery/albums", async (
            AlbumRequest? request,
            HttpContext context,
            OurStoryDbContext db,
            IAntiforgery antiforgery,
            CancellationToken cancellationToken) => {
                if (await SpaPayloads.ValidateAntiforgeryAsync(context, antiforgery) is { } invalid) {
                    return invalid;
                }

                if (!context.User.IsOwner()) {
                    return Results.Json(new { ok = false, error = "只有主人才能整理相册。" },
                        statusCode: StatusCodes.Status403Forbidden);
                }

                var body = request ?? new AlbumRequest(null, null);
                var title = (body.Title ?? string.Empty).Trim();
                if (title.Length is 0 or > 60) {
                    return Results.Json(new { ok = false, error = "相册名称需要 1-60 个字符。" },
                        statusCode: StatusCodes.Status400BadRequest);
                }

                var now = DateTimeOffset.UtcNow;
                var maxSort = await db.PhotoAlbums.MaxAsync(album => (int?)album.SortOrder, cancellationToken) ?? 0;
                var album = new PhotoAlbum {
                    Title = title,
                    Description = string.IsNullOrWhiteSpace(body.Description) ? null : body.Description!.Trim(),
                    SortOrder = maxSort + 1,
                    CreatedAt = now,
                    UpdatedAt = now
                };
                _ = db.PhotoAlbums.Add(album);
                _ = await db.SaveChangesAsync(cancellationToken);

                return Results.Json(new { ok = true, id = album.Id });
            });

        _ = app.MapPatch("/api/gallery/albums/{id:int}", async (
            int id,
            AlbumRequest? request,
            HttpContext context,
            OurStoryDbContext db,
            IAntiforgery antiforgery,
            CancellationToken cancellationToken) => {
                if (await SpaPayloads.ValidateAntiforgeryAsync(context, antiforgery) is { } invalid) {
                    return invalid;
                }

                if (!context.User.IsOwner()) {
                    return Results.Json(new { ok = false, error = "只有主人才能整理相册。" },
                        statusCode: StatusCodes.Status403Forbidden);
                }

                var album = await db.PhotoAlbums.FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
                if (album is null) {
                    return Results.NotFound();
                }

                var body = request ?? new AlbumRequest(null, null);
                var title = (body.Title ?? string.Empty).Trim();
                if (title.Length is 0 or > 60) {
                    return Results.Json(new { ok = false, error = "相册名称需要 1-60 个字符。" },
                        statusCode: StatusCodes.Status400BadRequest);
                }

                album.Title = title;
                album.Description = string.IsNullOrWhiteSpace(body.Description) ? null : body.Description!.Trim();
                album.UpdatedAt = DateTimeOffset.UtcNow;
                _ = await db.SaveChangesAsync(cancellationToken);

                return Results.Json(new { ok = true });
            });

        _ = app.MapDelete("/api/gallery/albums/{id:int}", async (
            int id,
            HttpContext context,
            OurStoryDbContext db,
            IAntiforgery antiforgery,
            CancellationToken cancellationToken) => {
                if (await SpaPayloads.ValidateAntiforgeryAsync(context, antiforgery) is { } invalid) {
                    return invalid;
                }

                if (!context.User.IsOwner()) {
                    return Results.Json(new { ok = false, error = "只有主人才能整理相册。" },
                        statusCode: StatusCodes.Status403Forbidden);
                }

                var album = await db.PhotoAlbums.Include(item => item.Photos)
                    .FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
                if (album is null) {
                    return Results.NotFound();
                }

                _ = db.PhotoAlbums.Remove(album);
                _ = await db.SaveChangesAsync(cancellationToken);

                return Results.Json(new { ok = true });
            });

        _ = app.MapPost("/api/gallery/albums/{id:int}/photos", async (
            int id,
            HttpRequest httpRequest,
            HttpContext context,
            OurStoryDbContext db,
            IAttachmentService attachments,
            IAntiforgery antiforgery,
            CancellationToken cancellationToken) => {
                if (await SpaPayloads.ValidateAntiforgeryAsync(context, antiforgery) is { } invalid) {
                    return invalid;
                }

                if (!context.User.IsOwner()) {
                    return Results.Json(new { ok = false, error = "只有主人才能上传照片。" },
                        statusCode: StatusCodes.Status403Forbidden);
                }

                var album = await db.PhotoAlbums.FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
                if (album is null) {
                    return Results.NotFound();
                }

                var form = await httpRequest.ReadFormAsync(cancellationToken);
                var files = form.Files;
                if (files.Count == 0) {
                    return Results.Json(new { ok = false, error = "还没有选要上传的照片。" },
                        statusCode: StatusCodes.Status400BadRequest);
                }

                var now = DateTimeOffset.UtcNow;
                var added = 0;
                foreach (var file in files) {
                    if (file.Length == 0) {
                        continue;
                    }

                    await using var stream = file.OpenReadStream();
                    var result = await attachments.UploadAsync(stream, file.FileName, file.Length, cancellationToken);
                    if (!result.Success) {
                        if (added > 0) {
                            album.UpdatedAt = now;
                            _ = await db.SaveChangesAsync(cancellationToken);
                        }

                        return Results.Json(new { ok = false, error = $"{file.FileName}：{result.Error}" },
                            statusCode: StatusCodes.Status400BadRequest);
                    }

                    _ = db.AlbumPhotos.Add(new AlbumPhoto {
                        AlbumId = album.Id,
                        Url = result.Url,
                        UploadedAt = now
                    });
                    added++;
                }

                if (added == 0) {
                    return Results.Json(new { ok = false, error = "还没有选要上传的照片。" },
                        statusCode: StatusCodes.Status400BadRequest);
                }

                album.UpdatedAt = now;
                _ = await db.SaveChangesAsync(cancellationToken);

                return Results.Json(new { ok = true, count = added });
            });

        _ = app.MapPatch("/api/gallery/albums/{id:int}/photos/{photoId:long}", SaveCaptionAsync);

        _ = app.MapDelete("/api/gallery/albums/{id:int}/photos/{photoId:long}", async (
            int id,
            long photoId,
            HttpContext context,
            OurStoryDbContext db,
            IMediaLibraryService library,
            MediaUrls media,
            IAntiforgery antiforgery,
            CancellationToken cancellationToken) => {
                if (await SpaPayloads.ValidateAntiforgeryAsync(context, antiforgery) is { } invalid) {
                    return invalid;
                }

                if (!context.User.IsOwner()) {
                    return Results.Json(new { ok = false, error = "只有主人才能整理相册。" },
                        statusCode: StatusCodes.Status403Forbidden);
                }

                var photo = await db.AlbumPhotos
                    .FirstOrDefaultAsync(item => item.Id == photoId && item.AlbumId == id, cancellationToken);
                if (photo is null) {
                    return Results.NotFound();
                }

                _ = db.AlbumPhotos.Remove(photo);
                _ = await db.SaveChangesAsync(cancellationToken);

                // 示例图片等静态资源没有对象键，直接跳过文件清理
                var objectKey = media.LocalKey(photo.Url);
                if (objectKey is not null) {
                    _ = await library.DeleteAsync(objectKey, cancellationToken);
                }

                return Results.Json(new { ok = true });
            });
    }

    internal sealed record ReelFrame(AlbumPhoto Photo, string Title, string? Description, bool HasSamples);

    // 夜航只抽取相册中的照片。先在数据库中抽一小卷，再查对应的相册文字，
    // 不加载相册全集，也不从附件库、点滴或纪念日抽取图片。
    internal static Task<ReelFrame[]> DrawFramesAsync(OurStoryDbContext db, CancellationToken cancellationToken) =>
        Frames(db.AlbumPhotos.AsNoTracking().OrderBy(_ => EF.Functions.Random()).Take(12))
            .ToArrayAsync(cancellationToken);

    internal static Task<ReelFrame[]> OnDayAsync(OurStoryDbContext db, SiteClock clock, DateOnly date,
        int skip, int take, CancellationToken cancellationToken) {
        var (from, until) = clock.DayBounds(date);
        var photos = db.AlbumPhotos.AsNoTracking().Where(p => p.UploadedAt >= from && p.UploadedAt < until)
            .OrderByDescending(p => p.UploadedAt).ThenByDescending(p => p.Id).Skip(skip).Take(take);
        return Frames(photos).ToArrayAsync(cancellationToken);
    }

    private static IQueryable<ReelFrame> Frames(IQueryable<AlbumPhoto> photos) =>
        photos.Select(p => new ReelFrame(p, p.Album!.Title, p.Album.Description,
            p.Album.Photos.Any(item => item.Url.StartsWith("/gallery-samples/sample-"))));

    internal static object FramePayload(ReelFrame frame, SiteClock clock, MediaUrls media) => new {
        photo = PhotoPayload(frame.Photo, clock, media),
        albumId = frame.Photo.AlbumId,
        albumTitle = AlbumCopy(frame.Title, frame.Description, frame.HasSamples).Title
    };

    internal static async Task<IResult> SaveCaptionAsync(
        int id,
        long photoId,
        CaptionRequest? body,
        HttpContext context,
        OurStoryDbContext db,
        IAntiforgery antiforgery,
        CancellationToken cancellationToken) {
        if (await SpaPayloads.ValidateAntiforgeryAsync(context, antiforgery) is { } invalid) {
            return invalid;
        }

        if (!context.User.IsOwner()) {
            return Results.Json(new { ok = false, error = "只有主人可以编辑题注。" }, statusCode: StatusCodes.Status403Forbidden);
        }

        if (body?.Caption is null || body.Caption.Length > 120) {
            return Results.Json(new { ok = false, error = "题注最多 120 个字符。" }, statusCode: StatusCodes.Status400BadRequest);
        }

        // 同时核对原文，避免两个人同时写字时覆盖对方刚保存的内容。
        var caption = string.IsNullOrWhiteSpace(body.Caption) ? null : body.Caption.Trim();
        var target = db.AlbumPhotos.Where(p => p.AlbumId == id && p.Id == photoId);
        var changed = await target.Where(p => p.Caption == body.OriginalCaption)
            .ExecuteUpdateAsync(update => update.SetProperty(p => p.Caption, caption), cancellationToken);
        if (changed == 0) {
            if (!await target.AnyAsync(cancellationToken)) {
                return Results.Json(new { ok = false, error = "照片已不在这本相册里。" }, statusCode: StatusCodes.Status404NotFound);
            }
            return Results.Json(new { ok = false, error = "题注刚有更新。请先复制这段话，重新打开相册再编辑。" },
                statusCode: StatusCodes.Status409Conflict);
        }
        return Results.Json(new { ok = true, caption });
    }

    private static object AlbumCard(PhotoAlbum album, SiteClock clock, MediaUrls media) {
        var copy = AlbumCopy(album.Title, album.Description,
            album.Photos.Any(photo => photo.Url.StartsWith("/gallery-samples/sample-", StringComparison.Ordinal)));
        DateTimeOffset? latest = album.Photos.Count == 0
            ? null
            : album.Photos.Max(photo => photo.UploadedAt);
        return new {
            id = album.Id,
            copy.Title,
            copy.Description,
            cover = album.Photos.Count == 0
                ? null
                : AlbumImage(album.Photos
                    .OrderByDescending(photo => photo.UploadedAt)
                    .ThenByDescending(photo => photo.Id)
                    .First().Url, media),
            photoCount = album.Photos.Count,
            latestUpload = latest is null ? null : clock.ToLocal(latest.Value).ToString("yyyy-MM-dd")
        };
    }

    // 仅替换带内置样片且标题、简介都保留出厂值的相册文案。不改写用户的记录。
    internal static (string Title, string? Description) AlbumCopy(string title, string? description, bool hasSamples) =>
        (hasSamples, title, description) switch {
            (true, "旅行随笔", "走过的路，看过的海。") => ("沿途", "再拐一个弯，海就来了。"),
            (true, "四季光影", "春樱、夏夜、秋叶、冬雪。") => ("岁时记", "从一瓣樱花，读到第一场雪。"),
            (true, "日常碎片", "不需要理由的随手一拍。") => ("幕间", "咖啡还热，街灯已经亮了。"),
            _ => (title, description)
        };

    private static object PhotoPayload(AlbumPhoto photo, SiteClock clock, MediaUrls media) => new {
        id = photo.Id,
        url = AlbumImage(photo.Url),
        thumb = AlbumImage(photo.Url, media),
        caption = photo.Caption,
        uploadedAt = clock.ToLocal(photo.UploadedAt).ToString("yyyy-MM-dd HH:mm"),
        uploadedOn = clock.ToLocal(photo.UploadedAt).ToString("yyyy-MM-dd")
    };

    // 新旧数据库都保留种子记录的原始路径。只为这 12 个内置示例提供新版图像。
    internal static string AlbumImage(string url, MediaUrls? thumbnail = null) {
        const string prefix = "/gallery-samples/sample-";
        if (url.StartsWith(prefix, StringComparison.Ordinal) && url.Length == prefix.Length + 6 &&
            url.EndsWith(".svg", StringComparison.Ordinal) &&
            int.TryParse(url.AsSpan(prefix.Length, 2), System.Globalization.NumberStyles.None, null, out var number) && number is >= 1 and <= 12) {
            // 旧示例图可能还在浏览器缓存中，仅让换了插画的六张重新加载。
            var version = number is 1 or 3 or 4 or 9 or 10 or 12 ? "?v=3" : "";
            return $"{prefix}{number:D2}{(thumbnail is null ? "" : "-thumb")}.webp{version}";
        }
        return thumbnail?.Thumb(url) ?? url;
    }

    public sealed record AlbumRequest(string? Title, string? Description);
    public sealed record CaptionRequest(string Caption, string? OriginalCaption);
}
