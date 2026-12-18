using FridaySystem.Models;
using Microsoft.EntityFrameworkCore;

namespace FridaySystem.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Customer> Customers { get; set; }
    public DbSet<CustomerPhone> CustomerPhones { get; set; }
    public DbSet<Employee> Employees { get; set; }
    public DbSet<EmployeePhone> EmployeePhones { get; set; }
    public DbSet<Category> Categories { get; set; }
    public DbSet<Flavor> Flavors { get; set; }
    public DbSet<Product> Products { get; set; }
    public DbSet<ProductFlavor> ProductFlavors { get; set; }
    public DbSet<ProductImage> ProductImages { get; set; }
    public DbSet<ProductVariant> ProductVariants { get; set; }
    public DbSet<Delivery> Deliveries { get; set; }
    public DbSet<Order> Orders { get; set; }
    public DbSet<OrderItem> OrderItems { get; set; }
    public DbSet<Payment> Payments { get; set; }

    protected override void OnModelCreating(ModelBuilder b)
    {
        // Safe default: you can't delete a record that other records point to.
        foreach (var fk in b.Model.GetEntityTypes().SelectMany(e => e.GetForeignKeys()))
            fk.DeleteBehavior = DeleteBehavior.Restrict;

        // Product M:M Flavor (join table with composite key)
        b.Entity<ProductFlavor>().HasKey(x => new { x.ProductId, x.FlavorId });
        b.Entity<ProductFlavor>().HasOne(x => x.Product).WithMany(p => p.ProductFlavors)
            .HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Cascade);
        b.Entity<ProductFlavor>().HasOne(x => x.Flavor).WithMany(f => f.ProductFlavors)
            .HasForeignKey(x => x.FlavorId).OnDelete(DeleteBehavior.Cascade);

        // Child rows that only make sense with their parent: delete together.
        b.Entity<CustomerPhone>().HasOne(x => x.Customer).WithMany(c => c.Phones)
            .HasForeignKey(x => x.CustomerId).OnDelete(DeleteBehavior.Cascade);
        b.Entity<EmployeePhone>().HasOne(x => x.Employee).WithMany(e => e.Phones)
            .HasForeignKey(x => x.EmployeeId).OnDelete(DeleteBehavior.Cascade);
        b.Entity<ProductImage>().HasOne(x => x.Product).WithMany(p => p.Images)
            .HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Cascade);
        b.Entity<OrderItem>().HasOne(x => x.Order).WithMany(o => o.Items)
            .HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Cascade);
        b.Entity<Payment>().HasOne(x => x.Order).WithMany(o => o.Payments)
            .HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Cascade);

        b.Entity<Employee>().Property(x => x.Salary).HasPrecision(18, 2);
        b.Entity<ProductVariant>().Property(x => x.Price).HasPrecision(18, 2);
        b.Entity<Order>().Property(x => x.TotalAmount).HasPrecision(18, 2);
        b.Entity<OrderItem>().Property(x => x.UnitPrice).HasPrecision(18, 2);
        b.Entity<Payment>().Property(x => x.Amount).HasPrecision(18, 2);
    }
}
