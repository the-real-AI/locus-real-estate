namespace ListingsApi.Contracts;

// Поля, которые есть и при создании, и при изменении — по ним общий валидатор FluentValidation (Урок 6)
public interface IListingFields
{
    string Title { get; }
    decimal Price { get; }
    string District { get; }
    string Address { get; }
    int Rooms { get; }
    int? DistrictId { get; }
}

// то, что клиент присылает при создании (с полями Address, DistrictId, ImageUrl и OwnerId)
public record CreateListingRequest(
    string Title,
    decimal Price,
    string District,
    string Address,
    int Rooms,
    int? DistrictId = null,
    string? ImageUrl = null,
    string? OwnerId = null
) : IListingFields;

// то, что клиент присылает при полной замене (PUT)
public record UpdateListingRequest(
    string Title,
    decimal Price,
    string District,
    string Address,
    int Rooms,
    int? DistrictId = null,
    string? ImageUrl = null,
    string? OwnerId = null
) : IListingFields;

// то, что клиент присылает при частичном обновлении цены (PATCH)
public record PatchPriceRequest(decimal Price);

// то, что клиент получает в ответе
public record ListingResponse(
    int Id,
    string Title,
    decimal Price,
    string District,
    string Address,
    int Rooms,
    string ImageUrl,
    string? PhotoUrl,
    string OwnerId,
    DateTime CreatedAt,
    bool CanEdit = false
);

// ответ после загрузки файла фото (Уроки 8 и 9)
public record FileUploadResponse(string Url, string FileName);

// ответ для количества элементов (GET /api/listings/count)
public record CountResponse(int Count);

// одна страница списка: объявления + сколько их всего (Урок 8)
public record PagedResponse<T>(List<T> Items, int Total, int Page, int PageSize);

// псевдоним/совместимость для PagedResult
public record PagedResult<T>(IReadOnlyList<T> Items, int Total, int Page, int PageSize);

// DTO контракты для районов (Урок 3 EF Core)
public record DistrictResponse(int Id, string Name, int ListingsCount);
public record CreateDistrictRequest(string Name);
