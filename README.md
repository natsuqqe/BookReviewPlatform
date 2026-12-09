# Book Review Platform

REST API developed for Web Application Design Labs 1 and 2.

## Technologies
- ASP.NET Core Web API (.NET 8)
- C#
- MySQL 8.4
- Entity Framework Core
- JWT Authentication
- Swagger / OpenAPI
- Postman

## Main Entities
- Books — book information and management.
- Reviews — book ratings and reviews.
- Comments — comments on reviews.

Users are used for registration, authentication and role-based authorization.

## API Features
- REST endpoints with JSON responses
- CRUD operations
- Filtering and pagination
- JWT authentication
- Member and Administrator roles
- MySQL relational database

## Running Locally
1. Install .NET 8 SDK and MySQL 8.4.
2. Start the MySQL server.
3. Create the BookReviewDB database and a database user.
4. Configure ConnectionStrings:DefaultConnection and Jwt:Key using .NET User Secrets.
5. Apply Entity Framework Core migrations.
6. Run the ASP.NET Core API.

Open Swagger:
http://localhost:5074/swagger/index.html

## Postman
Import BookReviewPlatform.postman_collection.json.

The collection contains 24 requests covering authentication, books, reviews, users and comments.

Run POST Login first to obtain a JWT token.

## GitHub
https://github.com/natsuqqe/BookReviewPlatform
