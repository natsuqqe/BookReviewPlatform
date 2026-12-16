using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using BookReviewPlatform.Api.Data;
using BookReviewPlatform.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BookReviewPlatform.Api.Controllers;

public class CreateCommentRequest
{
    [Range(1, int.MaxValue)]
    public int ReviewId { get; set; }

    [Required, MaxLength(2000)]
    public string Content { get; set; } = "";
}

public class UpdateCommentRequest
{
    [Required, MaxLength(2000)]
    public string Content { get; set; } = "";
}

[ApiController]
[Route("api/comments")]
public class CommentsController : ControllerBase
{
    private readonly AppDbContext _db;

    public CommentsController(AppDbContext db)
    {
        _db = db;
    }

    private int CurrentUserId =>
        int.Parse(User.FindFirstValue(
            ClaimTypes.NameIdentifier)!);

    // GET /api/comments
    [HttpGet]
    public async Task<IActionResult> GetAll(
        int? reviewId,
        int page = 1,
        int pageSize = 10)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = _db.Comments.AsNoTracking().AsQueryable();

        if (reviewId.HasValue)
            query = query.Where(c => c.ReviewId == reviewId.Value);

        var total = await query.CountAsync();

        var comments = await query
            .OrderByDescending(c => c.CreatedAt)
            .ThenByDescending(c => c.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(c => new
            {
                c.Id,
                c.ReviewId,
                c.UserId,
                Username = c.User.Username,
                c.Content,
                c.CreatedAt
            })
            .ToListAsync();

        return Ok(new { total, page, pageSize, comments });
    }


    // GET /api/books/13/reviews/16/comments
    [HttpGet("/api/books/{bookId:int}/reviews/{reviewId:int}/comments")]
    public async Task<IActionResult> GetCommentsForBookReview(
        int bookId,
        int reviewId,
        int page = 1,
        int pageSize = 10)
    {
        var reviewExists = await _db.Reviews.AnyAsync(r =>
            r.Id == reviewId && r.BookId == bookId);

        if (!reviewExists)
            return NotFound(new
            {
                message = "Review not found for this book"
            });

        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = _db.Comments
            .AsNoTracking()
            .Where(c => c.ReviewId == reviewId);

        var total = await query.CountAsync();

        var comments = await query
            .OrderByDescending(c => c.CreatedAt)
            .ThenByDescending(c => c.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(c => new
            {
                c.Id,
                c.ReviewId,
                c.UserId,
                Username = c.User.Username,
                c.Content,
                c.CreatedAt
            })
            .ToListAsync();

        return Ok(new
        {
            bookId,
            reviewId,
            total,
            page,
            pageSize,
            comments
        });
    }


    // GET /api/comments/1
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var comment = await _db.Comments
            .AsNoTracking()
            .Where(c => c.Id == id)
            .Select(c => new
            {
                c.Id,
                c.ReviewId,
                c.UserId,
                Username = c.User.Username,
                c.Content,
                c.CreatedAt
            })
            .FirstOrDefaultAsync();

        return comment == null ? NotFound() : Ok(comment);
    }

    // POST /api/comments
    [Authorize]
    [HttpPost]
    public async Task<IActionResult> Create(
        CreateCommentRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Content))
            return BadRequest("Content cannot be empty.");

        if (!await _db.Reviews.AnyAsync(
            r => r.Id == request.ReviewId))
            return NotFound(new { message = "Review not found" });

        var comment = new Comment
        {
            ReviewId = request.ReviewId,
            UserId = CurrentUserId,
            Content = request.Content.Trim(),
            CreatedAt = DateTime.UtcNow
        };

        _db.Comments.Add(comment);
        await _db.SaveChangesAsync();

        return CreatedAtAction(
            nameof(GetById),
            new { id = comment.Id },
            new
            {
                comment.Id,
                comment.ReviewId,
                comment.UserId,
                comment.Content
            });
    }

    // PUT /api/comments/1
    [Authorize]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id, UpdateCommentRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Content))
            return BadRequest("Content cannot be empty.");

        var comment = await _db.Comments.FindAsync(id);

        if (comment == null) return NotFound();

        if (comment.UserId != CurrentUserId)
            return Forbid();

        comment.Content = request.Content.Trim();

        await _db.SaveChangesAsync();
        return NoContent();
    }

    // DELETE /api/comments/1
    [Authorize]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var comment = await _db.Comments.FindAsync(id);

        if (comment == null) return NotFound();

        if (comment.UserId != CurrentUserId &&
            !User.IsInRole("Administrator"))
            return Forbid();

        _db.Comments.Remove(comment);
        await _db.SaveChangesAsync();

        return NoContent();
    }
}
