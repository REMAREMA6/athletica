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


sql("delete from office_products; delete from office_settings; delete from office_clicks; delete from office_images")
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

    # --- add a product
    def db(q):
        return sql(q)

    def visit(path):
        response = page.goto(f"{BASE}{path}")
        return response.status, page.locator("main").inner_text()

    def found(term, s):
        page.goto(f"{BASE}/search?q={quote(term)}")
        page.locator("main [data-count]").wait_for()
        return page.locator(f'main a[href="/p/{s}"]').count() > 0

    page.goto(f"{BASE}/office")
    page.get_by_role("link", name="Add product").click()
    page.fill("main input[name=name]", "Zed Test Boot")
    page.fill("main input[name=brand]", "Zedbrand")
    page.select_option("main select[name=category]", "boots")
    page.fill("main input[name=colour]", "Red")
    page.fill("main textarea[name=description]", "First line.\nSecond line.")
    page.set_input_files("main input[name=files]", str(shots / "01-product-before.png"))
    page.wait_for_function("!document.querySelector('main button').disabled")
    page.fill("main input[name=price]", "55")
    page.fill("main input[name=sizes]", "40, 41")
    save()
    new = "zed-test-boot-red"
    check("New product is in the database", db(f"select is_new, price, details->>'n' from office_products where slug='{new}'") == "t|55.00|Zed Test Boot")
    shot("14-new-product-form")
    picture = db(f"select details->'gal'->>0 from office_products where slug='{new}'")
    loaded = page.request.get(f"{BASE}{picture}")
    check("Uploaded picture is served", loaded.status == 200 and loaded.headers["content-type"] == "image/jpeg", picture)
    status, text = visit(f"/p/{new}")
    check("New product has its own store page", status == 200 and "55.00" in text and "41" in text and "Second line." in text, f"status {status}")
    shot("15-new-product-page")
    check("New product is in search", found("Zed Test", new))
    status, text = visit("/brand/zedbrand")
    check("New brand has its own page", status == 200 and "Zed Test Boot" in text, f"status {status}")

    # --- change name, brand, category, description and pictures of an existing product
    def fields():
        return {k: page.locator(f"main [name={k}]").input_value() for k in ["name", "brand", "category", "description"]}

    edit()
    before = fields()
    pictures = page.locator("main input[name=gal]").count()
    page.fill("main input[name=name]", "Renamed Test Studs")
    page.fill("main input[name=brand]", "Zedbrand")
    page.select_option("main select[name=category]", "socks")
    page.fill("main textarea[name=description]", "A new description.")
    address = "https://example.com/new-picture.jpg"
    page.fill("main textarea[name=addresses]", address)
    save()
    status, text = visit(f"/p/{slug}")
    check("Store page shows the new name and description", "renamed test studs" in text.lower() and "A new description." in text)
    check("Picture was added", page.locator(f'main img[src="{address}"]').count() > 0)
    status, text = visit("/c/socks/zedbrand")
    check("Product moved to the new category and brand", status == 200 and "Renamed Test Studs" in text)
    shot("16-moved-product")
    edit()
    page.fill("main input[name=name]", before["name"])
    page.fill("main input[name=brand]", before["brand"])
    page.select_option("main select[name=category]", before["category"])
    page.fill("main textarea[name=description]", before["description"])
    page.locator("main input[name=remove]").nth(pictures).check()
    save()
    left = db(f"select coalesce(details::text,'') from office_products where slug='{slug}'")
    check("Putting everything back leaves no changes saved", left == "", left)

    # --- delete one product and bring it back
    def delete(sure):
        page.goto(f"{BASE}/office?p={new}")
        if sure:
            page.check("main input[name=sure]")
        page.get_by_role("button", name="Delete product").click()

    delete(False)
    page.wait_for_url("**error=sure")
    check("Delete without confirming does nothing", db(f"select deleted from office_products where slug='{new}'") == "f")
    delete(True)
    page.wait_for_url("**view=deleted*")
    shot("17-deleted-list")
    status, _ = visit(f"/p/{new}")
    check("Deleted product page is gone", status == 404, f"status {status}")
    check("Deleted product is gone from search", not found("Zed Test", new))
    page.goto(f"{BASE}/office?view=deleted")
    page.get_by_role("button", name="Bring back").click()
    page.get_by_role("status").filter(has_text="Saved").wait_for()
    status, _ = visit(f"/p/{new}")
    check("Deleted product can be brought back", status == 200, f"status {status}")

    # --- many products at once
    def apply(action, everything=False, value="", category=""):
        if everything:
            page.check("main input[name=all]")
        page.select_option("main select[name=action]", action)
        page.fill("main input[name=value]", value)
        page.select_option("main select[name=to_category]", category)
        page.get_by_role("button", name="Apply").click()

    def saved():
        page.get_by_role("status").filter(has_text="Saved").wait_for()

    page.goto(f"{BASE}/office?q=studiamonds")
    ticks = page.locator("main input[name=slug]")
    chosen = [ticks.nth(0).get_attribute("value"), ticks.nth(1).get_attribute("value")]
    ticks.nth(0).check()
    ticks.nth(1).check()
    apply("price", value="12.50")
    saved()
    inlist = ",".join(f"'{c}'" for c in chosen)
    check("Price set on the two ticked products only", db(f"select count(*) from office_products where price=12.50") == "2" and db(f"select count(*) from office_products where price=12.50 and slug in ({inlist})") == "2")
    status, text = visit(f"/p/{chosen[1]}")
    check("Store shows the bulk price", "12.50" in text)

    page.goto(f"{BASE}/office?cat=accessories")
    apply("out", everything=True)
    saved()
    count = int(db("select count(*) from office_products where not in_stock"))
    shot("18-bulk")
    check("Every product in a category changed in one go", count > 500, f"{count} products")
    status, text = visit(f"/p/{chosen[0]}")
    check("Store still shows changes after a very large one", "out of stock" in text.lower() and "12.50" in text)
    page.goto(f"{BASE}/office?cat=accessories")
    apply("in", everything=True)
    saved()
    check("And changed back", db("select count(*) from office_products where not in_stock") == "0")

    page.goto(f"{BASE}/office?brand=Zedbrand")
    apply("category", everything=True, category="balls")
    saved()
    status, text = visit("/c/balls/zedbrand")
    check("Many products can move category", status == 200 and "Zed Test Boot" in text)
    page.goto(f"{BASE}/office?brand=Zedbrand")
    apply("delete", everything=True)
    page.wait_for_url("**error=sure")
    check("Bulk delete needs confirming", db(f"select deleted from office_products where slug='{new}'") == "f")
    page.goto(f"{BASE}/office")
    check("Changing all results needs a search first", page.locator("main input[name=all]").count() == 0)

    # --- everything else the office can change, each one looked for on the store
    def body(path="/"):
        page.goto(f"{BASE}{path}")
        return page.locator("body").text_content()

    def press_save(path):
        page.goto(f"{BASE}{path}")
        return page.locator("main")

    # affiliate link removed
    edit()
    page.fill("main input[name=affiliate_url]", "")
    save()
    product()
    check("Removing the link removes Buy now", page.locator(f'main a[href="/go/{slug}"]').count() == 0)
    hop = page.request.get(f"{BASE}/go/{slug}", max_redirects=0)
    check("Old Buy now address returns to the product", hop.status == 302 and hop.headers["location"].endswith(f"/p/{slug}"), hop.headers.get("location", ""))
    status, text = product()
    check("Store page says in stock again", "in stock" in text.lower() and "out of stock" not in text.lower())

    # announcement button, link, and removing the strip
    path = "/office?tab=home&part=announcement"
    press_save(path)
    page.fill("main input[name=text]", "Strip check")
    page.fill("main input[name=button]", "Strip button")
    page.fill("main input[name=href]", "/c/balls")
    save()
    body()
    check("Home page shows the new strip button and link", page.locator('a[href="/c/balls"]:text-is("Strip button")').count() == 1)
    press_save(path)
    page.fill("main input[name=text]", "")
    save()
    text = body()
    check("Empty text removes the strip", "Strip check" not in text and "Strip button" not in text and "Thousands of football products" not in text)
    original(path)

    # every home page row: change all of them, look at the home page, then put them back
    parts = ["hero", "brands", "featured", "clubs", "style", "spain", "women", "nations", "balls", "gloves", "futsalAdidas", "futsalNike", "turf"]
    photo = lambda k: f"https://images.unsplash.com/photo-1556816214-6d16c62fbbf6?w=600&row={k}"
    for part in parts:
        press_save(f"/office?tab=home&part={part}")
        page.fill("main input[name=title_0]", f"Check {part}")
        page.fill("main input[name=href_0]", f"/search?q=check-{part}")
        page.fill("main input[name=photo_0]", photo(part))
        if part == "hero":
            page.fill("main input[name=text_0]", "Check sentence")
            page.fill("main input[name=cta_0]", "Check button")
        save()
    text = body()
    for part in parts:
        check(f"Home row '{part}': title, link and picture show",
              f"Check {part}" in text and page.locator(f'a[href="/search?q=check-{part}"]').count() > 0 and page.locator(f'img[src="{photo(part)}"]').count() > 0)
    check("Top slide shows the new sentence and button", "Check sentence" in text and "Check button" in text)
    page.screenshot(path=str(shots / "19-home-all-rows-changed.png"), full_page=True)

    # add a banner to a row and remove one
    path = "/office?tab=home&part=clubs"
    press_save(path)
    n = page.locator('main input[name^="title_"]').count() - 1
    gone = page.locator("main input[name=title_1]").input_value()
    gone_href = page.locator("main input[name=href_1]").input_value()
    page.fill("main input[name=title_1]", "")
    page.fill(f"main input[name=title_{n}]", "Added banner")
    page.fill(f"main input[name=href_{n}]", "/search?q=added-banner")
    page.fill(f"main input[name=photo_{n}]", photo("added"))
    save()
    body()
    check("A banner can be added", page.locator('a[href="/search?q=added-banner"]').count() == 1)
    check("A banner can be removed", page.locator(f'a[href="{gone_href}"]:has-text("{gone}")').count() == 0, gone)
    for part in parts:
        original(f"/office?tab=home&part={part}")
    text = body()
    check("All home rows go back to the original", "Check " not in text and "Added banner" not in text and gone in text and setting("hero") == "")

    # remaining product fields on the new product, including which picture is first
    new = "zed-test-boot-red"
    page.goto(f"{BASE}/office?p={new}")
    second = "https://example.com/second-picture.jpg"
    page.fill("main textarea[name=addresses]", second)
    save()
    page.goto(f"{BASE}/office?p={new}")
    page.check(f'main input[name=main][value="{second}"]')
    page.fill("main input[name=colour]", "Blue")
    page.select_option("main select[name=gender]", "Women")
    page.select_option("main select[name=age]", "k")
    page.fill("main textarea[name=short]", "Short check text.")
    page.fill("main input[name=headline]", "Headline check")
    save()
    status, text = visit(f"/p/{new}")
    check("Store shows new colour, gender, short text and headline", all(w.lower() in text.lower() for w in ["Blue", "Women", "Short check text.", "Headline check"]))
    found("Zed Test", new)
    card = page.locator(f'main article:has(a[href="/p/{new}"]) img').first.get_attribute("src")
    check("Chosen main picture shows on the product card", card == second, card)
    page.goto(f"{BASE}/search?q=Zed+Test&aud=k")
    page.locator("main [data-count]").wait_for()
    check("Age change moves it to kids", page.locator(f'main a[href="/p/{new}"]').count() > 0)
    status, text = visit("/c/balls")
    check("New product is listed on its category page", page.locator(f'main a[href="/p/{new}"]').count() > 0)

    # bulk hide, show, brand, delete
    def bulk(query, action, value="", sure=False):
        page.goto(f"{BASE}/office?{query}")
        if sure:
            page.check("main input[name=sure]")
        apply(action, everything=True, value=value)
        saved()

    bulk("q=Zed+Test", "hide")
    status, _ = visit(f"/p/{new}")
    check("Bulk hide removes it from the store", status == 404 and not found("Zed Test", new), f"status {status}")
    bulk("q=Zed+Test", "show")
    status, _ = visit(f"/p/{new}")
    check("Bulk show brings it back", status == 200 and found("Zed Test", new), f"status {status}")
    bulk("q=Zed+Test", "brand", value="Bulkbrand")
    status, text = visit("/brand/bulkbrand")
    check("Bulk brand change shows on the store", status == 200 and "Zed Test Boot" in text, f"status {status}")
    bulk("q=Zed+Test", "delete", sure=True)
    status, _ = visit(f"/p/{new}")
    check("Bulk delete removes it from the store", status == 404 and not found("Zed Test", new), f"status {status}")

    # office screens on a phone
    page.set_viewport_size({"width": 390, "height": 844})
    for name_, path in [("list", "/office"), ("product", f"/office?p={slug}"), ("add", "/office?new=1"), ("home", "/office?tab=home"),
                        ("banners", "/office?tab=home&part=clubs"), ("categories", "/office?tab=categories"), ("clicks", "/office?tab=clicks")]:
        page.goto(f"{BASE}{path}")
        page.locator("main h1").wait_for()
        wide = page.evaluate("document.documentElement.scrollWidth")
        check(f"Office {name_} screen fits a phone", wide <= 390, f"{wide}px")
        shot(f"20-phone-{name_}")
    page.set_viewport_size({"width": 1280, "height": 900})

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
