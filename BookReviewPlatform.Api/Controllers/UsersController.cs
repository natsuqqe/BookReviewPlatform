using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using BookReviewPlatform.Api.Data;
using BookReviewPlatform.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BookReviewPlatform.Api.Controllers;

public class CreateUserRequest
{
    [Required, MinLength(3), MaxLength(100)]
    public string Username { get; set; } = "";

    [Required, EmailAddress, MaxLength(200)]
    public string Email { get; set; } = "";

    [Required, MinLength(8)]
    public string Password { get; set; } = "";
}

public class UpdateUserRequest
{
    [Required, MinLength(3), MaxLength(100)]
    public string Username { get; set; } = "";

    [Required, EmailAddress, MaxLength(200)]
    public string Email { get; set; } = "";
}

[ApiController]
[Authorize]
[Route("api/users")]
public class UsersController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IPasswordHasher<User> _hasher;

    public UsersController(
        AppDbContext db,
        IPasswordHasher<User> hasher)
    {
        _db = db;
        _hasher = hasher;
    }

    private int CurrentUserId =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // GET /api/users
    [HttpGet]
    [Authorize(Roles = "Administrator")]
    public async Task<IActionResult> GetAll(
        int page = 1, int pageSize = 10)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var total = await _db.Users.CountAsync();

        var users = await _db.Users
            .AsNoTracking()
            .OrderBy(u => u.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(u => new
            {
                u.Id,
                u.Username,
                u.Email,
                u.Role
            })
            .ToListAsync();

        return Ok(new { total, page, pageSize, users });
    }

    // GET /api/users/me
    [HttpGet("me")]
    public async Task<IActionResult> GetMe()
    {
        return await GetById(CurrentUserId);
    }

    // GET /api/users/1
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        if (id != CurrentUserId &&
            !User.IsInRole("Administrator"))
            return Forbid();

        var user = await _db.Users
            .AsNoTracking()
            .Where(u => u.Id == id)
            .Select(u => new
            {
                u.Id,
                u.Username,
                u.Email,
                u.Role
            })
            .FirstOrDefaultAsync();

        return user == null ? NotFound() : Ok(user);
    }

    // POST /api/users
    [HttpPost]
    [Authorize(Roles = "Administrator")]
    public async Task<IActionResult> Create(CreateUserRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();

        if (await _db.Users.AnyAsync(u => u.Email == email))
            return Conflict(new { message = "Email already exists" });

        var user = new User
        {
            Username = request.Username.Trim(),
            Email = email,
            Role = "Member"
        };

        user.PasswordHash = _hasher.HashPassword(
            user, request.Password);

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        return CreatedAtAction(
            nameof(GetById),
            new { id = user.Id },
            new { user.Id, user.Username, user.Email, user.Role });
    }

    // PUT /api/users/1
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id, UpdateUserRequest request)
    {
        if (id != CurrentUserId &&
            !User.IsInRole("Administrator"))
            return Forbid();

        var user = await _db.Users.FindAsync(id);
        if (user == null) return NotFound();

        var email = request.Email.Trim().ToLowerInvariant();

        if (await _db.Users.AnyAsync(u =>
            u.Email == email && u.Id != id))
            return Conflict(new { message = "Email already exists" });

        user.Username = request.Username.Trim();
        user.Email = email;

        await _db.SaveChangesAsync();
        return NoContent();
    }

    // DELETE /api/users/1
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Administrator")]
    public async Task<IActionResult> Delete(int id)
    {
        var user = await _db.Users.FindAsync(id);
        if (user == null) return NotFound();

        _db.Users.Remove(user);
        await _db.SaveChangesAsync();

        return NoContent();
    }
}
