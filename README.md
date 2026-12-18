# Friday System – .NET backend + frontend

ASP.NET Core 8 Web API (EF Core / SQL Server) with a ready frontend served from `wwwroot`.
No SQL is included: write your own queries in SQL Server Management Studio.

## Run
1. Open `FridaySystem.sln` in Visual Studio 2022 (needs the .NET 8 SDK).
2. Check the connection string in `FridaySystem/appsettings.json`
   (default: LocalDB, database `FridayDb`; in SSMS connect to `(localdb)\MSSQLLocalDB`).
3. Press F5. The app opens at https://localhost:7080 (frontend) – API docs at `/swagger`.

On first run the tables are created from the models (`Database:AutoCreate` = true).
If you prefer to create the tables yourself in SSMS, set it to `false`.
Table names are the plural DbSet names: Customers, CustomerPhones, Employees, EmployeePhones,
Categories, Flavors, Products, ProductFlavors, ProductImages, ProductVariants, Deliveries,
Orders, OrderItems, Payments.

## Structure
- `Models/Entities.cs` – all entities (Product M:M Flavor via ProductFlavor)
- `Data/AppDbContext.cs` – relationships, delete rules, decimal precision
- `Controllers/` – generic `CrudController<T>`, one controller per entity, Products (with flavors), Dashboard
- `wwwroot/` – frontend (`js/app.js` holds the entity/field definitions; add a field there to show it in the UI)

## API
`GET/POST /api/{entity}`, `GET/PUT/DELETE /api/{entity}/{id}` for:
customers, customerphones, employees, employeephones, categories, flavors, products,
productimages, productvariants, deliveries, orders, orderitems, payments · plus `GET /api/dashboard`.
Order items auto-fill the unit price from the variant and recalculate the order total.
