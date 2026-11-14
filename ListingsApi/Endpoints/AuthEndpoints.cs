using System.Security.Claims;
using ListingsApi.Auth;
using ListingsApi.Contracts;
using ListingsApi.Services;
using ListingsApi.Validators;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.IdentityModel.JsonWebTokens;

namespace ListingsApi.Endpoints;

public record MeResponse(int Id, string Email);

public static class AuthEndpoints
{
    public static void MapAuthEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/auth").WithTags("Аутентификация и JWT");

        group.MapPost("/register", async (RegisterRequest r, AuthService auth) =>
            TypedResults.Ok(await auth.RegisterAsync(r)))
        .AddEndpointFilter<ValidationFilter<RegisterRequest>>()
        .ProducesValidationProblem()
        .WithName("Register")
        .WithSummary("Регистрация нового пользователя");

        group.MapPost("/login", async Task<Results<Ok<AuthResponse>, ProblemHttpResult>>
            (LoginRequest r, AuthService auth) =>
            await auth.LoginAsync(r) is { } res
                ? TypedResults.Ok(res)
                : TypedResults.Problem("Неверный email или пароль", statusCode: 401))
        .WithName("Login")
        .WithSummary("Вход в систему с получением JWT токена");

        group.MapGet("/me", (ClaimsPrincipal user) =>
            TypedResults.Ok(new MeResponse(
                user.GetUserId(),
                user.FindFirstValue(JwtRegisteredClaimNames.Email) ?? user.FindFirstValue(ClaimTypes.Email) ?? "")))
        .RequireAuthorization()
        .WithName("GetCurrentUser")
        .WithSummary("Данные текущего авторизованного пользователя");
    }
}
