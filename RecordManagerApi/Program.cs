var builder = WebApplication.CreateBuilder(args);

builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase;
});

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        var allowed = builder.Configuration["CORS_ORIGINS"] ?? "http://localhost:5173";
        policy.WithOrigins(allowed.Split(';', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

var app = builder.Build();

app.UseCors();

// Serve frontend static files when present (e.g. after copying client/dist to wwwroot for single-server deploy)
app.UseDefaultFiles();
app.UseStaticFiles();

// In-memory record store (initial data)
var initialRecords = new List<Record>
{
    new Record(1, "Alpha Project", "Project", Status.InProgress, "Main product initiative for Q1."),
    new Record(2, "Beta Customer", "Customer", Status.InProgress, "Enterprise customer since 2023."),
    new Record(3, "Gamma Task", "Task", Status.Done, "Migration to new API completed."),
    new Record(4, "Delta Employee", "Employee", Status.Pending, "Back from leave next week."),
    new Record(5, "Epsilon Project", "Project", Status.Pending, "Waiting for budget approval."),
    new Record(6, "Zeta Customer", "Customer", Status.Archive, "Churned in 2024."),
};

var records = new List<Record>(initialRecords);

// GET all records
app.MapGet("/api/records", () => Results.Ok(records));

// GET record by id
app.MapGet("/api/records/{id}", (int id) =>
{
    var record = records.FirstOrDefault(r => r.Id == id);
    return record is null ? Results.NotFound() : Results.Ok(record);
});

// PUT update record (partial: only sent fields are updated)
app.MapPut("/api/records/{id}", (int id, RecordUpdate? input) =>
{
    var index = records.FindIndex(r => r.Id == id);
    if (index < 0) return Results.NotFound();

    var existing = records[index];
    var merged = Merge(existing, input);

    var validationError = ValidateRecord(merged);
    if (validationError is not null)
        return Results.BadRequest(new { error = validationError });

    records[index] = merged;
    return Results.Ok(records[index]);
});

static Record Merge(Record existing, RecordUpdate? input)
{
    if (input is null)
        return existing;
    return new Record(
        existing.Id,
        input.Name ?? existing.Name,
        input.Category ?? existing.Category,
        input.Status ?? existing.Status,
        input.Description ?? existing.Description
    );
}

static string? ValidateRecord(Record r)
{
    if (string.IsNullOrWhiteSpace(r.Name)) return "Name is required.";
    if (string.IsNullOrWhiteSpace(r.Category)) return "Category is required.";
    if (string.IsNullOrWhiteSpace(r.Status)) return "Status is required.";
    if (string.IsNullOrWhiteSpace(r.Description)) return "Description is required.";
    if (!Status.All.Contains(r.Status)) return $"Status must be one of: {string.Join(", ", Status.All)}.";
    return null;
}

app.MapFallbackToFile("index.html");

app.Run();

public partial class Program { }

/// <summary>Predefined status values for records. Values match frontend dropdown options.</summary>
public static class Status
{
    public const string Pending = "pending";
    public const string InProgress = "in progress";
    public const string ReadyToTest = "ready to test";
    public const string Done = "done";
    public const string Archive = "archive";

    public static readonly string[] All = [Pending, InProgress, ReadyToTest, Done, Archive];
}

/// <summary>Partial update: only properties present in the JSON body are applied; omitted properties keep existing values.</summary>
public record RecordUpdate(string? Name, string? Category, string? Status, string? Description);

public record Record(int Id, string Name, string Category, string Status, string Description);
