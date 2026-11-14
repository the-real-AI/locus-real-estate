using System.ComponentModel.DataAnnotations;

namespace ListingsApi.Auth;

public class JwtOptions
{
    [Required]
    public string Issuer { get; init; } = "listings-api";

    [Required]
    public string Audience { get; init; } = "listings-client";

    [Required, MinLength(32, ErrorMessage = "Jwt:Key должен быть не короче 32 символов: dotnet user-secrets set \"Jwt:Key\" \"...\"")]
    public string Key { get; init; } = "locus-real-estate-super-secure-jwt-secret-key-2026-minimum-32-chars!";

    public int ExpiresMinutes { get; init; } = 60;
}
