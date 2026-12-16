import { getClient } from "./db";

const IMG = "https://images.unsplash.com";
const img = (id: string) => `${IMG}/${id}?w=400&h=300&fit=crop`;

const PRODUCTS = [
  { id: 1, name: "Espresso Coffee", price: 3.50, category: "Beverages", stock: 50, image: img("photo-1510707577719-ae7c14805e3a") },
  { id: 2, name: "Cappuccino", price: 4.50, category: "Beverages", stock: 35, image: img("photo-1572442388796-11668a67e53d") },
  { id: 3, name: "Cafe Latte", price: 4.99, category: "Beverages", stock: 30, image: img("photo-1461023058943-07fcbe16d735") },
  { id: 4, name: "Americano", price: 3.25, category: "Beverages", stock: 40, image: img("photo-1514432324607-a09d9b4aefda") },
  { id: 5, name: "Green Tea", price: 2.50, category: "Beverages", stock: 40, image: img("photo-1556881286-fc6915169721") },
  { id: 6, name: "Black Tea", price: 2.25, category: "Beverages", stock: 45, image: img("photo-1594631252845-29fc4cc8cde9") },
  { id: 7, name: "Fresh Orange Juice", price: 3.00, category: "Beverages", stock: 25, image: img("photo-1621506289937-a8e4df240d0b") },
  { id: 8, name: "Apple Juice", price: 2.99, category: "Beverages", stock: 30, image: img("photo-1576673442511-7e39b6545c87") },
  { id: 9, name: "Lemonade", price: 2.75, category: "Beverages", stock: 0, image: img("photo-1621263764928-df1444c5e859") },
  { id: 10, name: "Hot Chocolate", price: 3.99, category: "Beverages", stock: 20, image: img("photo-1542990253-0d0f5be5f0ed") },
  { id: 11, name: "French Fries", price: 3.99, category: "Snacks", stock: 30, image: img("photo-1573080496219-bb080dd4f877") },
  { id: 12, name: "Onion Rings", price: 4.49, category: "Snacks", stock: 20, image: img("photo-1639024471283-03518883512d") },
  { id: 13, name: "Loaded Nachos", price: 5.99, category: "Snacks", stock: 15, image: img("photo-1513456852971-30c0b8199d4d") },
  { id: 14, name: "Chicken Wings", price: 7.49, category: "Snacks", stock: 25, image: img("photo-1527477396000-e27163b481c2") },
  { id: 15, name: "Chicken Nuggets", price: 5.49, category: "Snacks", stock: 35, image: img("photo-1562967914-608f82629710") },
  { id: 16, name: "Potato Chips", price: 2.49, category: "Snacks", stock: 0, image: img("photo-1566478989037-eec170784d0b") },
  { id: 17, name: "Tortilla Chips", price: 2.99, category: "Snacks", stock: 40, image: img("photo-1600952841320-db92ec4047ca") },
  { id: 18, name: "Popcorn", price: 3.49, category: "Snacks", stock: 50, image: img("photo-1585399000684-d2f72660f092") },
  { id: 19, name: "Pretzels", price: 2.99, category: "Snacks", stock: 25, image: img("photo-1524234107056-1c1f48f64ab8") },
  { id: 20, name: "Granola Bar", price: 1.99, category: "Snacks", stock: 60, image: img("photo-1558024920-b41e1887dc32") },
  { id: 21, name: "Fresh Milk", price: 2.99, category: "Dairy", stock: 60, image: img("photo-1563636619-e9143da7973b") },
  { id: 22, name: "Chocolate Milk", price: 3.49, category: "Dairy", stock: 30, image: img("photo-1634141510639-d691d86f47be") },
  { id: 23, name: "Strawberry Milk", price: 3.49, category: "Dairy", stock: 25, image: img("photo-1550583724-b2692b85b150") },
  { id: 24, name: "Greek Yogurt", price: 3.49, category: "Dairy", stock: 45, image: img("photo-1488477181946-6428a0291777") },
  { id: 25, name: "Fruit Yogurt", price: 2.99, category: "Dairy", stock: 40, image: img("photo-1584278858536-52532423b9ea") },
  { id: 26, name: "Cheddar Cheese", price: 5.99, category: "Dairy", stock: 30, image: img("photo-1618164436241-4473940d1f5c") },
  { id: 27, name: "Mozzarella Cheese", price: 4.99, category: "Dairy", stock: 25, image: img("photo-1486297678162-eb2a19b0a32d") },
  { id: 28, name: "Cheese Slices", price: 3.99, category: "Dairy", stock: 35, image: img("photo-1552767059-ce182ead6c1b") },
  { id: 29, name: "Parmesan Cheese", price: 6.99, category: "Dairy", stock: 20, image: img("photo-1509358271058-acd22cc93898") },
  { id: 30, name: "Butter", price: 4.49, category: "Dairy", stock: 40, image: img("photo-1589985270826-4b7bb135bc9d") },
  { id: 31, name: "Heavy Cream", price: 3.99, category: "Dairy", stock: 20, image: img("photo-1587657566860-c95a7a1e7a0a") },
  { id: 32, name: "Cream Cheese", price: 3.99, category: "Dairy", stock: 0, image: img("photo-1559561853-08451507cbe7") },
  { id: 33, name: "Mango Lassi", price: 4.49, category: "Dairy", stock: 15, image: img("photo-1626200419199-391ae4be7a41") },
  { id: 34, name: "Sourdough Bread", price: 4.99, category: "Bakery", stock: 20, image: img("photo-1585478259715-876acc5be8eb") },
  { id: 35, name: "White Bread", price: 2.99, category: "Bakery", stock: 40, image: img("photo-1549931319-a545dcf3bc73") },
  { id: 36, name: "Whole Wheat Bread", price: 3.49, category: "Bakery", stock: 30, image: img("photo-1509440159596-0249088772ff") },
  { id: 37, name: "Croissant", price: 2.99, category: "Bakery", stock: 25, image: img("photo-1555507036-ab1f4038024a") },
  { id: 38, name: "Chocolate Muffin", price: 3.49, category: "Bakery", stock: 30, image: img("photo-1607958996333-41aef7caefaa") },
  { id: 39, name: "Blueberry Muffin", price: 3.49, category: "Bakery", stock: 25, image: img("photo-1587668178277-295251f900ce") },
  { id: 40, name: "Glazed Donut", price: 1.99, category: "Bakery", stock: 40, image: img("photo-1551024601-bec78aea704b") },
  { id: 41, name: "Chocolate Donut", price: 2.49, category: "Bakery", stock: 35, image: img("photo-1527904324834-3bda86da6771") },
  { id: 42, name: "Bagel", price: 1.99, category: "Bakery", stock: 35, image: img("photo-1585535065945-ccc82e5e3d3b") },
  { id: 43, name: "Cinnamon Roll", price: 3.99, category: "Bakery", stock: 15, image: img("photo-1609126979532-3a8e78f27cc5") },
  { id: 44, name: "Vanilla Cupcake", price: 2.99, category: "Bakery", stock: 20, image: img("photo-1519869325930-281384f7f025") },
  { id: 45, name: "Danish Pastry", price: 3.49, category: "Bakery", stock: 18, image: img("photo-1509365390695-33aee754301f") },
  { id: 46, name: "Butter Biscuits", price: 2.49, category: "Bakery", stock: 50, image: img("photo-1558961363-fa8fdf82db35") },
  { id: 47, name: "Chocolate Cake Slice", price: 4.99, category: "Bakery", stock: 12, image: img("photo-1578985545062-69928b1d9587") },
  { id: 48, name: "Fresh Apples", price: 1.99, category: "Fruits", stock: 100, image: img("photo-1560806887-1e4cd0b6cbd6") },
  { id: 49, name: "Bananas", price: 1.49, category: "Fruits", stock: 80, image: img("photo-1571771894821-ce9b6c11b08e") },
  { id: 50, name: "Strawberries", price: 4.99, category: "Fruits", stock: 20, image: img("photo-1464965911861-746a04b4bca6") },
  { id: 51, name: "Oranges", price: 2.49, category: "Fruits", stock: 60, image: img("photo-1547514701-42782101795e") },
  { id: 52, name: "Grapes", price: 3.99, category: "Fruits", stock: 0, image: img("photo-1537640538966-79f369143f8f") },
  { id: 53, name: "Mangoes", price: 3.49, category: "Fruits", stock: 25, image: img("photo-1553279768-865429fa0078") },
  { id: 54, name: "Pineapple", price: 3.99, category: "Fruits", stock: 15, image: img("photo-1550258987-190a2d41a8ba") },
  { id: 55, name: "Watermelon", price: 5.99, category: "Fruits", stock: 10, image: img("photo-1563114773-84221bd62daa") },
  { id: 56, name: "Blueberries", price: 4.49, category: "Fruits", stock: 30, image: img("photo-1498557850523-fd3d118b962e") },
  { id: 57, name: "Kiwi", price: 2.99, category: "Fruits", stock: 35, image: img("photo-1585059895524-72f83a5fbe16") },
  { id: 58, name: "Tomatoes", price: 2.99, category: "Vegetables", stock: 50, image: img("photo-1592924357228-91a4daadcfea") },
  { id: 59, name: "Broccoli", price: 2.49, category: "Vegetables", stock: 35, image: img("photo-1459411552884-841db9b3cc2a") },
  { id: 60, name: "Carrots", price: 1.99, category: "Vegetables", stock: 45, image: img("photo-1598170845058-32b9d6a5da37") },
  { id: 61, name: "Spinach", price: 3.49, category: "Vegetables", stock: 25, image: img("photo-1576045057995-568f588f82fb") },
  { id: 62, name: "Bell Peppers", price: 3.99, category: "Vegetables", stock: 30, image: img("photo-1563565375-f3fdfdbefa83") },
  { id: 63, name: "Onions", price: 1.49, category: "Vegetables", stock: 70, image: img("photo-1518977676601-b28d8010aed5") },
  { id: 64, name: "Potatoes", price: 1.99, category: "Vegetables", stock: 80, image: img("photo-1518977956812-cd3dbadaaf31") },
  { id: 65, name: "Cucumber", price: 1.49, category: "Vegetables", stock: 40, image: img("photo-1449300079323-02e209d9d3a6") },
  { id: 66, name: "Lettuce", price: 1.99, category: "Vegetables", stock: 30, image: img("photo-1622206151226-18ca2c9ab4a1") },
  { id: 67, name: "Mushrooms", price: 3.49, category: "Vegetables", stock: 20, image: img("photo-1504545102780-26774c1bb073") },
  { id: 68, name: "Corn on the Cob", price: 2.49, category: "Vegetables", stock: 0, image: img("photo-1551754655-cd27e38d2076") },
  { id: 69, name: "Chicken Breast", price: 7.99, category: "Meat", stock: 30, image: img("photo-1604503468506-a8da13d82791") },
  { id: 70, name: "Ground Beef", price: 8.99, category: "Meat", stock: 25, image: img("photo-1588168333986-5078d3ae3976") },
  { id: 71, name: "Beef Steak", price: 14.99, category: "Meat", stock: 15, image: img("photo-1603048297172-c92544798d5a") },
  { id: 72, name: "Lamb Chops", price: 15.99, category: "Meat", stock: 10, image: img("photo-1603360946369-dc9bb6258143") },
  { id: 73, name: "Pork Ribs", price: 12.49, category: "Meat", stock: 12, image: img("photo-1544025162-d76694265947") },
  { id: 74, name: "Turkey Breast", price: 9.99, category: "Meat", stock: 20, image: img("photo-1574672280600-4accfa5b6f98") },
  { id: 75, name: "Sausages", price: 6.49, category: "Meat", stock: 35, image: img("photo-1601030638711-18e3ec4e8dab") },
  { id: 76, name: "Bacon", price: 7.49, category: "Meat", stock: 40, image: img("photo-1606851094655-b77b408bec03") },
  { id: 77, name: "Salmon Fillet", price: 12.99, category: "Seafood", stock: 15, image: img("photo-1574781330855-d0db8cc6a79c") },
  { id: 78, name: "Shrimp", price: 11.99, category: "Seafood", stock: 20, image: img("photo-1565680018093-ebb6965cf4cf") },
  { id: 79, name: "Tuna Steak", price: 13.99, category: "Seafood", stock: 10, image: img("photo-1544551763-46a013bb70d5") },
  { id: 80, name: "Cod Fillet", price: 10.99, category: "Seafood", stock: 18, image: img("photo-1519708227418-c8fd9a32b7a0") },
  { id: 81, name: "Lobster Tail", price: 24.99, category: "Seafood", stock: 0, image: img("photo-1559737558-2f5a35f4523b") },
  { id: 82, name: "Crab Meat", price: 18.99, category: "Seafood", stock: 8, image: img("photo-1510130113356-317d9960c7e0") },
  { id: 83, name: "Frozen Pizza", price: 5.99, category: "Frozen Foods", stock: 25, image: img("photo-1565299624946-b28f40a0ae38") },
  { id: 84, name: "Ice Cream Tub", price: 4.99, category: "Frozen Foods", stock: 30, image: img("photo-1497034825429-c343d7c6a68f") },
  { id: 85, name: "Frozen Vegetables", price: 3.49, category: "Frozen Foods", stock: 40, image: img("photo-1580910365203-285f61c16553") },
  { id: 86, name: "Fish Sticks", price: 4.49, category: "Frozen Foods", stock: 20, image: img("photo-1529692236671-f1f6cf9683ba") },
  { id: 87, name: "Frozen Berries", price: 5.49, category: "Frozen Foods", stock: 25, image: img("photo-1577003811926-53b288a6e5d0") },
  { id: 88, name: "Frozen Waffles", price: 3.99, category: "Frozen Foods", stock: 30, image: img("photo-1562376552-0d160a2f238d") },
  { id: 89, name: "Ice Cream Bars", price: 4.49, category: "Frozen Foods", stock: 0, image: img("photo-1488900128323-21503983a07e") },
  { id: 90, name: "Frozen French Fries", price: 3.49, category: "Frozen Foods", stock: 35, image: img("photo-1518013431117-eb1465fa5752") },
  { id: 91, name: "Dish Soap", price: 3.49, category: "Household", stock: 40, image: img("photo-1585421514284-efb74c2b69ba") },
  { id: 92, name: "Paper Towels", price: 4.99, category: "Household", stock: 50, image: img("photo-1583947215259-38e31be8751f") },
  { id: 93, name: "Trash Bags", price: 5.99, category: "Household", stock: 30, image: img("photo-1610141986810-9c0dced47e4e") },
  { id: 94, name: "Laundry Detergent", price: 7.99, category: "Household", stock: 25, image: img("photo-1626806787461-102c1bfaaea1") },
  { id: 95, name: "Sponges", price: 2.49, category: "Household", stock: 60, image: img("photo-1563453392212-326f5e854473") },
  { id: 96, name: "Aluminum Foil", price: 3.99, category: "Household", stock: 35, image: img("photo-1594561265901-b66e5faaa7d0") },
  { id: 97, name: "Shampoo", price: 5.99, category: "Personal Care", stock: 30, image: img("photo-1631729371254-42c2892f0e6e") },
  { id: 98, name: "Toothpaste", price: 3.49, category: "Personal Care", stock: 45, image: img("photo-1570172619644-dfd03ed5d881") },
  { id: 99, name: "Hand Soap", price: 2.99, category: "Personal Care", stock: 50, image: img("photo-1584305574647-0cc949a2bb9f") },
  { id: 100, name: "Body Lotion", price: 6.49, category: "Personal Care", stock: 20, image: img("photo-1556228578-0d85b1a4d571") },
  { id: 101, name: "Deodorant", price: 4.99, category: "Personal Care", stock: 35, image: img("photo-1584949091598-c31daaaa4aa9") },
  { id: 102, name: "Face Wash", price: 5.49, category: "Personal Care", stock: 25, image: img("photo-1556228720-195a672e8a03") },
  { id: 103, name: "Ballpoint Pens", price: 1.99, category: "Stationery", stock: 100, image: img("photo-1585336261022-680e295ce3fe") },
  { id: 104, name: "Notebooks", price: 3.49, category: "Stationery", stock: 50, image: img("photo-1531346878377-a5be20888e57") },
  { id: 105, name: "Sticky Notes", price: 2.49, category: "Stationery", stock: 60, image: img("photo-1586282023338-9e76e6de7b39") },
  { id: 106, name: "Tape Roll", price: 1.49, category: "Stationery", stock: 45, image: img("photo-1558618666-fcd25c85f82e") },
  { id: 107, name: "Scissors", price: 3.99, category: "Stationery", stock: 30, image: img("photo-1452587925148-ce544e77e70d") },
  { id: 108, name: "Markers Set", price: 4.99, category: "Stationery", stock: 25, image: img("photo-1513364776144-60967b0f800f") },
];

