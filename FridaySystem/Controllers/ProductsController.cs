using FridaySystem.Data;
using FridaySystem.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FridaySystem.Controllers;

public class ProductDto
{
    public int Id { get; set; }
    public string Name { get; set; }
    public string Description { get; set; }
    public bool IsActive { get; set; } = true;
    public int CategoryId { get; set; }
    public List<int> FlavorIds { get; set; } = new();   // Product M:M Flavor
}

[ApiController]
[Route("api/products")]
public class ProductsController : ControllerBase
{
    private readonly AppDbContext _db;
    public ProductsController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<ProductDto>>> GetAll()
        => Ok(await _db.Products.AsNoTracking().Select(p => new ProductDto
        {
            Id = p.Id,
            Name = p.Name,
            Description = p.Description,
            IsActive = p.IsActive,
            CategoryId = p.CategoryId,
            FlavorIds = p.ProductFlavors.Select(f => f.FlavorId).ToList()
        }).ToListAsync());

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProductDto>> Get(int id)
    {
        var dto = await _db.Products.AsNoTracking().Where(p => p.Id == id).Select(p => new ProductDto
        {
            Id = p.Id,
            Name = p.Name,
            Description = p.Description,
            IsActive = p.IsActive,
            CategoryId = p.CategoryId,
            FlavorIds = p.ProductFlavors.Select(f => f.FlavorId).ToList()
        }).FirstOrDefaultAsync();
        return dto is null ? NotFound() : Ok(dto);
    }

    [HttpPost]
    public async Task<ActionResult<ProductDto>> Create(ProductDto dto)
    {
        var product = new Product
        {
            Name = dto.Name,
            Description = dto.Description,
            IsActive = dto.IsActive,
            CategoryId = dto.CategoryId
        };
        foreach (var flavorId in dto.FlavorIds.Distinct())
            product.ProductFlavors.Add(new ProductFlavor { FlavorId = flavorId });

        _db.Products.Add(product);
        try { await _db.SaveChangesAsync(); }
        catch (DbUpdateException) { return BadRequest(new { message = "Could not save. Check the category and flavors exist." }); }

        dto.Id = product.Id;
        return Ok(dto);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, ProductDto dto)
    {
        var product = await _db.Products.Include(p => p.ProductFlavors).FirstOrDefaultAsync(p => p.Id == id);
        if (product is null) return NotFound();

        product.Name = dto.Name;
        product.Description = dto.Description;
        product.IsActive = dto.IsActive;
        product.CategoryId = dto.CategoryId;

        var wanted = dto.FlavorIds.Distinct().ToList();
        foreach (var link in product.ProductFlavors.Where(l => !wanted.Contains(l.FlavorId)).ToList())
            product.ProductFlavors.Remove(link);
        foreach (var flavorId in wanted.Where(f => product.ProductFlavors.All(l => l.FlavorId != f)))
            product.ProductFlavors.Add(new ProductFlavor { ProductId = id, FlavorId = flavorId });

        try { await _db.SaveChangesAsync(); }
        catch (DbUpdateException) { return BadRequest(new { message = "Could not save. Check the category and flavors exist." }); }
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var product = await _db.Products.FindAsync(id);
        if (product is null) return NotFound();

        _db.Products.Remove(product);
        try { await _db.SaveChangesAsync(); }
        catch (DbUpdateException)
        {
            return Conflict(new { message = "Can't delete this product because it has variants that are used elsewhere." });
        }
        return NoContent();
    }
}
