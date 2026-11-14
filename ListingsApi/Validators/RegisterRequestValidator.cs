using FluentValidation;
using ListingsApi.Contracts;
using ListingsApi.Data;
using ListingsApi.Services;
using Microsoft.EntityFrameworkCore;

namespace ListingsApi.Validators;

public class RegisterRequestValidator : AbstractValidator<RegisterRequest>
{
    public RegisterRequestValidator(ListingsDbContext db)
    {
        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("Укажите email")
            .EmailAddress().WithMessage("Неверный формат email")
            .MaximumLength(256)
            .MustAsync(async (email, ct) =>
            {
                var normalized = AuthService.Normalize(email ?? "");
                return !await db.Users.AnyAsync(u => u.Email == normalized, ct);
            })
            .WithMessage("Этот email уже зарегистрирован");

        RuleFor(x => x.Password)
            .NotEmpty().WithMessage("Укажите пароль")
            .MinimumLength(8).WithMessage("Пароль должен содержать от 8 символов")
            .Matches("[0-9]").WithMessage("Пароль должен содержать хотя бы одну цифру");
    }
}
