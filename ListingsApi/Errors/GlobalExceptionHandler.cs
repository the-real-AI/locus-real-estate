using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace ListingsApi.Errors;

public class GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger, IHostEnvironment env)
    : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext http, Exception ex, CancellationToken ct)
    {
        logger.LogError(ex, "Необработанная ошибка {Method} {Path}", http.Request.Method, http.Request.Path);

        var problem = new ProblemDetails
        {
            Status = StatusCodes.Status500InternalServerError,
            Title = "Внутренняя ошибка сервера",
            Detail = env.IsDevelopment() ? ex.Message : null,
            Instance = http.Request.Path,
        };
        problem.Extensions["traceId"] = http.TraceIdentifier;

        http.Response.StatusCode = problem.Status.Value;
        await http.Response.WriteAsJsonAsync(problem, ct);
        return true;
    }
}
