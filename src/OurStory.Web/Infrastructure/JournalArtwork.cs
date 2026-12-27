// Licensed under the MIT License. See LICENSE in the project root.

using Microsoft.Extensions.Caching.Memory;
using OurStory.Services.Storage;
using System.Security.Cryptography;

namespace OurStory.Web.Infrastructure;

/// <summary>
/// 一些早期的示例手记把带白心和文字的 JPEG 当作普通附件上传，文件名是随机的。
/// 只在展示时认出六份已知样本。原附件、作者的编辑内容和远程 URL 都保留原样。
/// </summary>
internal sealed class JournalArtwork(StoragePaths paths, IMemoryCache? cache) {
    private static readonly Dictionary<long, (string Digest, string Name)> Prints = new() {
        [62400] = ("E884D042B12EAB4EE5B255B5B2B6F7EEC68E75CF85589EE33BE70F171E72DDFA", "walk"),
        [64127] = ("EBFB1FF70DFBBB7D1C40D4375702CC02D39B8883B637F4BFDC4EB95BC46E8ADD", "cake"),
        [64937] = ("08A20E1CC95D73958998A4991D18C2201C8D759EF32295A07B9714E46D99D346", "rail"),
        [65044] = ("0DE34CB3F874449195CB475E1E4FD289EA7C5A9F0244B7BC276E43DE01A9E254", "supper"),
        [65222] = ("138EE5DF71DAD76186BD5613EB3D3883D61B49BB018D3EC0777646496FA76DC7", "ordinary"),
        [68463] = ("2447846145BBE71267D650FCFDBAA4ED8D701E9FB8365B30EC84097C87294F81", "first"),
    };

    public string? Find(string key) {
        if (Path.IsPathRooted(key) || !ObjectKeyFactory.IsSafe(key)) {
            return null;
        }

        try {
            var file = new FileInfo(Path.Combine(paths.UploadsRoot, key));
            // 上传图片绝大多数到这里就返回。只读长度命中的旧 JPEG，不解码图片。
            if (!file.Exists || !Prints.TryGetValue(file.Length, out var plate)) {
                return null;
            }

            var id = (nameof(JournalArtwork), key, file.Length, file.LastWriteTimeUtc.Ticks);
            if (cache is not null && cache.TryGetValue(id, out string? cached)) {
                return cached;
            }

            using var stream = file.OpenRead();
            var result = Convert.ToHexString(SHA256.HashData(stream)) == plate.Digest ? plate.Name : null;
            _ = cache?.Set(id, result, TimeSpan.FromHours(12));
            return result;
        } catch (Exception exception) when (exception is IOException or UnauthorizedAccessException) {
            return null;
        }
    }
}
