// Licensed under the MIT License. See LICENSE in the project root.
using Microsoft.AspNetCore.ResponseCompression;
using Microsoft.Net.Http.Headers;

namespace OurStory.Web.Infrastructure;

/// <summary>
/// dotnet publish 已为 Vite 的不可变脚本和样式生成 .br 和 .gz。
/// 只对这些文件复用压缩结果，其余请求仍交给原来的管道。
/// </summary>
internal static class PublishedBundles {
    private const string Prefix = "/spa/assets/";
    internal const string Immutable = "public, max-age=31536000, immutable";

    internal static void UsePublishedBundles(this WebApplication app) {
        var directory = Path.Combine(app.Environment.WebRootPath ?? "wwwroot", "spa", "assets");
        if (app.Environment.IsDevelopment() || !Directory.Exists(directory)) {
            return;
        }
        var bundles = Read(directory);
        if (bundles.Count == 0) {
            return;
        }

        var compression = app.Services.GetRequiredService<IResponseCompressionProvider>();
        _ = app.Use(async (context, next) => {
            var request = context.Request;
            var path = request.Path.Value;
            if (path is not null && bundles.TryGetValue(path, out var choices) &&
                (HttpMethods.IsGet(request.Method) || HttpMethods.IsHead(request.Method))) {
                context.Response.Headers.Vary = HeaderNames.AcceptEncoding;
                if (!request.Headers.ContainsKey(HeaderNames.Range) &&
                    compression.GetCompressionProvider(context)?.EncodingName is { } encoding &&
                    choices.TryGetValue(encoding, out var response)) {
                    context.Response.Headers.ContentEncoding = encoding;
                    context.Response.Headers.CacheControl = Immutable;
                    await response.ExecuteAsync(context);
                    return;
                }
            }
            await next(context);
        });
    }

    // No file path is built from a request. Keep the ordinary static-file
    // path when publishing without compression or when a variant is larger.
    internal static Dictionary<string, Dictionary<string, IResult>> Read(string directory) {
        var entries = new Dictionary<string, Dictionary<string, IResult>>(StringComparer.Ordinal);
        foreach (var file in new DirectoryInfo(directory).EnumerateFiles()) {
            var mime = file.Extension switch {
                ".js" => "text/javascript",
                ".css" => "text/css",
                _ => null,
            };
            if (mime is null) {
                continue;
            }
            var variants = new Dictionary<string, IResult>(StringComparer.Ordinal);
            foreach (var (suffix, encoding) in new[] { (".br", "br"), (".gz", "gzip") }) {
                var packed = new FileInfo(file.FullName + suffix);
                if (!packed.Exists || packed.LastWriteTimeUtc < file.LastWriteTimeUtc ||
                    packed.Length == 0 || packed.Length >= file.Length) {
                    continue;
                }
                var tag = new EntityTagHeaderValue($"\"{packed.LastWriteTimeUtc.Ticks:x}-{packed.Length:x}-{encoding}\"");
                variants[encoding] = Results.File(packed.FullName, mime, lastModified: packed.LastWriteTimeUtc, entityTag: tag);
            }
            if (variants.Count > 0) {
                entries.Add(Prefix + file.Name, variants);
            }
        }
        return entries;
    }
}
