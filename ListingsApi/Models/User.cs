namespace ListingsApi.Models;

public class User
{
    public int Id { get; set; }
    public string Email { get; set; } = "";          // всегда в нижнем регистре
    public string PasswordHash { get; set; } = "";   // хеш пароля
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<Listing> Listings { get; set; } = [];
}
