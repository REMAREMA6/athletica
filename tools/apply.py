p='frontend/tests/office_test.py'
s=open(p).read()
block=r'''    # --- everything else the office can change, each one looked for on the store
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

'''
a=s.index('    page.goto(f"{BASE}/office")\n    page.goto(f"{BASE}/office")\n    page.click("text=Sign out")')
s=s[:a]+block+s[a:].replace('    page.goto(f"{BASE}/office")\n','',1)
open(p,'w').write(s)
