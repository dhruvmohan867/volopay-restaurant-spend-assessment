# Run after `npm run build`:  python3 tests/e2e/screens.py   (needs Python Playwright + Chromium)
import os, subprocess, time, pathlib
from playwright.sync_api import sync_playwright, expect
root = pathlib.Path(__file__).resolve().parents[2]
# RSRA_URL lets you point at an already-running server; otherwise start `vite preview`.
URL = os.environ.get("RSRA_URL")
server = None if URL else subprocess.Popen(["node_modules/.bin/vite","preview","--port","4173","--strictPort"], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
URL = URL or "http://localhost:4173/"

def run(b, w, h):
    pg = b.new_page(viewport={"width": w, "height": h}); pg.set_default_timeout(5000)
    errors, requests = [], []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.on("console", lambda m: m.type == "error" and errors.append(m.text))
    pg.goto(URL, wait_until="networkidle"); pg.on("request", lambda r: requests.append(r.url))
    btn = lambda n: pg.get_by_role("button", name=n, exact=True)
    h1 = pg.locator("h1")
    def fits(): assert not pg.evaluate("document.documentElement.scrollWidth > innerWidth"), "horizontal overflow"
    def at(n): expect(pg.get_by_text(f"Question {n} of 10", exact=True)).to_be_visible(); expect(h1).to_be_focused(); fits()
    own = lambda label: pg.get_by_role("group", name="Does your Indian entity").get_by_label(label).check()

    fits(); btn("Start assessment").click(); fits()
    btn("Continue").click(); expect(pg.get_by_role("alert")).to_be_visible()
    own("Mixed network"); expect(pg.get_by_role("checkbox")).not_to_be_checked(); fits()
    pg.get_by_role("checkbox").check(); own("Yes, for all"); own("Mixed network"); expect(pg.get_by_role("checkbox")).not_to_be_checked()
    own("Yes, for all"); btn("Continue").click()

    first = "No standard rules"
    for n in range(1, 11):
        at(n)
        expect(pg.get_by_text("past 30 days")).to_be_visible()
        expect(pg.get_by_label("I’m unsure")).to_have_count(1)
        expect(pg.get_by_label("Doesn’t apply")).to_have_count(1 if n in (2, 5) else 0)
        expect(pg.get_by_role("radio")).to_have_count(5 if n in (2, 5) else 4)
        if n == 1: pg.get_by_label(first).check()
        if n in (2, 5):
            pg.get_by_label("Doesn’t apply").check(); expect(pg.get_by_role("checkbox")).not_to_be_checked()
            btn("Next").click(); expect(pg.get_by_role("alert")).to_be_visible(); expect(pg.get_by_role("checkbox")).to_be_focused()
            fits(); pg.get_by_role("checkbox").check()
        selected = n in (1, 2, 5)
        btn("Skip question" if not selected else ("Finish" if n == 10 else "Next")).click()
    expect(h1).to_have_text("Your readiness result"); expect(h1).to_be_focused(); fits()
    btn("Edit answers").click(); at(1); expect(pg.get_by_label(first)).to_be_checked()
    btn("Next").click(); expect(pg.get_by_label("Doesn’t apply")).to_be_checked(); expect(pg.get_by_role("checkbox")).to_be_checked()

    # context-only change keeps answers without asking
    btn("Change scope").click(); pg.get_by_label("20–250").check(); btn("Continue").click()
    expect(pg.get_by_label("Doesn’t apply")).to_be_checked()
    # ownership change asks; keep, then clear
    btn("Change scope").click(); pg.get_by_label("251–600").check(); own("No"); btn("Continue").click(); expect(h1).to_have_text("Clear your answers?"); fits()
    btn("Keep my previous choice").click(); expect(pg.get_by_label("Yes, for all")).to_be_checked(); expect(pg.get_by_label("251–600")).to_be_checked()
    own("No"); btn("Continue").click(); btn("Clear answers and continue").click(); at(1)
    expect(pg.get_by_label(first)).not_to_be_checked()

    stored = pg.evaluate("[localStorage.length, sessionStorage.length, document.cookie]")
    assert stored == [0, 0, ""], stored
    assert requests == [], requests
    pg.reload(); expect(btn("Start assessment")).to_be_visible()

    # keyboard only
    pg.keyboard.press("Tab"); expect(btn("Start assessment")).to_be_focused(); pg.keyboard.press("Enter")
    pg.keyboard.press("Tab")
    pg.keyboard.press("Space"); expect(pg.get_by_label("Yes, for all")).to_be_checked(); pg.keyboard.press("Enter"); at(1)
    pg.keyboard.press("Tab"); pg.keyboard.press("Space"); pg.keyboard.press("ArrowDown")
    expect(pg.get_by_label("Rules exist but")).to_be_checked(); pg.keyboard.press("Enter"); at(2)
    assert errors == [], errors
    print(f"PASS {w}x{h}"); pg.close()

try:
    if server: time.sleep(3)
    with sync_playwright() as p:
        b = p.chromium.launch()
        for size in [(320, 640), (375, 700), (1280, 800)]: run(b, *size)
        b.close()
finally:
    if server: server.terminate()
