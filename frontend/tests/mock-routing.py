"""Optional integration smoke test: run after npm ci and a build with
VITE_DEV_PERSIST_SESSION=true (local test-account mode).
Requires Python Playwright and Chromium; no live backend or credentials used.
"""
import base64, json, os, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://127.0.0.1:4173"
server = subprocess.Popen(["node", "node_modules/vite/bin/vite.js", "preview", "--host", "127.0.0.1", "--port", "4173", "--strictPort"], cwd=ROOT)
category = {"id": 1, "name": "Clothing", "description": "Clothes"}
products = [
    {"id": 1, "name": "Sample T-shirt", "description": "Cotton", "price": 549, "stockQuantity": 44, "category": category},
    {"id": 2, "name": "Test shoes", "description": "Shoes", "price": 999, "stockQuantity": 10, "category": category},
]
profile = {"email": "test@example.invalid", "name": "Test User", "phone": "1234567890", "address": "Test shipping address"}
orders = []
qty = 0
role = "USER"
expired = False
place_count = 0
reject_add = False
fail_cart_read = False
def token():
    payload = base64.urlsafe_b64encode(json.dumps({"role":role,"exp":int(time.time())+3600}).encode()).decode().rstrip("=")
    return "e30."+payload+".test"
def cart():
    return {"items": [{"productId":1,"productName":products[0]["name"],"quantity":qty,"price":549,"subtotal":qty*549}] if qty else [],"totalAmount":qty*549}
def handler(route):
    global qty, place_count, fail_cart_read
    req = route.request
    path = req.url.split("/api",1)[1]
    method = req.method
    data = req.post_data_json if req.post_data else {}
    def reply(obj,status=200):
        route.fulfill(status=status, json=obj, headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"*","Access-Control-Allow-Methods":"*"})
    if method == "OPTIONS":
        return reply({})
    if path == "/categories": return reply([category])
    if path.startswith("/products/search"): return reply([p for p in products if "shoes" in p["name"].lower()])
    if path.startswith("/products/category/"): return reply(products)
    if path == "/products": return reply(products)
    if path.startswith("/products/"):
        row = next((p for p in products if path == "/products/"+str(p["id"])),None)
        return reply(row or {},200 if row else 404)
    if path == "/users/login": return reply(token()) if data.get("password") == "test-password" else reply({},401)
    if path == "/users/register": return reply({},409 if data.get("email") == "test@example.invalid" else 200)
    if path == "/users/forgot-password": return reply({})
    if path == "/users/reset-password": return reply({},200 if data.get("otp") == "123456" else 400)
    if expired: return reply({},401)
    if path == "/users/profile":
        if method == "PUT": profile.update(data)
        return reply(profile)
    if path == "/users/change-password": return reply({})
    if path.startswith("/wishlist"): return reply([])
    if path == "/cart":
        if fail_cart_read:
            fail_cart_read = False
            return reply({},503)
        return reply(cart())
    if path == "/cart/add":
        if reject_add: return reply({},409)
        qty += data.get("quantity",1); return reply({})
    if path == "/cart/update":
        qty = data["quantity"]; return reply({})
    if path.startswith("/cart/remove/"):
        qty = 0; return reply({})
    if path == "/orders/place":
        place_count += 1
        o={"orderId":len(orders)+1,"status":"PLACED","totalAmount":qty*549,"shippingAddress":data["shippingAddress"],"orderDate":"2027-01-02"}
        orders.append({"order":o,"items":[{"productId":1,"productName":"Sample T-shirt","quantity":qty,"priceAtPurchase":549,"subtotal":qty*549}]})
        qty=0
        return reply(o)
    if path == "/orders/history": return reply([o["order"] for o in orders])
    if path.startswith("/admin/orders"): return reply({"content":[o["order"] for o in orders],"totalPages":1,"totalElements":len(orders)})
    if path.startswith("/orders/"):
        parts=path.split("/")
        o=next((o for o in orders if str(o["order"]["orderId"])==parts[2]),None)
        if not o: return reply({},404)
        if path.endswith("/cancel"):
            o["order"]["status"]="CANCELLED"; return reply(o["order"])
        return reply(o)
    return reply({},404)

