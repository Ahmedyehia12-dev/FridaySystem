using FridaySystem.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FridaySystem.Controllers;

/// <summary>
/// Generic CRUD for any entity that has an int "Id".
/// Override the hooks in a derived controller to add business rules.
/// </summary>
[ApiController]
[Route("api/[controller]")]
public abstract class CrudController<T> : ControllerBase where T : class
{
    protected readonly AppDbContext Db;
    protected CrudController(AppDbContext db) => Db = db;

    protected virtual Task BeforeSave(T entity) => Task.CompletedTask;
    protected virtual Task AfterSave(T entity) => Task.CompletedTask;
    protected virtual Task AfterDelete(T entity) => Task.CompletedTask;

    [HttpGet]
    public virtual async Task<ActionResult<IEnumerable<T>>> GetAll()
        => Ok(await Db.Set<T>().AsNoTracking().ToListAsync());

    [HttpGet("{id:int}")]
    public virtual async Task<ActionResult<T>> Get(int id)
    {
        var entity = await Db.Set<T>().FindAsync(id);
        return entity is null ? NotFound() : Ok(entity);
    }

    [HttpPost]
    public virtual async Task<ActionResult<T>> Create(T entity)
    {
        await BeforeSave(entity);
        Db.Set<T>().Add(entity);
        try { await Db.SaveChangesAsync(); }
        catch (DbUpdateException) { return BadRequest(new { message = "Could not save. Check that the linked records exist." }); }
        await AfterSave(entity);
        return Ok(entity);
    }

    [HttpPut("{id:int}")]
    public virtual async Task<IActionResult> Update(int id, T entity)
    {
        var existing = await Db.Set<T>().FindAsync(id);
        if (existing is null) return NotFound();

        Db.Entry(entity).Property("Id").CurrentValue = id;
        await BeforeSave(entity);
        Db.Entry(existing).CurrentValues.SetValues(entity);
        try { await Db.SaveChangesAsync(); }
        catch (DbUpdateException) { return BadRequest(new { message = "Could not save. Check that the linked records exist." }); }
        await AfterSave(existing);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public virtual async Task<IActionResult> Delete(int id)
    {
        var entity = await Db.Set<T>().FindAsync(id);
        if (entity is null) return NotFound();

        Db.Set<T>().Remove(entity);
        try { await Db.SaveChangesAsync(); }
        catch (DbUpdateException)
        {
            return Conflict(new { message = "Can't delete this record because other records depend on it." });
        }
        await AfterDelete(entity);
        return NoContent();
    }
}
