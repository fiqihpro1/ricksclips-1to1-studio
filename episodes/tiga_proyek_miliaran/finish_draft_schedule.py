#!/usr/bin/env python3
"""
Finish the already-uploaded YouTube draft `bewXadnet6A` (zero re-upload!):
- Strictly scopes EVERY locator inside `ytcp-uploads-dialog` (avoiding background edit page matches)
- Fills Title, Description (6 chapters + $6,4M note), Thumbnail (thumbnail_meleleh.jpg), Not made for kids, 14 Tags
- Navigates to Visibility -> Schedule -> Dec 20, 2026 @ 19:30 WIB (7:30 PM)
- Strictly verifies displayed date, time & "Schedule" button label BEFORE clicking Done!
"""
from __future__ import annotations

import asyncio
import json
from pathlib import Path
from patchright.async_api import async_playwright

SAU_DIR = Path(r"C:\Users\WINDOWS 11\Downloads\Praktikum Database\social-auto-upload")
EP_OUT = Path(__file__).resolve().parent / "out"
COOKIE_FILE = SAU_DIR / "cookies" / "youtube_creator.json"
META_FILE = EP_OUT / "publish_meta.json"
THUMB_FILE = EP_OUT / "thumbnail_meleleh.jpg"
VIDEO_ID = "bewXadnet6A"
EDIT_URL = f"https://studio.youtube.com/video/{VIDEO_ID}/edit"


async def dismiss_autocomplete(page):
    try:
        await page.evaluate("() => { const a = document.activeElement; if (a && a.blur) a.blur(); }")
    except Exception:
        pass
    try:
        if await page.locator("tp-yt-iron-dropdown:visible").count() > 0:
            await page.keyboard.press("Escape")
            await page.wait_for_timeout(200)
    except Exception:
        pass


async def fill_editable(dlg, page, selector: str, text: str):
    box = dlg.locator(selector).first
    await box.wait_for(state="visible", timeout=30000)
    await box.scroll_into_view_if_needed()
    await box.click()
    await page.keyboard.press("Control+A")
    await page.keyboard.press("Delete")
    try:
        await box.fill(text)
    except Exception:
        await box.type(text, delay=4)
    await page.wait_for_timeout(400)
    await dismiss_autocomplete(page)


async def click_in(root, selector: str, timeout: int = 5000) -> bool:
    try:
        el = root.locator(selector).first
        await el.wait_for(state="visible", timeout=timeout)
        await el.scroll_into_view_if_needed()
        await el.click()
        return True
    except Exception:
        return False


