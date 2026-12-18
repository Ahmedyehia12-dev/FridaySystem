using FridaySystem.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FridaySystem.Controllers;

[ApiController]
[Route("api/dashboard")]
public class DashboardController : ControllerBase
{
    private readonly AppDbContext _db;
    public DashboardController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var counts = new
        {
            customers = await _db.Customers.CountAsync(),
            employees = await _db.Employees.CountAsync(),
            products = await _db.Products.CountAsync(),
            variants = await _db.ProductVariants.CountAsync(),
            orders = await _db.Orders.CountAsync(),
            deliveries = await _db.Deliveries.CountAsync()
        };

        var revenue = await _db.Payments.SumAsync(p => (decimal?)p.Amount) ?? 0m;

        var ordersByStatus = await _db.Orders
            .GroupBy(o => o.Status)
            .Select(g => new { status = g.Key, count = g.Count() })
            .ToListAsync();

        var recentOrders = await _db.Orders
            .OrderByDescending(o => o.OrderDate)
            .Take(6)
            .Select(o => new
            {
                id = o.Id,
                customer = o.Customer.FullName,
                status = o.Status,
                totalAmount = o.TotalAmount,
                orderDate = o.OrderDate
            })
            .ToListAsync();

        return Ok(new { counts, revenue, ordersByStatus, recentOrders });
    }
}
