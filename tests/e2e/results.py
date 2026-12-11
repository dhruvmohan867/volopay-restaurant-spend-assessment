# Phase 4 browser checks: results screen, rubric screen. Run after a build:  python3 tests/e2e/results.py
# Set RSRA_URL to use an already-running server; otherwise `vite preview` is started.
import os, subprocess, time, pathlib
from playwright.sync_api import sync_playwright, expect
root = pathlib.Path(__file__).resolve().parents[2]
URL = os.environ.get("RSRA_URL")
server = None if URL else subprocess.Popen(["node_modules/.bin/vite","preview","--port","4173","--strictPort"], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
URL = URL or "http://localhost:4173/"
SHOTS = os.environ.get("RSRA_SHOTS")

def journey(pg, code, ownership="Yes, for all", confirm_mixed=False):
    """Answer Q1..Q10. code: 0/1/2 = level, u = unsure, n = does not apply (confirmed), b = leave blank."""
    btn = lambda n: pg.get_by_role("button", name=n, exact=True)
    btn("Start assessment").click()
    pg.get_by_role("group", name="Does your Indian entity").get_by_label(ownership).check()
    if confirm_mixed: pg.get_by_role("checkbox").check()
    btn("Continue").click()
    for i, ch in enumerate(code, start=1):
        expect(pg.get_by_text(f"Question {i} of 10", exact=True)).to_be_visible()
        radios = pg.get_by_role("radio")
        if ch in "012": radios.nth(int(ch)).check()
        elif ch == "u": radios.nth(3).check()
        elif ch == "n": radios.nth(4).check(); pg.get_by_role("checkbox").check()
        btn("Finish" if i == 10 else "Next").click()
    expect(pg.locator("h1")).to_have_text("Your readiness result")

def run(b, w, h):
    pg = b.new_page(viewport={"width": w, "height": h}); pg.set_default_timeout(5000)
    errors, requests = [], []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.on("console", lambda m: m.type == "error" and errors.append(m.text))
    btn = lambda n: pg.get_by_role("button", name=n, exact=True)
    text = lambda: pg.locator("main").inner_text()
    def fits(): assert not pg.evaluate("document.documentElement.scrollWidth > innerWidth"), f"horizontal overflow at {w}"
    pg.on("request", lambda r: requests.append((r.url, r.resource_type)))
    pg.goto(URL, wait_until="networkidle")
    sec = lambda name: pg.locator(f'section[aria-labelledby="{name}"]')  # the heading carries the id, not the section
    def shot(name):
        if SHOTS: pg.screenshot(path=f"{SHOTS}/{name}-{w}.png", full_page=True)

    # A. all strong -> complete 100%, maintenance check, no product section
    journey(pg, "2222222222"); t = text()
    expect(pg.locator("h1")).to_be_focused(); fits()
    assert "20 / 20 points (100%)" in t and "Self-reported control coverage" in t, t
    assert "10 of 10 applicable questions answered." in t
    assert "No gaps were found in your answers. Check one recent transaction against the opening checklist." in t
    assert "Where Volopay might fit" not in t and "What finance should verify" not in t
    assert pg.locator(".finding").count() == 10 and pg.locator(".group").count() == 5
    shot("A-complete")

    # B. Q1, Q3, Q8 zero -> 14/20, Q3 then Q8 then Q1, three cards, two priority notes
    pg.reload(); journey(pg, "0202222022"); t = text(); fits()
    assert "14 / 20 points (70%)" in t, t
    assert pg.locator(".action h3").all_inner_texts() == ["Approvals", "Supplier payments", "Outlet purchases"]
    assert pg.locator(".priority").count() == 2
    assert pg.locator(".card h3").all_inner_texts() == ["Approval policies", "Bill Pay", "India corporate card controls"]
    assert pg.locator(".card a").count() >= 3
    for a in pg.locator(".card a").all(): assert a.get_attribute("rel") == "noopener noreferrer" and a.get_attribute("target") == "_blank"
    assert "Suggested owner" in t and "What you reported" in t and "What to change" in t
    assert "Where Volopay might fit" in t and "not a recommendation to buy" in t
    shot("B-actions")

    # C. provisional range, scenario 3
    pg.reload(); journey(pg, "1n11u12222"); t = text(); fits()
    assert "12–14 / 18 points (67–78%)" in t and "Provisional control coverage" in t, t
    assert "not a statistical confidence interval" in t
    assert "8 of 9 applicable questions answered. 1 question excluded as not applicable." in t
    assert "Employee reimbursements (Q5)" in sec("r-verify").inner_text()
    assert "Excluded: does not apply" in t and "Unknown: marked unsure" in t
    shot("C-provisional")

    # D. too many unknowns with confirmed ownership: no figure, but actions and verification remain
    pg.reload(); journey(pg, "0u22uu2222"); t = text(); fits()
    assert "Overall score withheld" in t and "More than two answers are unknown" in t
    box = sec("r-score").inner_text()
    assert "Overall score withheld" in box and "points" not in box and "%" not in box and "/" not in box, box
    assert pg.locator(".action").count() == 1 and sec("r-verify").locator("li").count() == 3
    shot("D-suppressed-unknowns")

    # E. ownership unsure and mixed-unconfirmed: everything withheld except provisional findings
    for own, confirm in [("I’m unsure", False), ("Mixed network", False)]:
        pg.reload(); journey(pg, "2222222222", own, confirm); t = text(); fits()
        assert "Overall score withheld" in t and "Confirm ownership first" in t and "Scope not confirmed" in t
        assert sec("r-actions").count() == 0 and sec("r-fit").count() == 0 and pg.locator(".card").count() == 0 and pg.locator(".action").count() == 0
        assert "Provisional observations by question group" in t and pg.locator(".finding").count() == 10
        assert "20 / 20" not in t and "100%" not in t
    shot("E-ownership")

    # F. mixed network, confirmed: complete result, scope text names franchise exclusion
    pg.reload(); journey(pg, "2222222222", "Mixed network", True); t = text()
    assert "20 / 20 points (100%)" in t and "franchise outlets excluded" in t

    # G. rubric from results: all 30 anchors, confirmations, sources; Back keeps the result
    pg.reload(); journey(pg, "0u22uu2222")
    btn("View scoring rubric").click(); expect(pg.locator("h1")).to_have_text("Scoring rubric and sources"); expect(pg.locator("h1")).to_be_focused(); fits()
    assert pg.locator("dt").count() == 30 and pg.locator("dd").count() == 30
    t = text()
    assert "I confirm that employees do not initiate any card, cash or UPI purchases for work at the outlets in scope." in t
    assert "I confirm that employees do not make work-related purchases with personal money that are later submitted for reimbursement at the outlets in scope." in t
    assert "No standard rules" in t and "Finance reviews all in-scope methods by outlet during the month using a repeatable report" in t
    assert pg.locator("main a").count() >= 10
    shot("G-rubric")
    btn("Back").click(); expect(pg.locator("h1")).to_have_text("Your readiness result"); assert "Overall score withheld" in text()

    # H. Edit answers recomputes; Change scope with no change keeps answers; rubric from intro
    btn("Edit answers").click(); expect(pg.get_by_text("Question 1 of 10", exact=True)).to_be_visible()
    pg.get_by_role("radio").nth(2).check()
    for i in range(1, 11): btn("Finish" if i == 10 else "Next").click()
    t = text(); assert "Overall score withheld" in t and pg.locator(".action").count() == 0, t  # Q1 fixed, only unknowns remain
    btn("Change scope").click(); expect(pg.locator("h1")).to_have_text("Choose what to assess"); btn("Continue").click()
    expect(pg.get_by_text("Question 1 of 10", exact=True)).to_be_visible(); expect(pg.get_by_role("radio").nth(2)).to_be_checked()
    pg.reload(); btn("View scoring rubric").click(); expect(pg.locator("h1")).to_have_text("Scoring rubric and sources"); btn("Back").click()
    expect(btn("Start assessment")).to_be_visible()

    # I. keyboard: results buttons reachable and operable
    pg.reload(); journey(pg, "2222222222")
    pg.keyboard.press("Tab"); expect(btn("Edit answers")).to_be_focused()
    pg.keyboard.press("Tab"); expect(btn("Change scope")).to_be_focused()
    pg.keyboard.press("Tab"); expect(btn("View scoring rubric")).to_be_focused(); pg.keyboard.press("Enter")
    expect(pg.locator("h1")).to_have_text("Scoring rubric and sources")

    stored = pg.evaluate("[localStorage.length, sessionStorage.length, document.cookie]")
    assert stored == [0, 0, ""], stored
    # Reloads re-fetch the app's own files from the same origin. Nothing else may be requested:
    # no other origin (links are never followed) and no fetch/XHR/beacon/websocket traffic.
    origin = URL.split("/", 3)[0] + "//" + URL.split("/", 3)[2]
    stray = [r for r in requests if not r[0].startswith(origin) or r[1] in ("fetch", "xhr", "websocket", "ping", "eventsource")]
    assert stray == [], stray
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