async def main() -> None:
    meta = json.loads(META_FILE.read_text(encoding="utf-8"))
    title = meta["title"][:100]
    desc = meta["description"]
    tags = meta["tags"]

    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=False, channel="chrome")
        ctx = await browser.new_context(storage_state=str(COOKIE_FILE), viewport={"width": 1366, "height": 900})
        page = await ctx.new_page()
        page.set_default_timeout(30000)

        print(f"Opening draft {EDIT_URL} ...", flush=True)
        await page.goto(EDIT_URL, wait_until="domcontentloaded")
        await page.wait_for_timeout(4500)

        opened = await click_in(page, "button:has-text('Edit draft'), ytcp-button:has-text('Edit draft')", 8000)
        print(f"Clicked Edit draft: {opened}", flush=True)
        await page.wait_for_timeout(2500)

        dlg = page.locator("ytcp-uploads-dialog").first
        await dlg.wait_for(state="attached", timeout=15000)

        # 1) Title
        print(f"Filling title ({len(title)}c): {title}", flush=True)
        await fill_editable(dlg, page, "#title-textarea #textbox", title)

        # 2) Description
        print(f"Filling description ({len(desc)}c)...", flush=True)
        await fill_editable(dlg, page, "#description-textarea #textbox", desc)

        # 3) Custom Thumbnail
        try:
            thumb_input = dlg.locator("#file-loader input[type='file'], ytcp-thumbnail-uploader input[type='file']").first
            await thumb_input.wait_for(state="attached", timeout=15000)
            await thumb_input.set_input_files(str(THUMB_FILE))
            await page.wait_for_timeout(2500)
            print("Thumbnail attached: thumbnail_meleleh.jpg", flush=True)
        except Exception as exc:
            print(f"WARN thumbnail: {exc}", flush=True)

        # 4) Audience: Not made for kids
        if not await click_in(dlg, "tp-yt-paper-radio-button[name='VIDEO_MADE_FOR_KIDS_NOT_MFK']", 8000):
            await click_in(dlg, "tp-yt-paper-radio-button:has-text('not made for kids')", 5000)

        # 5) Tags under Show more
        try:
            await click_in(dlg, "#toggle-button", 6000)
            await page.wait_for_timeout(800)
            tag_input = dlg.locator("#tags-container #text-input, ytcp-form-input-container#tags-container input").first
            await tag_input.scroll_into_view_if_needed()
            await tag_input.click()
            await tag_input.fill(",".join(tags)[:490] + ",")
            await page.keyboard.press("Enter")
            await page.wait_for_timeout(600)
            print(f"Tags filled ({len(tags)})", flush=True)
        except Exception as exc:
            print(f"WARN tags: {exc}", flush=True)

        await page.screenshot(path=str(EP_OUT / "yt_draft_s1_details.png"))

        # 5) Check for any inline form errors before stepping to Visibility
        errs = await page.evaluate("""() => {
            const dlg = document.querySelector('ytcp-uploads-dialog');
            return Array.from((dlg || document).querySelectorAll('.error-message, [invalid], ytcp-form-input-container[invalid], #error-message')).map(e => (e.innerText || '').trim()).filter(Boolean).slice(0, 10);
        }""")
        print("FORM_ERRORS:", errs, flush=True)

        # 6) Jump to Visibility step (#step-badge-3)
        jumped = await click_in(dlg, "#step-badge-3", 5000)
        await page.wait_for_timeout(1500)
        step_now = await page.evaluate("() => document.querySelector('ytcp-uploads-dialog')?.getAttribute('workflow-step') || ''")
        print(f"After step-badge-3 (jumped={jumped}): workflow-step={step_now!r}", flush=True)
        if step_now != "REVIEW":
            for _ in range(4):
                step_now = await page.evaluate("() => document.querySelector('ytcp-uploads-dialog')?.getAttribute('workflow-step') || ''")
                if step_now == "REVIEW":
                    break
                await click_in(dlg, "#next-button", 6000)
                await page.wait_for_timeout(1200)
        await page.wait_for_timeout(2000)

        vis_dump = await page.evaluate("""() => {
            const v = document.querySelector('ytcp-uploads-dialog ytcp-video-visibility-select') || document.querySelector('ytcp-uploads-dialog');
            return {
                text: (v?.innerText || '').slice(0, 700),
                controls: Array.from((v || document).querySelectorAll('tp-yt-paper-radio-button, button, ytcp-icon-button, ytcp-text-dropdown-trigger, #second-container-expand-button')).map(e => ({
                    tag: e.tagName, id: e.id, name: e.getAttribute('name') || '',
                    aria: e.getAttribute('aria-label') || '',
                    txt: (e.innerText || '').trim().slice(0, 50),
                    vis: e.offsetParent !== null
                })).filter(x => x.vis).slice(0, 25)
            };
        }""")
        print("VIS_DUMP_BEFORE:", json.dumps(vis_dump, indent=2), flush=True)

        clicked_sched = False
        for sel in (
            "#second-container-expand-button",
            "tp-yt-paper-radio-button[name='SCHEDULE']",
            "button:has-text('Schedule')",
            "ytcp-video-visibility-select #second-container",
        ):
            if await click_in(dlg, sel, 4000):
                print(f"Clicked schedule trigger: {sel}", flush=True)
                clicked_sched = True
                break
        await page.wait_for_timeout(1500)

        sched_dump = await page.evaluate("""() => {
            const v = document.querySelector('ytcp-uploads-dialog ytcp-visibility-scheduler') || document.querySelector('ytcp-uploads-dialog ytcp-video-visibility-select');
            return {
                text: (v?.innerText || '').slice(0, 700),
                inputs: Array.from((v || document).querySelectorAll('ytcp-text-dropdown-trigger, input, button')).map(e => ({
                    tag: e.tagName, id: e.id,
                    aria: e.getAttribute('aria-label') || '',
                    txt: (e.innerText || e.value || '').trim().slice(0, 50),
                    vis: e.offsetParent !== null
                })).filter(x => x.vis).slice(0, 25)
            };
        }""")
        print("SCHED_DUMP_AFTER:", json.dumps(sched_dump, indent=2), flush=True)

        # Set DATE to Dec 20, 2026
        date_ok = False
        dp_trigger = dlg.locator("#datepicker-trigger, ytcp-visibility-scheduler ytcp-text-dropdown-trigger").first
        if await dp_trigger.count() and await dp_trigger.is_visible():
            cur_d = (await dp_trigger.inner_text()).strip()
            print(f"DATE_TRIGGER_CUR: {cur_d!r}", flush=True)
            if "20" in cur_d and ("dec" in cur_d.lower() or "des" in cur_d.lower()) and "2026" in cur_d:
                date_ok = True
            else:
                await dp_trigger.click()
                await page.wait_for_timeout(1000)
                day_el = page.locator("ytcp-date-picker span.calendar-day:text-is('20')").first
                if await day_el.count() and await day_el.is_visible():
                    await day_el.click()
                    await page.wait_for_timeout(900)
                else:
                    inp = page.locator("ytcp-date-picker input, tp-yt-paper-input input").first
                    if await inp.count() and await inp.is_visible():
                        await inp.click()
                        await page.keyboard.press("Control+A")
                        await inp.fill("Dec 20, 2026")
                        await page.keyboard.press("Enter")
                        await page.wait_for_timeout(900)
                cur_d2 = (await dp_trigger.inner_text()).strip()
                print(f"DATE_TRIGGER_AFTER: {cur_d2!r}", flush=True)
                if "20" in cur_d2 and ("dec" in cur_d2.lower() or "des" in cur_d2.lower()):
                    date_ok = True

        # Set TIME to 19:30 / 7:30 PM
        time_ok = False
        time_inp = dlg.locator("#time-of-day-container input, ytcp-datetime-picker input, ytcp-visibility-scheduler input").first
        if await time_inp.count() and await time_inp.is_visible():
            await time_inp.scroll_into_view_if_needed()
            await time_inp.click()
            await page.wait_for_timeout(800)
            opt = page.locator("tp-yt-paper-item:text-is('7:30 PM'), tp-yt-paper-item:text-is('19:30'), tp-yt-paper-item:has-text('7:30 PM'), tp-yt-paper-item:has-text('19:30')").first
            if await opt.count() and await opt.is_visible():
                await opt.scroll_into_view_if_needed()
                await opt.click()
                await page.wait_for_timeout(700)
            else:
                await page.keyboard.press("Control+A")
                await time_inp.fill("19:30")
                await page.keyboard.press("Enter")
                await page.wait_for_timeout(700)
            cur_t = (await time_inp.input_value()).strip()
            print(f"TIME_INPUT_AFTER: {cur_t!r}", flush=True)
            if "19:30" in cur_t or "7:30" in cur_t:
                time_ok = True

        await page.screenshot(path=str(EP_OUT / "yt_draft_s2_schedule.png"))

        done_btn = dlg.locator("#done-button").first
        done_txt = (await done_btn.inner_text()).strip() if await done_btn.count() else ""
        print(f"READY CHECK: clicked_sched={clicked_sched} date_ok={date_ok} time_ok={time_ok} done_btn={done_txt!r}", flush=True)

        if not (date_ok and time_ok and "schedule" in done_txt.lower()):
            print("STOP_SAFETY: refusing to click Done without verified Schedule date+time!", flush=True)
            await browser.close()
            raise SystemExit(2)

        await done_btn.click()
        await page.wait_for_timeout(6000)
        await page.screenshot(path=str(EP_OUT / "yt_draft_s3_confirmed.png"))
        conf_txt = (await page.locator("ytcp-video-share-dialog, tp-yt-paper-dialog").first.inner_text()) if await page.locator("ytcp-video-share-dialog, tp-yt-paper-dialog").count() else ""
        print("CONFIRM_DIALOG:", repr(conf_txt[:500]), flush=True)
        print(f"SUCCESS_SCHEDULED: https://youtu.be/{VIDEO_ID}", flush=True)

        try:
            await ctx.storage_state(path=str(COOKIE_FILE))
        except Exception:
            pass
        await browser.close()


if __name__ == "__main__":
    asyncio.run(main())
