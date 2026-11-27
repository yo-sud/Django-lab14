import requests
import json

base = "http://127.0.0.1:8000/api"

# Test 1: Login success
print("=== Test 1: Login success (testuser1) ===")
r = requests.post(f"{base}/login/", json={"username": "testuser1", "password": "pass123"})
print(f"Status: {r.status_code}")
data = r.json()
token = data.get("token", "")
print(f"Token received: {token[:10]}...")
assert r.status_code == 200, "Login should succeed"
assert "token" in data, "Response should include token"
print("PASS\n")

# Test 2: Login failure
print("=== Test 2: Login failure (wrong password) ===")
r2 = requests.post(f"{base}/login/", json={"username": "testuser1", "password": "wrongpass"})
print(f"Status: {r2.status_code}")
print(f"Response: {r2.json()}")
assert r2.status_code == 400, "Login should fail with 400"
print("PASS\n")

# Test 3: Orders list (authenticated)
print("=== Test 3: Orders list (authenticated) ===")
headers = {"Authorization": f"Token {token}"}
r3 = requests.get(f"{base}/orders/", headers=headers)
print(f"Status: {r3.status_code}")
assert r3.status_code == 200, "Orders list should succeed"
assert isinstance(r3.json(), list), "Should return a list"
print("PASS\n")

# Test 4: Orders list (unauthenticated)
print("=== Test 4: Orders list (unauthenticated) ===")
r4 = requests.get(f"{base}/orders/")
print(f"Status: {r4.status_code}")
assert r4.status_code == 401, "Should be unauthorized"
print("PASS\n")

# Create a category and product with stock=1 for last-unit test
print("=== Setup: Create test product with stock=1 ===")
cat_r = requests.post(f"{base}/categories/", json={"name": "Test LastUnit2", "description": "Test"})
if cat_r.status_code == 201:
    cat_id = cat_r.json().get("id", cat_r.json().get("results", [{}])[0].get("id"))
else:
    # Fall back: list categories to find one
    cats = requests.get(f"{base}/categories/").json()
    cat_id = cats[0]["id"] if isinstance(cats, list) else cats["results"][0]["id"]
    print(f"Reusing existing category id={cat_id}")

prod_r = requests.post(f"{base}/products/", json={
    "name": "Ultima Unidad Test",
    "description": "Solo queda 1",
    "price": "15.50",
    "stock": 1,
    "category_id": cat_id
})
product_id = prod_r.json().get("id", prod_r.json().get("results", [{}])[0].get("id"))
print(f"Created product (id={product_id}) with stock=1")
print("PASS\n")

# Test 5: Last-unit scenario - first order succeeds
print("=== Test 5: Last-unit scenario - First order ===")
r5 = requests.post(f"{base}/orders/", headers=headers, json={
    "items_data": [{"product_id": product_id, "quantity": 1}]
})
print(f"Status: {r5.status_code}")
if r5.status_code == 201:
    order = r5.json()
    print(f"Order created: id={order['id']}, total={order['total']}")
    items = order.get('items', [])
    for item in items:
        print(f"  Item: product={item['product']}, qty={item['quantity']}, total={item['line_total']}")
    # Verify stock was deducted
    stock = requests.get(f"{base}/products/{product_id}/").json()["stock"]
    print(f"Stock after first order: {stock}")
    assert stock == 0, "Stock should be 0 after buying the last unit"
    print("PASS\n")
else:
    print(f"Error: {r5.text}")
    raise AssertionError("Last-unit first order should succeed")

# Test 6: Last-unit scenario - second order fails
print("=== Test 6: Last-unit scenario - Second order (should fail) ===")
r6 = requests.post(f"{base}/orders/", headers=headers, json={
    "items_data": [{"product_id": product_id, "quantity": 1}]
})
print(f"Status: {r6.status_code}")
print(f"Response: {r6.json()}")
assert r6.status_code in [400, 403], "Second order should fail (stock=0)"
print("PASS\n")

# Test 7: Verify order shows in user's orders
print("=== Test 7: Orders list (should show orders) ===")
r7 = requests.get(f"{base}/orders/", headers=headers)
orders = r7.json()
print(f"Status: {r7.status_code}, Orders count: {len(orders)}")
assert len(orders) >= 1, "Should have at least 1 order"
# Find the latest order for this product
latest = [o for o in orders if any(i['product'] == product_id for i in o.get('items', []))]
assert len(latest) == 1, "Should have exactly 1 order with this product"
order = latest[0]
print(f"Order: id={order['id']}, status={order['status']}, total={order['total']}")
print(f"Items: {len(order['items'])}")
for item in order['items']:
    print(f"  - product_id={item['product']}, qty={item['quantity']}, line_total={item['line_total']}")
print("PASS\n")

# Test 8: testuser2 login and order isolation
print("=== Test 8: Different user isolation ===")
r8 = requests.post(f"{base}/login/", json={"username": "testuser2", "password": "pass123"})
token2 = r8.json().get("token", "")
headers2 = {"Authorization": f"Token {token2}"}
r8b = requests.get(f"{base}/orders/", headers=headers2)
orders2 = r8b.json()
print(f"testuser2 orders: {len(orders2)} (should be 0)")
assert len(orders2) == 0, "testuser2 should have no orders"
print("PASS\n")

print("=" * 50)
print("ALL TESTS PASSED")
print("=" * 50)