const CATEGORIES = [
  { name: "Beverages", icon: "☕" },
  { name: "Snacks", icon: "🍿" },
  { name: "Dairy", icon: "🧀" },
  { name: "Bakery", icon: "🍞" },
  { name: "Fruits", icon: "🍎" },
  { name: "Vegetables", icon: "🥦" },
  { name: "Meat", icon: "🥩" },
  { name: "Seafood", icon: "🦐" },
  { name: "Frozen Foods", icon: "🧊" },
  { name: "Household", icon: "🏠" },
  { name: "Personal Care", icon: "🧴" },
  { name: "Stationery", icon: "✏️" },
];

const DEFAULT_TABLES = Array.from({ length: 12 }, (_, i) => ({
  number: i + 1,
  seats: [2, 4, 4, 6, 2, 4, 8, 4, 2, 6, 4, 2][i],
}));

export async function seedDatabase(): Promise<void> {
  const client = await getClient();
  try {
    await client.query("BEGIN");

    for (const c of CATEGORIES) {
      await client.query(
        "INSERT INTO categories (name, icon) VALUES ($1, $2) ON CONFLICT (name) DO NOTHING",
        [c.name, c.icon],
      );
    }

    const { rows: catRows } = await client.query("SELECT id, name FROM categories");
    const catMap = new Map<string, number>(catRows.map((r: { id: number; name: string }) => [r.name, r.id]));

    for (const p of PRODUCTS) {
      const sku = `SKU-${String(p.id).padStart(4, "0")}`;
      const purchasePrice = +(p.price * 0.6).toFixed(2);
      const categoryId = catMap.get(p.category) ?? null;
      await client.query(
        `INSERT INTO products (id, name, price, category, category_id, stock, image, sku, purchase_price, min_stock, description, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         ON CONFLICT (id) DO NOTHING`,
        [p.id, p.name, p.price, p.category, categoryId, p.stock, p.image, sku, purchasePrice, 5, "", "active"],
      );
    }

    await client.query("SELECT setval('products_id_seq', (SELECT COALESCE(MAX(id), 1) FROM products))");

    for (const t of DEFAULT_TABLES) {
      await client.query(
        "INSERT INTO restaurant_tables (number, seats) VALUES ($1, $2) ON CONFLICT (number) DO NOTHING",
        [t.number, t.seats],
      );
    }

    const { rows: roleRows } = await client.query("SELECT id, name FROM roles");
    const roleMap = new Map<string, number>(roleRows.map((r: { id: number; name: string }) => [r.name, r.id]));
    const adminRoleId = roleMap.get("admin") ?? null;

    await client.query(
      `INSERT INTO staff (id, name, email, role, role_id, phone, status, password_hash, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (id) DO NOTHING`,
      [1, "Admin User", "admin@codenax.com", "admin", adminRoleId, "", "active", "", "2026-01-01T00:00:00.000Z"],
    );
    await client.query("SELECT setval('staff_id_seq', (SELECT COALESCE(MAX(id), 1) FROM staff))");

    await client.query(
      "INSERT INTO settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING",
    );

    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}
