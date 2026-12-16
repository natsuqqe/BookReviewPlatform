using System.ComponentModel.DataAnnotations;
using BookReviewPlatform.Api.Data;
using BookReviewPlatform.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BookReviewPlatform.Api.Controllers;

public class BookRequest
{
    [Required, MaxLength(200)]
    public string Title { get; set; } = "";

    [Required, MaxLength(150)]
    public string Author { get; set; } = "";

    [MaxLength(100)]
    public string Genre { get; set; } = "";

    [Range(1, 2100)]
    public int PublicationYear { get; set; }

    public string Description { get; set; } = "";
}

[ApiController]
[Route("api/books")]
public class BooksController : ControllerBase
{
    private readonly AppDbContext _db;

    public BooksController(AppDbContext db)
    {
        _db = db;
    }

    // GET /api/books
    [HttpGet]
    public async Task<IActionResult> GetAll(
        string? search,
        string? genre,
        string? author,
        int? year,
        double? minRating,
        int page = 1,
        int pageSize = 10)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = _db.Books.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(b =>
                b.Title.Contains(search) ||
                b.Author.Contains(search));

        if (!string.IsNullOrWhiteSpace(genre))
            query = query.Where(b => b.Genre == genre);

        if (!string.IsNullOrWhiteSpace(author))
            query = query.Where(b => b.Author.Contains(author));

        if (year.HasValue)
            query = query.Where(b =>
                b.PublicationYear == year.Value);

        if (minRating.HasValue)
            query = query.Where(b =>
                b.Reviews.Any() &&
                b.Reviews.Average(r => r.Rating) >= minRating.Value);

        var total = await query.CountAsync();

        var books = await query
            .OrderBy(b => b.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(b => new
            {
                b.Id,
                b.Title,
                b.Author,
                b.Genre,
                b.PublicationYear,
                b.Description,
                ReviewCount = b.Reviews.Count,
                AverageRating =
                    b.Reviews.Average(r => (double?)r.Rating) ?? 0
            })
            .ToListAsync();

        return Ok(new { total, page, pageSize, books });
    }

    // GET /api/books/1
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var book = await _db.Books
            .AsNoTracking()
            .Where(b => b.Id == id)
            .Select(b => new
            {
                b.Id,
                b.Title,
                b.Author,
                b.Genre,
                b.PublicationYear,
                b.Description,
                AverageRating =
                    b.Reviews.Average(r => (double?)r.Rating) ?? 0,
                Reviews = b.Reviews.Select(r => new
                {
                    r.Id,
                    r.Rating,
                    r.Content,
                    r.CreatedAt,
                    r.UserId,
                    Username = r.User.Username
                }).ToList()
            })
            .FirstOrDefaultAsync();

        return book == null ? NotFound() : Ok(book);
    }

    // POST /api/books
    [Authorize(Roles = "Administrator")]
    [HttpPost]
    public async Task<IActionResult> Create(BookRequest request)
    {
        var book = new Book
        {
            Title = request.Title,
            Author = request.Author,
            Genre = request.Genre,
            PublicationYear = request.PublicationYear,
            Description = request.Description
        };

        _db.Books.Add(book);
        await _db.SaveChangesAsync();

        return CreatedAtAction(
    nameof(GetById),
    new { id = book.Id },
    new
    {
        book.Id,
        book.Title,
        book.Author,
        book.Genre,
        book.PublicationYear,
        book.Description
    });
    }

    // PUT /api/books/1
    [Authorize(Roles = "Administrator")]
    [HttpPut("{id:int}")]
public async Task<IActionResult> Update(
    int id, BookRequest request)
{
    var book = await _db.Books.FindAsync(id);
    if (book == null) return NotFound();

    book.Title = request.Title;
    book.Author = request.Author;
    book.Genre = request.Genre;
    book.PublicationYear = request.PublicationYear;
    book.Description = request.Description;

    await _db.SaveChangesAsync();

    return Ok(new
    {
        book.Id,
        book.Title,
        book.Author,
        book.Genre,
        book.PublicationYear,
        book.Description
    });
}

    // DELETE /api/books/1
    [Authorize(Roles = "Administrator")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var book = await _db.Books.FindAsync(id);
        if (book == null) return NotFound();

        _db.Books.Remove(book);
        await _db.SaveChangesAsync();

        return NoContent();
    }
}
