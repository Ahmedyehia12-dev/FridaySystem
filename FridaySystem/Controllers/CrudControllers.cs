using FridaySystem.Data;
using FridaySystem.Models;
using Microsoft.EntityFrameworkCore;

namespace FridaySystem.Controllers;

// Each controller below gets: GET /api/x, GET /api/x/{id}, POST, PUT /{id}, DELETE /{id}

public class CustomersController : CrudController<Customer>
{
    public CustomersController(AppDbContext db) : base(db) { }
}

public class CustomerPhonesController : CrudController<CustomerPhone>
{
    public CustomerPhonesController(AppDbContext db) : base(db) { }
}

public class EmployeesController : CrudController<Employee>
{
    public EmployeesController(AppDbContext db) : base(db) { }
}

public class EmployeePhonesController : CrudController<EmployeePhone>
{
    public EmployeePhonesController(AppDbContext db) : base(db) { }
}

public class CategoriesController : CrudController<Category>
{
    public CategoriesController(AppDbContext db) : base(db) { }
}

public class FlavorsController : CrudController<Flavor>
{
    public FlavorsController(AppDbContext db) : base(db) { }
}

public class ProductImagesController : CrudController<ProductImage>
{
    public ProductImagesController(AppDbContext db) : base(db) { }
}

public class ProductVariantsController : CrudController<ProductVariant>
{
    public ProductVariantsController(AppDbContext db) : base(db) { }
}

public class DeliveriesController : CrudController<Delivery>
{
    public DeliveriesController(AppDbContext db) : base(db) { }
}

public class OrdersController : CrudController<Order>
{
    public OrdersController(AppDbContext db) : base(db) { }
}

public class PaymentsController : CrudController<Payment>
{
    public PaymentsController(AppDbContext db) : base(db) { }
}

/// <summary>
/// Order items: if no UnitPrice is sent, it is taken from the variant,
/// and the order's TotalAmount is recalculated after every change.
/// </summary>
public class OrderItemsController : CrudController<OrderItem>
{
    public OrderItemsController(AppDbContext db) : base(db) { }

    protected override async Task BeforeSave(OrderItem item)
    {
        if (item.UnitPrice <= 0)
        {
            var variant = await Db.ProductVariants.AsNoTracking()
                .FirstOrDefaultAsync(v => v.Id == item.ProductVariantId);
            if (variant != null) item.UnitPrice = variant.Price;
        }
    }

    protected override Task AfterSave(OrderItem item) => RecalculateTotal(item.OrderId);
    protected override Task AfterDelete(OrderItem item) => RecalculateTotal(item.OrderId);

    private async Task RecalculateTotal(int orderId)
    {
        var order = await Db.Orders.FindAsync(orderId);
        if (order == null) return;

        order.TotalAmount = await Db.OrderItems
            .Where(i => i.OrderId == orderId)
            .SumAsync(i => (decimal?)(i.Quantity * i.UnitPrice)) ?? 0m;
        await Db.SaveChangesAsync();
    }
}
