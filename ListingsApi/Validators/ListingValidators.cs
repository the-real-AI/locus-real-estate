using FluentValidation;
using ListingsApi.Contracts;
using ListingsApi.Data;
using Microsoft.EntityFrameworkCore;

namespace ListingsApi.Validators;

public abstract class ListingFieldsValidator<T> : AbstractValidator<T> where T : IListingFields
{
    protected ListingFieldsValidator(ListingsDbContext db)
    {
        RuleFor(x => x.Title)
            .NotEmpty().WithMessage("Укажите заголовок")
            .MaximumLength(200).WithMessage("Не длиннее 200 символов");

        RuleFor(x => x.Price)
            .GreaterThan(0).WithMessage("Цена больше 0")
            .LessThanOrEqualTo(1_000_000_000).WithMessage("Слишком большая цена");

        RuleFor(x => x.Rooms)
            .InclusiveBetween(1, 10).WithMessage("Комнат — от 1 до 10");

        RuleFor(x => x.Address)
            .NotEmpty().WithMessage("Укажите адрес объекта")
            .MaximumLength(300).WithMessage("Не длиннее 300 символов");

        When(x => x.DistrictId.HasValue, () =>
        {
            RuleFor(x => x.DistrictId!.Value)
                .MustAsync((id, ct) => db.Districts.AnyAsync(d => d.Id == id, ct))
                .WithMessage("Указанный район не найден в базе данных");
        });
    }
}

public class CreateListingRequestValidator(ListingsDbContext db)
    : ListingFieldsValidator<CreateListingRequest>(db);

public class UpdateListingRequestValidator(ListingsDbContext db)
    : ListingFieldsValidator<UpdateListingRequest>(db);
