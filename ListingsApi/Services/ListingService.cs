using ListingsApi.Contracts;
using ListingsApi.Data;
using ListingsApi.Models;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace ListingsApi.Services;

public enum ChangeResult
{
    Ok,
    NotFound,
    Forbidden
}

public record PhotoResult(ChangeResult Result, string? Url = null, string? Error = null);
public record PhotoResponse(string Url);

public class ListingService(ListingsDbContext db, IPhotoStorage photos, ILogger<ListingService> logger)
{
    public static ListingResponse ToResponse(Listing l, int? currentUserId = null) =>
        new(
            l.Id,
            l.Title,
            l.Price,
            l.DistrictNavigation?.Name ?? l.District,
            l.Address,
            l.Rooms,
            l.PhotoUrl ?? l.ImageUrl ?? "",
            l.PhotoUrl,
            l.OwnerId?.ToString() ?? "",
            l.CreatedAt,
            CanEdit: currentUserId.HasValue && l.OwnerId == currentUserId.Value
        );

    // Пагинация, фильтрация и сортировка (Урок 8)
    public async Task<PagedResponse<ListingResponse>> GetPageAsync(
        int? districtId, decimal? maxPrice, int page, int pageSize, string? sort, int? currentUserId = null)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var query = db.Listings.AsNoTracking().Include(l => l.DistrictNavigation).AsQueryable();

        if (districtId is not null)
            query = query.Where(l => l.DistrictId == districtId);

        if (maxPrice is not null)
            query = query.Where(l => l.Price <= maxPrice);

        query = (sort ?? "new").ToLowerInvariant() switch
        {
            "price_asc" or "price" => query.OrderBy(l => l.Price),
            "price_desc" or "-price" => query.OrderByDescending(l => l.Price),
            _ => query.OrderByDescending(l => l.CreatedAt),
        };

        var total = await query.CountAsync();
        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        var responseItems = items.Select(l => ToResponse(l, currentUserId)).ToList();
        return new PagedResponse<ListingResponse>(responseItems, total, page, pageSize);
    }

    public async Task<List<ListingResponse>> GetAllAsync(int? currentUserId = null)
    {
        var items = await db.Listings.AsNoTracking().Include(l => l.DistrictNavigation).OrderByDescending(l => l.CreatedAt).ToListAsync();
        return items.Select(l => ToResponse(l, currentUserId)).ToList();
    }

    public async Task<int> GetCountAsync()
    {
        return await db.Listings.CountAsync();
    }

    public async Task<ListingResponse?> GetByIdAsync(int id, int? currentUserId = null)
    {
        var listing = await db.Listings.AsNoTracking().Include(l => l.DistrictNavigation).FirstOrDefaultAsync(l => l.Id == id);
        return listing is null ? null : ToResponse(listing, currentUserId);
    }

    public async Task<ListingResponse?> CreateAsync(CreateListingRequest request, int userId)
    {
        // Если указан DistrictId, валидируем
        District? district = null;
        if (request.DistrictId.HasValue)
        {
            district = await db.Districts.FindAsync(request.DistrictId.Value);
            if (district is null) return null;
        }
        else if (!string.IsNullOrWhiteSpace(request.District))
        {
            district = await db.Districts.FirstOrDefaultAsync(d => d.Name == request.District);
        }

        var listing = new Listing
        {
            Title = request.Title,
            Price = request.Price,
            District = district?.Name ?? request.District,
            Address = request.Address,
            Rooms = request.Rooms,
            DistrictId = district?.Id,
            OwnerId = userId,
            CreatedAt = DateTime.UtcNow,
            ImageUrl = request.ImageUrl
        };

        db.Listings.Add(listing);
        await db.SaveChangesAsync();

        logger.LogInformation("Создано объявление {ListingId} пользователем {UserId}", listing.Id, userId);
        return ToResponse(listing, userId);
    }

    public async Task<ChangeResult> UpdateAsync(int id, UpdateListingRequest request, int userId)
    {
        var listing = await db.Listings.FindAsync(id);
        if (listing is null) return ChangeResult.NotFound;
        if (listing.OwnerId.HasValue && listing.OwnerId != userId)
        {
            logger.LogWarning("Пользователь {UserId} пытался изменить чужое объявление {ListingId}", userId, id);
            return ChangeResult.Forbidden;
        }

        listing.Title = request.Title;
        listing.Price = request.Price;
        listing.Rooms = request.Rooms;
        listing.Address = request.Address;
        if (request.DistrictId.HasValue)
        {
            listing.DistrictId = request.DistrictId;
        }
        if (!string.IsNullOrWhiteSpace(request.District))
        {
            listing.District = request.District;
        }

        await db.SaveChangesAsync();
        logger.LogInformation("Объявление {ListingId} обновлено пользователем {UserId}", id, userId);
        return ChangeResult.Ok;
    }

    public async Task<ChangeResult> DeleteAsync(int id, int userId)
    {
        var listing = await db.Listings.FindAsync(id);
        if (listing is null) return ChangeResult.NotFound;
        if (listing.OwnerId.HasValue && listing.OwnerId != userId)
        {
            logger.LogWarning("Пользователь {UserId} пытался удалить чужое объявление {ListingId}", userId, id);
            return ChangeResult.Forbidden;
        }

        db.Listings.Remove(listing);
        await db.SaveChangesAsync();
        logger.LogInformation("Объявление {ListingId} удалено пользователем {UserId}", id, userId);
        return ChangeResult.Ok;
    }

    public async Task<ChangeResult> UpdatePriceAsync(int id, decimal price, int userId)
    {
        var listing = await db.Listings.FindAsync(id);
        if (listing is null) return ChangeResult.NotFound;
        if (listing.OwnerId.HasValue && listing.OwnerId != userId)
        {
            return ChangeResult.Forbidden;
        }

        listing.Price = price;
        await db.SaveChangesAsync();
        return ChangeResult.Ok;
    }

    // Сохранение фото через IPhotoStorage (Урок 9)
    public async Task<PhotoResult> SetPhotoAsync(int id, int userId, IFormFile file)
    {
        var listing = await db.Listings.FindAsync(id);
        if (listing is null) return new(ChangeResult.NotFound);
        if (listing.OwnerId.HasValue && listing.OwnerId != userId)
        {
            logger.LogWarning("Пользователь {UserId} пытался сменить фото чужого объявления {ListingId}", userId, id);
            return new(ChangeResult.Forbidden);
        }

        var error = PhotoRules.Check(file);
        if (error is not null) return new(ChangeResult.Ok, Error: error);

        var url = await photos.SaveAsync(file);
        listing.PhotoUrl = url;
        listing.ImageUrl = url;
        await db.SaveChangesAsync();

        logger.LogInformation("Фото {Url} добавлено к объявлению {ListingId}", url, id);
        return new(ChangeResult.Ok, Url: url);
    }
}
