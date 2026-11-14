using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;

namespace ListingsApi.Services;

public class LocalPhotoStorage(IWebHostEnvironment env) : IPhotoStorage
{
    public async Task<string> SaveAsync(IFormFile file, CancellationToken ct = default)
    {
        var uploadsDir = Path.Combine(env.WebRootPath ?? "wwwroot", "uploads");
        if (!Directory.Exists(uploadsDir))
        {
            Directory.CreateDirectory(uploadsDir);
        }

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        var uniqueName = $"{Guid.NewGuid()}{ext}";
        var path = Path.Combine(uploadsDir, uniqueName);

        await using var stream = File.Create(path);
        await file.CopyToAsync(stream, ct);

        return $"/uploads/{uniqueName}";
    }
}
