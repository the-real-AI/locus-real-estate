using System.Security.Claims;
using ListingsApi.Auth;
using ListingsApi.Contracts;
using ListingsApi.Models;
using ListingsApi.Services;
using ListingsApi.Validators;
using Microsoft.AspNetCore.Http.HttpResults;

namespace ListingsApi.Endpoints;

public static class ListingEndpoints
{
    public static void MapListingEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/listings").WithTags("Объявления недвижимости (Minimal API)");

        // 1. GET /api/listings/count
        group.MapGet("/count", async (ListingService service) =>
            TypedResults.Ok(new CountResponse(await service.GetCountAsync())))
        .WithName("GetListingsCount")
        .WithSummary("Количество объявлений")
        .WithDescription("Возвращает общее количество объявлений в хранилище");

        // 2. GET /api/listings (с пагинацией, фильтрацией и сортировкой — Уроки 3, 5, 8)
        group.MapGet("/", async (
            ListingService service,
            ClaimsPrincipal user,
            int? districtId,
            decimal? maxPrice,
            string? sort,
            int? page,
            int? pageSize) =>
        {
            int? userId = user.Identity?.IsAuthenticated == true ? user.GetUserId() : null;

            if (page.HasValue || pageSize.HasValue || !string.IsNullOrEmpty(sort))
            {
                var p = page ?? 1;
                var ps = pageSize ?? 6; // по умолчанию 6 по уроку 8
                var paged = await service.GetPageAsync(districtId, maxPrice, p, ps, sort, userId);
                return Results.Ok(paged);
            }

            var all = await service.GetAllAsync(userId);
            return Results.Ok(all);
        })
        .WithName("GetListings")
        .WithSummary("Список объявлений с фильтрами, пагинацией и сортировкой");

        // 3. GET /api/listings/{id}
        group.MapGet("/{id:int}", async (int id, ListingService service, ClaimsPrincipal user) =>
        {
            int? userId = user.Identity?.IsAuthenticated == true ? user.GetUserId() : null;
            var listing = await service.GetByIdAsync(id, userId);
            return listing is not null ? Results.Ok(listing) : Results.NotFound();
        })
        .WithName("GetListing")
        .WithSummary("Получить объявление по id");

        // 4. POST /api/listings — создание только авторизованными пользователями (Уроки 6, 7)
        group.MapPost("/", async Task<Results<Created<ListingResponse>, ValidationProblem>>
            (CreateListingRequest request, ListingService service, ClaimsPrincipal user) =>
        {
            var userId = user.GetUserId();
            var created = await service.CreateAsync(request, userId);
            if (created is null)
            {
                return TypedResults.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["districtId"] = ["Указанный район не найден"]
                });
            }

            return TypedResults.Created($"/api/listings/{created.Id}", created);
        })
        .AddEndpointFilter<ValidationFilter<CreateListingRequest>>()
        .ProducesValidationProblem()
        .RequireAuthorization()
        .WithName("CreateListing")
        .WithSummary("Создать объявление (требуется JWT токен)");

        // 5. PUT /api/listings/{id} — редактирование только автором (Уроки 6, 7)
        group.MapPut("/{id:int}", async (int id, UpdateListingRequest request, ListingService service, ClaimsPrincipal user) =>
        {
            var userId = user.GetUserId();
            var result = await service.UpdateAsync(id, request, userId);
            return result switch
            {
                ChangeResult.Ok        => Results.NoContent(),
                ChangeResult.NotFound  => Results.NotFound(),
                ChangeResult.Forbidden => Results.Problem("Вы можете редактировать только свои объявления", statusCode: 403),
                _                      => Results.StatusCode(500)
            };
        })
        .AddEndpointFilter<ValidationFilter<UpdateListingRequest>>()
        .ProducesValidationProblem()
        .RequireAuthorization()
        .WithName("UpdateListing")
        .WithSummary("Редактировать объявление (только автор)");

        // 6. DELETE /api/listings/{id} — удаление только автором (Урок 7)
        group.MapDelete("/{id:int}", async (int id, ListingService service, ClaimsPrincipal user) =>
        {
            var userId = user.GetUserId();
            var result = await service.DeleteAsync(id, userId);
            return result switch
            {
                ChangeResult.Ok        => Results.NoContent(),
                ChangeResult.NotFound  => Results.NotFound(),
                ChangeResult.Forbidden => Results.Problem("Вы можете удалять только свои объявления", statusCode: 403),
                _                      => Results.StatusCode(500)
            };
        })
        .RequireAuthorization()
        .WithName("DeleteListing")
        .WithSummary("Удалить объявление (только автор)");

        // 7. POST /api/listings/{id}/photo — загрузка фото через IPhotoStorage (Уроки 8 и 9)
        group.MapPost("/{id:int}/photo", async Task<Results<Ok<PhotoResponse>,
                NotFound, ForbidHttpResult, ValidationProblem>>
            (int id, IFormFile file, ClaimsPrincipal user, ListingService service) =>
            await service.SetPhotoAsync(id, user.GetUserId(), file) switch
            {
                { Result: ChangeResult.NotFound }  => TypedResults.NotFound(),
                { Result: ChangeResult.Forbidden } => TypedResults.Forbid(),
                { Error: { } e }                   => TypedResults.ValidationProblem(new Dictionary<string, string[]> { ["file"] = [e] }),
                { Url: { } url }                   => TypedResults.Ok(new PhotoResponse(url)),
                _                                  => TypedResults.NotFound()
            })
        .RequireAuthorization()
        .DisableAntiforgery()
        .WithName("UploadListingPhoto")
        .WithSummary("Загрузить фото к объявлению (только автор)");

        // 8. Legacy Upload эндпоинт для совместимости
        group.MapPost("/upload", async (IFormFile file, IPhotoStorage storage) =>
        {
            if (file is null || file.Length == 0)
                return Results.BadRequest("Файл фотографии не выбран");

            var error = PhotoRules.Check(file);
            if (error is not null)
                return Results.BadRequest(error);

            var url = await storage.SaveAsync(file);
            return Results.Ok(new FileUploadResponse(url, Path.GetFileName(url)));
        })
        .DisableAntiforgery()
        .WithName("UploadGenericPhoto");
    }
}
