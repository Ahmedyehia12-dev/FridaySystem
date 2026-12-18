using System.Text.Json.Serialization;

namespace FridaySystem.Models;

public class Customer
{
    public int Id { get; set; }
    public string FullName { get; set; }
    public string Email { get; set; }
    public string Address { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.Now;

    [JsonIgnore] public List<CustomerPhone> Phones { get; set; } = new();
    [JsonIgnore] public List<Order> Orders { get; set; } = new();
}

public class CustomerPhone
{
    public int Id { get; set; }
    public int CustomerId { get; set; }
    public string PhoneNumber { get; set; }

    [JsonIgnore] public Customer Customer { get; set; }
}

public class Employee
{
    public int Id { get; set; }
    public string FullName { get; set; }
    public string Position { get; set; }
    public string Email { get; set; }
    public DateTime HireDate { get; set; } = DateTime.Today;
    public decimal Salary { get; set; }

    [JsonIgnore] public List<EmployeePhone> Phones { get; set; } = new();
    [JsonIgnore] public List<Order> Orders { get; set; } = new();
}

public class EmployeePhone
{
    public int Id { get; set; }
    public int EmployeeId { get; set; }
    public string PhoneNumber { get; set; }

    [JsonIgnore] public Employee Employee { get; set; }
}

public class Category
{
    public int Id { get; set; }
    public string Name { get; set; }
    public string Description { get; set; }

    [JsonIgnore] public List<Product> Products { get; set; } = new();
}

public class Flavor
{
    public int Id { get; set; }
    public string Name { get; set; }

    [JsonIgnore] public List<ProductFlavor> ProductFlavors { get; set; } = new();
}

public class Product
{
    public int Id { get; set; }
    public string Name { get; set; }
    public string Description { get; set; }
    public bool IsActive { get; set; } = true;
    public int CategoryId { get; set; }

    [JsonIgnore] public Category Category { get; set; }
    [JsonIgnore] public List<ProductFlavor> ProductFlavors { get; set; } = new();   // Product M:M Flavor
    [JsonIgnore] public List<ProductVariant> Variants { get; set; } = new();        // Product 1:M ProductVariant
    [JsonIgnore] public List<ProductImage> Images { get; set; } = new();
}

// Join table for Product M:M Flavor
public class ProductFlavor
{
    public int ProductId { get; set; }
    public int FlavorId { get; set; }

    [JsonIgnore] public Product Product { get; set; }
    [JsonIgnore] public Flavor Flavor { get; set; }
}

public class ProductImage
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public string ImageUrl { get; set; }

    [JsonIgnore] public Product Product { get; set; }
}

public class ProductVariant
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public string Size { get; set; }
    public decimal Price { get; set; }
    public int Stock { get; set; }

    [JsonIgnore] public Product Product { get; set; }
    [JsonIgnore] public List<OrderItem> OrderItems { get; set; } = new();
}

public class Delivery
{
    public int Id { get; set; }
    public string CourierName { get; set; }
    public string CourierPhone { get; set; }
    public string Status { get; set; } = "Scheduled";
    public DateTime DeliveryDate { get; set; } = DateTime.Now;

    [JsonIgnore] public List<Order> Orders { get; set; } = new();
}

public class Order
{
    public int Id { get; set; }
    public DateTime OrderDate { get; set; } = DateTime.Now;
    public string Status { get; set; } = "Pending";
    public decimal TotalAmount { get; set; }

    public int CustomerId { get; set; }
    public int EmployeeId { get; set; }
    public int? DeliveryId { get; set; }

    [JsonIgnore] public Customer Customer { get; set; }
    [JsonIgnore] public Employee Employee { get; set; }
    [JsonIgnore] public Delivery Delivery { get; set; }
    [JsonIgnore] public List<OrderItem> Items { get; set; } = new();
    [JsonIgnore] public List<Payment> Payments { get; set; } = new();
}

public class OrderItem
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public int ProductVariantId { get; set; }
    public int Quantity { get; set; } = 1;
    public decimal UnitPrice { get; set; }

    [JsonIgnore] public Order Order { get; set; }
    [JsonIgnore] public ProductVariant ProductVariant { get; set; }
}

public class Payment
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public decimal Amount { get; set; }
    public string Method { get; set; } = "Cash";
    public DateTime PaidAt { get; set; } = DateTime.Now;

    [JsonIgnore] public Order Order { get; set; }
}
