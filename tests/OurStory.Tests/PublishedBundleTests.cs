// Licensed under the MIT License. See LICENSE in the project root.
using Microsoft.AspNetCore.Http.HttpResults;
using OurStory.Web.Infrastructure;
using Xunit;

namespace OurStory.Tests;

public sealed class PublishedBundleTests : IDisposable {
    private readonly DirectoryInfo _folder = Directory.CreateTempSubdirectory("journal-bundles-");

    [Theory]
    [InlineData(".css", "text/css")]
    [InlineData(".js", "text/javascript")]
    public void 只索引发布目录内有原件且更小的两种压缩版本(string extension, string expectedType) {
        var name = "index-A123Bb_2" + extension;
        var path = Path.Combine(_folder.FullName, name);
        File.WriteAllText(path, new string('x', 300));
        File.WriteAllText(path + ".br", "br");
        File.WriteAllText(path + ".gz", "gzip");
        File.WriteAllText(path + ".map", new string('x', 300));
        File.WriteAllText(path + ".map.br", "ignored");
        File.WriteAllText(path + ".js.br", "missing source");
        var item = Assert.Single(PublishedBundles.Read(_folder.FullName));
        Assert.Equal("/spa/assets/" + name, item.Key);
        var br = Assert.IsType<PhysicalFileHttpResult>(item.Value["br"]);
        var gz = Assert.IsType<PhysicalFileHttpResult>(item.Value["gzip"]);
        Assert.Equal(path + ".br", br.FileName);
        Assert.Equal(path + ".gz", gz.FileName);
        Assert.Equal(expectedType, br.ContentType);
        Assert.Equal(expectedType, gz.ContentType);
        Assert.NotEqual(br.EntityTag, gz.EntityTag);
    }

    [Fact]
    public void 压缩版本过旧为空或者更大时保留原静态文件处理() {
        var path = Path.Combine(_folder.FullName, "index-A123Bb_2.js");
        File.WriteAllText(path, "source");
        File.WriteAllText(path + ".br", "old");
        File.SetLastWriteTimeUtc(path + ".br", DateTime.UtcNow.AddDays(-1));
        File.WriteAllText(path + ".gz", "");
        Assert.Empty(PublishedBundles.Read(_folder.FullName));
        File.WriteAllText(path + ".gz", "larger than source");
        Assert.Empty(PublishedBundles.Read(_folder.FullName));
    }

    public void Dispose() => _folder.Delete(recursive: true);
}
