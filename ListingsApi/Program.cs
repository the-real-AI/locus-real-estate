using System.Text;
using System.Text.Json;
using FluentValidation;
using ListingsApi.Auth;
using ListingsApi.Data;
using ListingsApi.Endpoints;
using ListingsApi.Errors;
using ListingsApi.Models;
using ListingsApi.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// Порты Kestrel: 5000 (основной) и 5001 (админский)
builder.WebHost.ConfigureKestrel(options =>
{
    options.ListenAnyIP(5000);
    options.ListenAnyIP(5001);
});

// 1. Конфигурация JWT с проверкой при старте (Уроки 7 и 9)
builder.Services.AddOptions<JwtOptions>()
    .Bind(builder.Configuration.GetSection("Jwt"))
    .ValidateDataAnnotations()
    .ValidateOnStart();

var jwtKey = builder.Configuration["Jwt:Key"] ?? "locus-real-estate-super-secure-jwt-secret-key-2026-minimum-32-chars!";
var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "listings-api";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "listings-client";

// 2. Аутентификация и проверка JWT токенов
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtIssuer,
            ValidateAudience = true,
            ValidAudience = jwtAudience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromSeconds(30)
        };
    });

builder.Services.AddAuthorization();

// 3. База данных SQLite и сервисы
builder.Services.AddDbContext<ListingsDbContext>(options =>
    options.UseSqlite("Data Source=listings.db"));

builder.Services.AddScoped<IPasswordHasher<User>, PasswordHasher<User>>();
builder.Services.AddScoped<TokenService>();
builder.Services.AddScoped<AuthService>();
builder.Services.AddScoped<IPhotoStorage, LocalPhotoStorage>();
builder.Services.AddScoped<ListingService>();
builder.Services.AddScoped<ListingStore>(); // для обратной совместимости

// 4. Валидация FluentValidation и CamelCase имена в ProblemDetails (Урок 6)
builder.Services.AddValidatorsFromAssemblyContaining<Program>();
ValidatorOptions.Global.PropertyNameResolver = (type, member, expression) =>
    member is null ? null : JsonNamingPolicy.CamelCase.ConvertName(member.Name);

// 5. Обработка ошибок в едином месте (Урок 9)
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

builder.Services.AddOpenApi();
builder.Services.AddControllers();

// 6. CORS конфигурация
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.SetIsOriginAllowed(_ => true)
          .AllowAnyHeader()
          .AllowAnyMethod()
          .AllowCredentials()));

var app = builder.Build();

// Инициализация базы данных и каталога uploads
DbInitializer.Initialize(app);
var uploadsPath = Path.Combine(app.Environment.WebRootPath ?? "wwwroot", "uploads");
if (!Directory.Exists(uploadsPath))
{
    Directory.CreateDirectory(uploadsPath);
}

// 7. Конвейер middleware
app.UseExceptionHandler(); // вызывает GlobalExceptionHandler
app.UseCors();

// Перенаправление портов для админки (5001)
app.Use(async (context, next) =>
{
    if (context.Connection.LocalPort == 5001)
    {
        if (context.Request.Path == "/" || context.Request.Path == "/index.html")
        {
            context.Response.ContentType = "text/html; charset=utf-8";
            await context.Response.SendFileAsync(Path.Combine(app.Environment.WebRootPath, "admin.html"));
            return;
        }
    }
    else
    {
        if (context.Request.Path == "/admin.html" || context.Request.Path == "/admin")
        {
            context.Response.StatusCode = 404;
            var notFoundPath = Path.Combine(app.Environment.WebRootPath, "404.html");
            if (File.Exists(notFoundPath))
            {
                context.Response.ContentType = "text/html; charset=utf-8";
                await context.Response.SendFileAsync(notFoundPath);
            }
            return;
        }
    }
    await next();
});

app.UseStatusCodePages(async context =>
{
    if (context.HttpContext.Response.StatusCode == 404 && !context.HttpContext.Response.HasStarted)
    {
        context.HttpContext.Response.ContentType = "text/html; charset=utf-8";
        var path = Path.Combine(app.Environment.WebRootPath, "404.html");
        if (File.Exists(path))
        {
            await context.HttpContext.Response.SendFileAsync(path);
        }
    }
});

app.UseDefaultFiles();
app.UseStaticFiles();

app.UseAuthentication();
app.UseAuthorization();

app.MapOpenApi(); // /openapi/v1.json

app.UseSwaggerUI(options =>
{
    options.SwaggerEndpoint("/openapi/v1.json", "API Объявлений Locus v1 (Русская версия)");
    options.RoutePrefix = "swagger";
    options.DocumentTitle = "Listings API — Документация и Тестирование";
    options.InjectJavascript("/swagger-ru.js");
});

// Регистрация всех эндпоинтов
app.MapAuthEndpoints();
app.MapListingEndpoints();
app.MapDistrictEndpoints();
app.MapAdminEndpoints();
app.MapControllers();

app.Run();

// Экспорт partial class Program для интеграционных тестов WebApplicationFactory (Урок 9)
public partial class Program { }
