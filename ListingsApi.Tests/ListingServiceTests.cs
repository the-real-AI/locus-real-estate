using ListingsApi.Contracts;
using ListingsApi.Data;
using ListingsApi.Models;
using ListingsApi.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace ListingsApi.Tests;

public class ListingServiceTests : IDisposable
{
    private readonly SqliteConnection _conn;
    private readonly ListingsDbContext _db;
    private readonly FakePhotoStorage _photos = new();
    private readonly ListingService _service;

    public ListingServiceTests()
    {
        _conn = new SqliteConnection("Data Source=:memory:");
        _conn.Open();
        var options = new DbContextOptionsBuilder<ListingsDbContext>().UseSqlite(_conn).Options;
        _db = new ListingsDbContext(options);
        _db.Database.EnsureCreated();

        // Seed district
        _db.Districts.Add(new District { Id = 1, Name = "Юнусабад" });
        _db.SaveChanges();

        _service = new ListingService(_db, _photos, NullLogger<ListingService>.Instance);
    }

    [Fact]
    public async Task CreateAsync_CreatesListingAndReturnsResponse()
    {
        var req = new CreateListingRequest("Светлая 2-комн", 65000, "Юнусабад", "ул. Амира Темура 12", 2, DistrictId: 1);
        var created = await _service.CreateAsync(req, 101);

        Assert.NotNull(created);
        Assert.Equal("Светлая 2-комн", created.Title);
        Assert.Equal(65000, created.Price);
        Assert.Equal("101", created.OwnerId);
    }

    [Fact]
    public async Task SetPhotoAsync_ChecksOwnerAndStoresPhoto()
    {
        var req = new CreateListingRequest("Светлая 2-комн", 65000, "Юнусабад", "ул. Амира Темура 12", 2, DistrictId: 1);
        var created = await _service.CreateAsync(req, 101);

        var file = new FormFile(Stream.Null, 0, 1024, "file", "photo.jpg");

        // Attempt by different user -> Forbidden
        var forbiddenResult = await _service.SetPhotoAsync(created!.Id, 999, file);
        Assert.Equal(ChangeResult.Forbidden, forbiddenResult.Result);

        // Attempt by owner -> Ok
        var okResult = await _service.SetPhotoAsync(created.Id, 101, file);
        Assert.Equal(ChangeResult.Ok, okResult.Result);
        Assert.Equal("/uploads/photo.jpg", okResult.Url);
    }

    public void Dispose()
    {
        _db.Dispose();
        _conn.Dispose();
    }
}
