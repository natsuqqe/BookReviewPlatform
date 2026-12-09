using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using BookReviewPlatform.Api.Data;
using BookReviewPlatform.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BookReviewPlatform.Api.Controllers;

public class ReviewRequest
{
    [Range(1, 5)]
    public int Rating { get; set; }

    [Required, MaxLength(2000)]
    public string Content { get; set; } = "";
}

public class CreateReviewRequest : ReviewRequest
{
    [Range(1, int.MaxValue)]
    public int BookId { get; set; }
}

[ApiController]
[Route("api/reviews")]
public class ReviewsController : ControllerBase
{
    private readonly AppDbContext _db;

    public ReviewsController(AppDbContext db)
    {
        _db = db;
    }

    // GET /api/reviews
    [HttpGet]
    public async Task<IActionResult> GetAll(
        int? bookId, int? userId,
        int page = 1, int pageSize = 10)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = _db.Reviews.AsNoTracking().AsQueryable();

        if (bookId.HasValue)
            query = query.Where(r => r.BookId == bookId.Value);

        if (userId.HasValue)
            query = query.Where(r => r.UserId == userId.Value);

        var total = await query.CountAsync();

        var reviews = await query
            .OrderByDescending(r => r.CreatedAt)
            .ThenByDescending(r => r.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(r => new
            {
                r.Id,
                r.BookId,
                BookTitle = r.Book.Title,
                r.UserId,
                Username = r.User.Username,
                r.Rating,
                r.Content,
                r.CreatedAt
            })
            .ToListAsync();

        return Ok(new { total, page, pageSize, reviews });
    }

    // GET /api/reviews/mine
    [Authorize]
    [HttpGet("mine")]
    public async Task<IActionResult> GetMine()
    {
        var userId = CurrentUserId();

        var reviews = await _db.Reviews
            .AsNoTracking()
            .Where(r => r.UserId == userId)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new
            {
                r.Id,
                r.BookId,
                BookTitle = r.Book.Title,
                r.Rating,
                r.Content,
                r.CreatedAt
            })
            .ToListAsync();

        return Ok(reviews);
    }

    // GET /api/reviews/1
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var review = await _db.Reviews
            .AsNoTracking()
            .Where(r => r.Id == id)
            .Select(r => new
            {
                r.Id,
                r.BookId,
                BookTitle = r.Book.Title,
                r.UserId,
                Username = r.User.Username,
                r.Rating,
                r.Content,
                r.CreatedAt
            })
            .FirstOrDefaultAsync();

        return review == null ? NotFound() : Ok(review);
    }

    // POST /api/reviews
    [Authorize]
    [HttpPost]
    public async Task<IActionResult> Create(
        CreateReviewRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Content))
            return BadRequest("Review content is required.");

        var userId = CurrentUserId();

        if (!await _db.Books.AnyAsync(b => b.Id == request.BookId))
            return NotFound(new { message = "Book not found" });

        if (await _db.Reviews.AnyAsync(r =>
            r.UserId == userId && r.BookId == request.BookId))
            return Conflict(new
            {
                message = "You already reviewed this book"
            });

        var review = new Review
        {
            UserId = userId,
            BookId = request.BookId,
            Rating = request.Rating,
            Content = request.Content.Trim(),
            CreatedAt = DateTime.UtcNow
        };

        _db.Reviews.Add(review);

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict(new
            {
                message = "Review could not be created; check for duplicates"
            });
        }

        return CreatedAtAction(
            nameof(GetById),
            new { id = review.Id },
            new { review.Id, review.BookId, review.Rating });
    }

    // PUT /api/reviews/1
    [Authorize]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id, ReviewRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Content))
            return BadRequest("Review content is required.");

        var review = await _db.Reviews.FindAsync(id);

        if (review == null) return NotFound();

        if (review.UserId != CurrentUserId())
            return Forbid();

        review.Rating = request.Rating;
        review.Content = request.Content.Trim();

        await _db.SaveChangesAsync();
        return NoContent();
    }

    // DELETE /api/reviews/1
    [Authorize]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var review = await _db.Reviews.FindAsync(id);

        if (review == null) return NotFound();

        if (review.UserId != CurrentUserId() &&
            !User.IsInRole("Administrator"))
            return Forbid();

        _db.Reviews.Remove(review);
        await _db.SaveChangesAsync();

        return NoContent();
    }

    private int CurrentUserId()
    {
        return int.Parse(
            User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    }
}
