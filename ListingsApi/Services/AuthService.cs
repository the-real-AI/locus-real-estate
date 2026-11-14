using ListingsApi.Auth;
using ListingsApi.Contracts;
using ListingsApi.Data;
using ListingsApi.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace ListingsApi.Services;

public class AuthService(
    ListingsDbContext db,
    IPasswordHasher<User> hasher,
    TokenService tokens,
    ILogger<AuthService> logger)
{
    public static string Normalize(string email) => email.Trim().ToLowerInvariant();

    public async Task<AuthResponse> RegisterAsync(RegisterRequest r)
    {
        var normalizedEmail = Normalize(r.Email);
        var user = new User
        {
            Email = normalizedEmail,
            CreatedAt = DateTime.UtcNow
        };
        user.PasswordHash = hasher.HashPassword(user, r.Password);

        db.Users.Add(user);
        await db.SaveChangesAsync();

        logger.LogInformation("Зарегистрирован пользователь {UserId}", user.Id);
        return Issue(user);
    }

    public async Task<AuthResponse?> LoginAsync(LoginRequest r)
    {
        var email = Normalize(r.Email);
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email);
        if (user is null)
        {
            logger.LogWarning("Неудачная попытка входа: пользователь не найден");
            return null;
        }

        var result = hasher.VerifyHashedPassword(user, user.PasswordHash, r.Password);
        if (result == PasswordVerificationResult.Failed)
        {
            logger.LogWarning("Неудачная попытка входа для пользователя {UserId}: неверный пароль", user.Id);
            return null;
        }

        logger.LogInformation("Пользователь {UserId} успешно выполнил вход", user.Id);
        return Issue(user);
    }

    public async Task<UserResponse?> GetCurrentUserAsync(int userId)
    {
        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId);
        return user is null ? null : new UserResponse(user.Id, user.Email, user.CreatedAt);
    }

    private AuthResponse Issue(User user)
    {
        var (token, expires) = tokens.Create(user);
        return new AuthResponse(token, expires, user.Id, user.Email);
    }
}
