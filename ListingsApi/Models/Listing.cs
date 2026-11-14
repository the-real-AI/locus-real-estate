using System.ComponentModel.DataAnnotations.Schema;

namespace ListingsApi.Models;

public class Listing
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public decimal Price { get; set; }
    public string District { get; set; } = "";
    public string Address { get; set; } = "";
    public int Rooms { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public int? DistrictId { get; set; }
    public District? DistrictNavigation { get; set; }

    public int? OwnerId { get; set; }
    public User? Owner { get; set; }

    // Хранение адреса фотографии (Уроки 8 и 9)
    public string? PhotoUrl { get; set; }

    // Совместимость с UI галереей — вычисляемое свойство, не маппируется в БД
    [NotMapped]
    public string? ImageUrl
    {
        get => PhotoUrl ?? _imageUrl;
        set => _imageUrl = value;
    }
    private string? _imageUrl;
}
