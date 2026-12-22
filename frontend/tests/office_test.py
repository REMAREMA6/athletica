"""Browser check of the office. Run against a throwaway database only: it empties the office tables.
Every change is confirmed twice: in the database and on the store page. Screenshots go to tests/shots/."""
import os, pathlib, subprocess
from urllib.parse import quote
from playwright.sync_api import sync_playwright

BASE = "http://localhost:3111"
DB = os.environ["DATABASE_URL"]
PASSWORD = os.environ["OFFICE_PASSWORD"]
assert "localhost" in DB or "127.0.0.1" in DB, "refusing to run against a real database"

here = pathlib.Path(__file__).parent
shots = here / "shots"
shots.mkdir(exist_ok=True)
slug = sorted((here.parent / "data" / "items").glob("*.json"))[0].stem
results = []


def sql(query):
    return subprocess.run(["psql", DB, "-Atc", query], check=True, capture_output=True, text=True).stdout.strip()


def row():
    return sql(f"select price, sizes, in_stock, hidden from office_products where slug='{slug}'")


def check(label, passed, proof=""):
    results.append((label, bool(passed), proof))
    print("PASS" if passed else "FAIL", label, proof)


sql("delete from office_products; delete from office_settings; delete from office_clicks")
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 900})

    def shot(name):
        page.screenshot(path=str(shots / f"{name}.png"))

    def sign_in(password):
        page.goto(f"{BASE}/office")
        page.fill("main input[name=password]", password)
        page.click("main button")

    def save():
        page.get_by_role("button", name="Save", exact=True).click()
        page.get_by_role("status").filter(has_text="Saved").wait_for()

    def product():
        response = page.goto(f"{BASE}/p/{slug}")
        return response.status, page.locator("main").inner_text()

    def edit():
        page.goto(f"{BASE}/office?p={slug}")
        page.locator("main input[name=price]").wait_for()

    status, text = product()
    name = page.locator("h1").inner_text()
    check("Product page before any change", status == 200 and "price coming soon" in text.lower(), f"status {status}")
    shot("01-product-before")

    sign_in("not-the-password")
    page.wait_for_url("**error=login")
    page.get_by_text("That password did not work.").wait_for()
    check("Wrong password is refused", True)
    shot("02-wrong-password")

    page.context.add_cookies([{"name": "office_token", "value": "9999999999999.forged", "url": f"{BASE}/office"}])
    page.goto(f"{BASE}/office")
    check("Forged sign-in cookie is refused", page.locator("main input[name=password]").count() == 1)
    page.context.clear_cookies()

    sign_in(PASSWORD)
    page.locator("main input[name=q]").wait_for()
    check("Right password signs in", True)

    page.fill("main input[name=q]", name)
    page.click('main form[action="/office"] button')
    page.wait_for_url("**q=*")
    page.locator(f'main a[href="/office?p={slug}"]').click()
    page.locator("main input[name=price]").wait_for()
    check("Search finds the product and opens it", True, slug)
    shot("03-edit-form")

    page.fill("main input[name=price]", "79.99")
    page.fill("main input[name=sizes]", "36, 37, 38")
    save()
    shot("04-saved")
    check("Price and sizes are in the database", row() == "79.99|{36,37,38}|t|f", row())
    status, text = product()
    check("Store page shows the new price and sizes", ("79.99" in text or "79,99" in text) and "37" in text)
    shot("05-product-new-price")

    def in_search():
        page.goto(f"{BASE}/search?q={quote(name)}")
        page.locator("main [data-count]").wait_for()
        link = page.locator(f'main article:has(a[href="/p/{slug}"])')
        return link.first.text_content() if link.count() else None

    listed = in_search()
    check("Search results show the new price", listed and "79.99" in listed)

    edit()
    page.uncheck("main input[name=in_stock]")
    save()
    check("Out of stock is in the database", row() == "79.99|{36,37,38}|f|f", row())
    status, text = product()
    check("Store page says out of stock", "out of stock" in text.lower())
    shot("06-product-out-of-stock")

    edit()
    page.check("main input[name=hidden]")
    save()
    status, _ = product()
    check("Hidden product page is not found", status == 404, f"status {status}")
    shot("07-product-hidden")
    check("Hidden product is gone from search", in_search() is None)

    edit()
    check("Office can still open a hidden product", page.locator("main input[name=hidden]").is_checked())

    edit()
    page.uncheck("main input[name=hidden]")
    page.check("main input[name=in_stock]")
    page.fill("main input[name=price]", "")
    save()
    status, text = product()
    check("Unhide and clear the price brings the page back", status == 200 and "price coming soon" in text.lower(), row())
    shot("08-product-restored")

    # --- affiliate link and clicks
    link = "https://example.com/shop?item=1"
    edit()
    page.fill("main input[name=affiliate_url]", "javascript:alert(1)")
    page.get_by_role("button", name="Save", exact=True).click()
    page.wait_for_url("**error=link")
    check("An unsafe affiliate link is refused", sql(f"select coalesce(affiliate_url,'') from office_products where slug='{slug}'") == "")
    edit()
    page.fill("main input[name=affiliate_url]", link)
    save()
    product()
    check("Store page shows Buy now", page.locator(f'main a[href="/go/{slug}"]').count() == 1)
    shot("09-buy-now")
    for _ in range(2):
        hop = page.request.get(f"{BASE}/go/{slug}", max_redirects=0)
    check("Buy now sends the shopper to the link", hop.status == 302 and hop.headers["location"] == link, hop.headers.get("location", ""))
    clicks = sql(f"select sum(clicks) from office_clicks where slug='{slug}'")
    check("Clicks are counted in the database", clicks == "2", clicks)
    page.goto(f"{BASE}/office?tab=clicks")
    cells = page.locator("main tbody tr td")
    cells.first.wait_for()
    check("Office shows the click count", cells.nth(1).text_content() == "2" and cells.nth(2).text_content() == "2")
    shot("10-clicks")

    def setting(key):
        return sql(f"select value::text from office_settings where key='{key}'")

    def original(path):
        page.goto(f"{BASE}{path}")
        page.get_by_role("button", name="Put the original back").click()
        page.get_by_role("status").filter(has_text="Saved").wait_for()

    def home():
        page.goto(f"{BASE}/")
        return page.locator("body").text_content()

    # --- announcement
    page.goto(f"{BASE}/office?tab=home&part=announcement")
    page.fill("main input[name=text]", "Test sale this week")
    save()
    check("Announcement is in the database", "Test sale this week" in setting("announcement"))
    check("Home page shows the new announcement", "Test sale this week" in home())
    shot("11-announcement")
    original("/office?tab=home&part=announcement")
    check("Original announcement comes back", "Thousands of football products" in home() and setting("announcement") == "")

    # --- top slides and a banner row
    for part, label in [("hero", "Test top slide"), ("clubs", "Test club banner")]:
        page.goto(f"{BASE}/office?tab=home&part={part}")
        page.fill("main input[name=title_0]", label)
        save()
        key = "hero" if part == "hero" else f"banners:{part}"
        check(f"{label} is in the database", label in setting(key))
        check(f"Home page shows the {label.lower()}", label in home())
        shot(f"12-{part}")
        original(f"/office?tab=home&part={part}")
        check(f"Original {part} comes back", label not in home())
    page.goto(f"{BASE}/office?tab=home&part=clubs")
    page.fill("main input[name=href_0]", "javascript:alert(1)")
    page.get_by_role("button", name="Save", exact=True).click()
    page.wait_for_url("**error=link")
    check("An unsafe banner link is refused", setting("banners:clubs") == "")

    # --- categories
    def menu():
        page.goto(f"{BASE}/c/balls")
        return page.locator('nav[aria-label="Categories"] a').all_text_contents()

    page.goto(f"{BASE}/office?tab=categories")
    page.fill("main input[name=label_boots]", "Test boots")
    page.fill("main input[name=order_boots]", "99")
    save()
    items = menu()
    check("Menu shows the new category name and order", items[-2:] == ["Test boots", "Brands"], ", ".join(items[-3:]))
    shot("13-categories")
    original("/office?tab=categories")
    check("Original categories come back", menu()[0] == "Boots")

    page.goto(f"{BASE}/office")
    page.click("text=Sign out")
    page.locator("main input[name=password]").wait_for()
    check("Sign out", True)
    browser.close()

summary = ["| Check | Result | Proof |", "|---|---|---|"]
summary += [f"| {l} | {'PASS' if ok else 'FAIL'} | {pr.replace('|', ' / ')} |" for l, ok, pr in results]
if os.environ.get("GITHUB_STEP_SUMMARY"):
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as f:
        f.write("\n".join(summary) + "\n")
failed = [l for l, ok, _ in results if not ok]
print(f"{len(results) - len(failed)} of {len(results)} passed")
raise SystemExit(1 if failed else 0)