try:
    time.sleep(1)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH","/usr/bin/chromium"), args=["--no-sandbox"])
        page = browser.new_page()
        page.set_default_timeout(8000)
        page.route("**/api/**",handler)
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        def path(url):
            expect(page).to_have_url(BASE+url)
        def go(url):
            page.goto(BASE+url); path(url)
        def button(name, exact=True):
            return page.get_by_role("button",name=name,exact=exact)
        def dialog():
            return page.locator("dialog[open]")
        def close():
            dialog().get_by_role("button",name="Close",exact=True).click()
        def login(password="test-password"):
            dialog().get_by_role("textbox",name="Email").fill("test@example.invalid")
            dialog().locator('input[name="password"]').fill(password)
            dialog().get_by_role("button",name="Sign in",exact=True).click()
        def passed(name): print("PASS",name,flush=True)
        def toast(message):
            expect(page.locator(".shop-action-toast [role=status]")).to_have_text(message)
            expect(page.locator(".shop-action-toast")).to_be_visible()
        def no_toast():
            expect(page.locator(".shop-action-toast [role=status]")).to_have_text("")
        def dismiss_toast():
            button("Dismiss notification").click()
            no_toast()
        if "--memory-only" in sys.argv:
            go("/")
            button("Login").click()
            path("/login")
            login()
            path("/")
            expect(button("Account")).to_be_visible()
            assert page.evaluate("sessionStorage.getItem('shopease.session')") is None
            page.reload()
            expect(button("Login")).to_be_visible()
            page.goto(BASE+"/profile")
            path("/login")
            assert not errors,errors
            passed("Default production build never stores JWT and guards private refresh")
            browser.close()
            sys.exit(0)
        go("/")
        page.locator(".tiles").get_by_role("button",name="Clothing").click(); path("/category/1")
        page.get_by_label("Sort products").select_option("asc"); path("/category/1?sort=asc")
        page.locator(".item .view").first.click(); path("/product/1")
        expect(dialog().get_by_role("heading",name="Sample T-shirt")).to_be_visible()
        page.reload(); expect(dialog().get_by_role("heading",name="Sample T-shirt")).to_be_visible()
        close(); path("/category/1?sort=asc")
        passed("Category, sorting, product deep link, refresh and close")
        page.get_by_label("Search products").fill("shoes"); page.get_by_label("Search products").press("Enter")
        path("/search?q=shoes"); expect(page.locator(".item .view")).to_have_count(1)
        page.go_back(); path("/category/1?sort=asc"); passed("Search and browser history")
        button("Login").click(); path("/login")
        login("wrong"); expect(dialog().get_by_text("Invalid email or password.")).to_be_visible(); path("/login"); no_toast()
        dialog().get_by_role("button",name="Create account").click(); path("/register")
        dialog().get_by_role("button",name="Already have an account? Sign in").click(); path("/login")
        button("Create account").click(); path("/register")
        dialog().locator('input[name="name"]').fill("New Customer")
        dialog().locator('input[name="email"]').fill("test@example.invalid")
        dialog().locator('input[name="phone"]').fill("1234567890")
        dialog().locator('input[name="address"]').fill("Mock address")
        dialog().locator('input[name="password"]').fill("test-password")
        dialog().locator("button.auth-submit").click()
        expect(dialog().get_by_text("Email already registered. Please sign in.")).to_be_visible()
        no_toast()
        dialog().locator('input[name="email"]').fill("new@example.invalid")
        dialog().locator("button.auth-submit").click(); path("/login")
        toast("Welcome to ShopEase!")
        dismiss_toast()
        passed("Registration notification, manual dismissal, rejected registration stays silent")
        dialog().get_by_role("button",name="Forgot password?").click(); path("/forgot-password")
        dialog().get_by_role("button",name="Back to sign in").click(); path("/login")
        close(); path("/category/1?sort=asc"); passed("Authentication links and close")
        page.locator("header").get_by_role("button",name="Cart, 0").click(); path("/login")
        login(); path("/cart"); expect(dialog().get_by_text("Your cart is empty.")).to_be_visible()
        toast("Welcome back, Test!")
        # Toast should disappear on its own, even on a narrow phone viewport.
        page.set_viewport_size({"width": 271, "height": 890})
        page.wait_for_function("document.querySelector('.shop-action-toast').getBoundingClientRect().right <= innerWidth && document.querySelector('.shop-action-toast').getBoundingClientRect().left >= 0")
        box = page.locator(".shop-action-toast").bounding_box()
        assert box and box["x"] >= 0 and box["x"] + box["width"] <= 272, box
        no_toast()
        page.set_viewport_size({"width":1280,"height":720})
        passed("Personalized login and mobile auto-dismiss")
        close(); path("/category/1?sort=asc"); passed("Guest cart login and return")
        page.locator(".item .view").first.click(); path("/product/1")
        reject_add = True
        dialog().get_by_role("button",name="Add to cart").click()
        expect(dialog().get_by_text("Stock or availability changed. Please review your cart.")).to_be_visible()
        path("/product/1"); no_toast()
        reject_add = False
        fail_cart_read = True
        dialog().get_by_role("button",name="Add to cart").click()
        expect(dialog().get_by_text("Could not confirm your updated cart. Check the cart before trying again.")).to_be_visible()
        path("/product/1"); no_toast()
        close(); path("/category/1?sort=asc")
        page.locator("header").get_by_role("button",name="Cart, 0").click(); path("/cart")
        expect(dialog().locator("output")).to_have_text("1")
        dialog().get_by_role("button",name="Remove",exact=True).click()
        toast("Product removed")
        expect(dialog().get_by_text("Your cart is empty.")).to_be_visible()
        close(); path("/category/1?sort=asc")
        passed("Rejected and unconfirmed add stay on product; later cart verifies actual contents")

        page.locator(".item .view").first.click(); path("/product/1")
        page.set_viewport_size({"width":271,"height":890})
        dialog().get_by_role("button",name="Add to cart").click()
        toast("Product added to cart"); path("/product/1")
        expect(page.locator("header button[aria-label='Cart, 1']")).to_have_count(1)
        expect(dialog().get_by_role("button",name="View cart",exact=True)).to_be_visible()
        page.wait_for_function("document.querySelector('.shop-action-toast').getBoundingClientRect().right <= innerWidth && document.querySelector('.shop-action-toast').getBoundingClientRect().left >= 0")
        box = page.locator(".shop-action-toast").bounding_box()
        assert box and box["x"] >= 0 and box["x"] + box["width"] <= 272, box
        no_toast(); path("/product/1")
        page.set_viewport_size({"width":1280,"height":720})
        close(); path("/category/1?sort=asc")
        page.locator("header").get_by_role("button",name="Cart, 1").click(); path("/cart")
        expect(dialog().locator("output")).to_have_text("1")
        dialog().get_by_role("button",name="Remove",exact=True).click()
        toast("Product removed")
        expect(dialog().get_by_text("Your cart is empty.")).to_be_visible()
        close(); path("/category/1?sort=asc")
        passed("Add stays on product, mobile toast expires, cart badge updates, later manual cart")

        page.locator(".item .view").first.click(); path("/product/1")
        dialog().get_by_role("button",name="Add to cart").click()
        toast("Product added to cart"); path("/product/1")
        dismiss_toast(); path("/product/1")
        expect(page.locator("header button[aria-label='Cart, 1']")).to_have_count(1)
        dialog().get_by_role("button",name="Add to cart").click()
        toast("Product added to cart"); path("/product/1")
        expect(page.locator("header button[aria-label='Cart, 2']")).to_have_count(1)
        dialog().get_by_role("button",name="View cart",exact=True).click(); path("/cart")
        no_toast()
        expect(dialog().locator("output")).to_have_text("2")
        dialog().get_by_role("button",name="Decrease Sample T-shirt").click()
        expect(dialog().locator("output")).to_have_text("1")
        passed("Repeated adds stay on product; View cart explicitly opens cart")
        expect(dialog().get_by_role("button",name="Increase Sample T-shirt")).to_be_enabled()
        dialog().get_by_role("button",name="Increase Sample T-shirt").click()
        expect(dialog().locator("output")).to_have_text("2"); path("/cart")
        page.go_back(); path("/product/1")
        page.go_forward(); path("/cart"); expect(dialog().locator("output")).to_have_text("2")
        page.reload(); expect(dialog().locator("output")).to_have_text("2"); path("/cart")
        passed("Cart add, update, browser history, session restore")
        dialog().get_by_role("button",name="Checkout").click(); path("/checkout")
        expect(dialog().get_by_label("Shipping address")).to_have_value(profile["address"])
        dialog().get_by_role("button",name="Place order",exact=False).click(); path("/orders/1/success")
        expect(dialog().get_by_role("heading",name="Order #1")).to_be_visible()
        toast("Order placed successfully")
        page.reload(); expect(dialog().get_by_role("heading",name="Order #1")).to_be_visible()
        assert place_count==1
        no_toast()
        dialog().get_by_role("button",name="View order details").click(); path("/orders/1")
        dialog().get_by_role("button",name="Cancel order").click(); path("/orders/1/cancel")
        dialog().get_by_role("button",name="Keep order").click(); path("/orders/1")
        dialog().get_by_role("button",name="Cancel order").click(); path("/orders/1/cancel")
        dialog().get_by_role("button",name="Yes, cancel order #1").click(); path("/orders/1")
        expect(dialog().get_by_text("CANCELLED",exact=True)).to_be_visible()
        dialog().get_by_role("button",name="All orders").click(); path("/orders")
        expect(dialog().get_by_text("Order #1")).to_be_visible()
        passed("Checkout, order receipt refresh, details, cancel, history")
        page.goto(BASE+"/profile"); expect(dialog().get_by_text("Test User",exact=True)).to_be_visible()
        dialog().get_by_role("button",name="Edit").click()
        dialog().get_by_label("Full name").fill("Test Updated")
        dialog().get_by_role("button",name="Save changes").click()
        toast("Profile updated successfully")
        expect(dialog().get_by_text("Test Updated",exact=True)).to_be_visible()
        dismiss_toast()
        dialog().get_by_role("button",name="Change password").click(); path("/change-password")
        dialog().get_by_role("button",name="Back to account").click(); path("/profile")
        dialog().get_by_role("button",name="Sign out").click(); path("/login")
        toast("Signed out successfully")
        assert page.evaluate("sessionStorage.getItem('shopease.session')") is None
        page.goto(BASE+"/admin/products"); path("/login"); login(); path("/admin/products")
        expect(dialog().get_by_text("Access is restricted to administrators.")).to_be_visible()
        passed("Profile, password route, logout and non-admin guard")
        page.goto(BASE+"/profile"); dialog().get_by_role("button",name="Change password").click(); path("/change-password")
        dialog().locator("#currentPassword").fill("test-password")
        dialog().locator("#newPassword").fill("new-password")
        dialog().locator("#confirmation").fill("new-password")
        dialog().get_by_role("button",name="Update password").click(); path("/login")
        expect(dialog().get_by_text("Password changed. Sign in again with your new password.")).to_be_visible()
        toast("Password changed successfully")
        dismiss_toast()
        button("Forgot password?").click(); path("/forgot-password")
        dialog().get_by_label("Email").fill("test@example.invalid")
        button("Send code").click()
        dialog().get_by_label("Verification code").fill("000000")
        dialog().locator("#newPassword").fill("new-password")
        dialog().locator("#confirmPassword").fill("new-password")
        button("Reset password").click()
        expect(dialog().get_by_text("Check the code and password.",exact=False)).to_be_visible()
        no_toast()
        dialog().get_by_label("Verification code").fill("123456")
        button("Reset password").click()
        toast("Password changed successfully")
        button("Sign in").click(); path("/login")
        expect(page.locator(".shop-action-toast [role=status]")).to_have_text("Password changed successfully")
        passed("Password recovery notification only after valid reset")
        assert page.evaluate("sessionStorage.getItem('shopease.session')") is None
        role="ADMIN"
        login(); path("/")
        passed("Successful password change returns to login")
        page.goto(BASE+"/admin"); expect(dialog().get_by_role("heading",name="Store overview")).to_be_visible()
        dialog().get_by_role("button",name="Products",exact=False).first.click(); path("/admin/products")
        expect(dialog().get_by_role("heading",name="Products")).to_be_visible()
        dialog().get_by_role("button",name="Categories",exact=False).first.click(); path("/admin/categories")
        page.reload(); expect(dialog().get_by_role("heading",name="Categories")).to_be_visible()
        dialog().get_by_role("button",name="Products",exact=False).first.click()
        dialog().get_by_role("button",name="New product").click(); path("/admin/products/add")
        expect(dialog().get_by_role("heading",name="New product")).to_be_visible()
        dialog().get_by_role("button",name="Close details").click(); path("/admin/products")
        dialog().get_by_role("button",name="Sample T-shirt",exact=False).click(); path("/admin/products/edit/1")
        expect(dialog().get_by_label("Name",exact=True)).to_have_value("Sample T-shirt")
        page.reload(); expect(dialog().get_by_label("Name",exact=True)).to_have_value("Sample T-shirt")
        dialog().get_by_role("button",name="Close details").click(); path("/admin/products")
        passed("Admin routes, tabs, editors and refresh")
        expired=True
        page.goto(BASE+"/cart"); path("/login")
        expect(dialog().get_by_text("Session expired. Please sign in again.")).to_be_visible()
        assert page.evaluate("sessionStorage.getItem('shopease.session')") is None
        go("/product/abc"); expect(page.get_by_role("heading",name="Page not found")).to_be_visible()
        go("/product/999"); expect(page.get_by_text("Product unavailable or could not be loaded.")).to_be_visible()
        assert not errors,errors
        passed("Expired token, malformed/missing routes, no page errors")
        browser.close()
finally:
    server.terminate()
    server.wait()
