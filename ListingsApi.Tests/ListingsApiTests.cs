using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using ListingsApi.Contracts;
using Microsoft.AspNetCore.Mvc;
using Xunit;

namespace ListingsApi.Tests;

public class ListingsApiTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private readonly HttpClient _client = factory.CreateClient();

    private async Task<string> RegisterAsync(string email)
    {
        var res = await _client.PostAsJsonAsync("/api/auth/register", new RegisterRequest(email, "secret123"));
        res.EnsureSuccessStatusCode();
        var auth = await res.Content.ReadFromJsonAsync<AuthResponse>();
        return auth!.Token;
    }

    [Fact]
    public async Task Список_отдаёт_200_и_пагинацию()
    {
        var page = await _client.GetFromJsonAsync<PagedResponse<ListingResponse>>("/api/listings?pageSize=2");

        Assert.NotNull(page);
        Assert.True(page.Items.Count <= 2);
        Assert.Equal(2, page.PageSize);
    }

    [Fact]
    public async Task Создание_без_токена_даёт_401()
    {
        var res = await _client.PostAsJsonAsync("/api/listings", new CreateListingRequest("Кв", 100, "Чиланзар", "ул. 1", 2));
        Assert.Equal(HttpStatusCode.Unauthorized, res.StatusCode);
    }

    [Fact]
    public async Task Пустой_title_даёт_400_с_errors_title()
    {
        var token = await RegisterAsync($"v{Guid.NewGuid():N}@test.uz");
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

        var res = await _client.PostAsJsonAsync("/api/listings", new CreateListingRequest("", 100, "Чиланзар", "ул. 1", 2));

        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
        var problem = await res.Content.ReadFromJsonAsync<ValidationProblemDetails>();
        Assert.NotNull(problem);
        Assert.Contains("title", problem.Errors.Keys);
    }

    [Fact]
    public async Task С_токеном_создаётся_201_и_автор_я()
    {
        var token = await RegisterAsync($"c{Guid.NewGuid():N}@test.uz");
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

        var res = await _client.PostAsJsonAsync("/api/listings", new CreateListingRequest("Уютная квартира", 55000, "Чиланзар", "ул. Катартал 5", 2));

        Assert.Equal(HttpStatusCode.Created, res.StatusCode);
        var created = await res.Content.ReadFromJsonAsync<ListingResponse>();
        Assert.NotNull(created);
        Assert.True(created.CanEdit);
    }
}
