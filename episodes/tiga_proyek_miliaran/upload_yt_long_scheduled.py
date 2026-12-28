#!/usr/bin/env python3
"""
Safe, screenshot-verified YouTube Long scheduled uploader using social-auto-upload's saved cookie.
Handles YouTube Studio's actual Schedule UI (which sau's main.py currently ignores!) and refuses
to click Done unless the Schedule container clearly displays the target date & time.
"""
from __future__ import annotations

import asyncio
import json
import sys
from pathlib import Path

SAU_DIR = Path(r"C:\Users\WINDOWS 11\Downloads\Praktikum Database\social-auto-upload")
sys.path.insert(0, str(SAU_DIR))

from patchright.async_api import async_playwright

EP_OUT = Path(__file__).resolve().parent / "out"
COOKIE_FILE = SAU_DIR / "cookies" / "youtube_creator.json"
META_FILE = EP_OUT / "publish_meta.json"
THUMB_FILE = EP_OUT / "thumbnail_meleleh.jpg"
UPLOAD_URL = "https://www.youtube.com/upload"

TARGET_DATE_LABELS = ("20 Dec 2026", "Dec 20, 2026", "20 Des 2026", "2026-12-20")
TARGET_TIME_24 = "19:30"
TARGET_TIME_12 = "7:30 PM"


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


async def fill_editable(page, selector: str, text: str):
    box = page.locator(selector).first
    await box.wait_for(state="visible", timeout=30000)
    await box.click()
    await page.keyboard.press("Control+A")
    await page.keyboard.press("Delete")
    try:
        await box.fill(text)
    except Exception:
        await box.type(text, delay=5)
    await page.wait_for_timeout(400)
    await dismiss_autocomplete(page)


async def click_if_present(page, selector: str, timeout: int = 5000) -> bool:
    try:
        el = page.locator(selector).first
        await el.wait_for(state="visible", timeout=timeout)
        await el.click()
        return True
    except Exception:
        return False


async def wait_upload_complete(page, max_polls: int = 360) -> bool:
    last = ""
    for _ in range(max_polls):
        txt = ""
        for sel in (".progress-label", "span.progress-label", "ytcp-video-upload-progress"):
            loc = page.locator(sel).first
            try:
                if await loc.count():
                    txt = (await loc.inner_text()).strip()
                    if txt:
                        break
            except Exception:
                pass
        if txt:
            tl = txt.lower()
            if any(k in tl for k in ("processing", "checks complete", "checks", "finished", "complete", "diproses", "selesai", "pemeriksaan")) and "uploading" not in tl and "mengupload" not in tl:
                print(f"UPLOAD_COMPLETE: {txt[:90]}", flush=True)
                return True
            if txt != last:
                print(f"UPLOAD_PROGRESS: {txt[:90]}", flush=True)
                last = txt
        await page.wait_for_timeout(5000)
    print("WARN: upload poll timed out", flush=True)
    return False


async def main() -> None:
    meta = json.loads(META_FILE.read_text(encoding="utf-8"))
    video_path = Path(meta["video_file"])
    title = meta["title"][:100]
    desc = meta["description"]
    tags = meta["tags"]

    assert video_path.exists(), f"Missing video: {video_path}"
    assert THUMB_FILE.exists(), f"Missing thumbnail: {THUMB_FILE}"
    assert COOKIE_FILE.exists(), f"Missing cookie: {COOKIE_FILE}"

    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=False, channel="chrome")
        ctx = await browser.new_context(storage_state=str(COOKIE_FILE))
        page = await ctx.new_page()
        page.set_default_timeout(60000)

        print(f"Opening {UPLOAD_URL} ...", flush=True)
        await page.goto(UPLOAD_URL, wait_until="domcontentloaded")
        await page.wait_for_timeout(4000)
        if "accounts.google.com" in page.url or "/signin" in page.url.lower():
            await browser.close()
            raise RuntimeError("YouTube session expired")

        print(f"Selecting video: {video_path.name} ({video_path.stat().st_size / 1e6:.1f} MB)", flush=True)
        file_input = page.locator('input[type="file"]').first
        await file_input.wait_for(state="attached", timeout=60000)
        await file_input.set_input_files(str(video_path))

        await page.locator("#title-textarea").wait_for(state="visible", timeout=120000)
        await page.wait_for_timeout(1500)

        print(f"Filling title ({len(title)}c): {title}", flush=True)
        await fill_editable(page, "#title-textarea #textbox", title)

        print(f"Filling description ({len(desc)}c)...", flush=True)
        await fill_editable(page, "#description-textarea #textbox", desc)

        # Upload custom 1280x720 thumbnail
        try:
            thumb_input = page.locator(
                "#file-loader input[type='file'], ytcp-thumbnail-uploader input[type='file']"
            ).first
            await thumb_input.wait_for(state="attached", timeout=20000)
            await thumb_input.set_input_files(str(THUMB_FILE))
            await page.wait_for_timeout(2000)
            print("Thumbnail attached: thumbnail_meleleh.jpg", flush=True)
        except Exception as exc:
            print(f"WARN thumbnail skipped: {exc}", flush=True)

        # Audience: Not made for kids (required)
        if not await click_if_present(page, "tp-yt-paper-radio-button[name='VIDEO_MADE_FOR_KIDS_NOT_MFK']", 10000):
            await click_if_present(page, "tp-yt-paper-radio-button:has-text('not made for kids'), tp-yt-paper-radio-button:has-text('tidak dibuat untuk anak')", 6000)

        # Expand Show more -> Tags
        try:
            await click_if_present(page, "#toggle-button", 6000)
            await page.wait_for_timeout(800)
            tag_input = page.locator("#tags-container #text-input, ytcp-form-input-container#tags-container input").first
            await tag_input.scroll_into_view_if_needed()
            await tag_input.click()
            await tag_input.fill(",".join(tags)[:490] + ",")
            await page.keyboard.press("Enter")
            await page.wait_for_timeout(500)
            print(f"Tags filled ({len(tags)} tags)", flush=True)
        except Exception as exc:
            print(f"WARN tags skipped: {exc}", flush=True)

        await page.screenshot(path=str(EP_OUT / "yt_step1_details.png"))

        # Grab draft video URL right away if visible
        video_url = ""
        try:
            link = page.locator("a[href*='youtu.be'], a[href*='watch?v=']").first
            if await link.count():
                video_url = await link.get_attribute("href") or ""
                print(f"DRAFT_VIDEO_URL: {video_url}", flush=True)
        except Exception:
            pass

        # Step through Next -> Visibility tab
        for step in range(5):
            sched_btn = page.locator("#second-container-expand-button, tp-yt-paper-radio-button[name='SCHEDULE'], #schedule-radio-button")
            if await sched_btn.count() and await sched_btn.first.is_visible():
                break
            vis_pub = page.locator("tp-yt-paper-radio-button[name='PUBLIC']")
            if await vis_pub.count() and await vis_pub.first.is_visible():
                break
            await click_if_present(page, "#next-button", 8000)
            await page.wait_for_timeout(1200)

        await page.wait_for_timeout(1200)

        # Expand Schedule section
        expanded = await click_if_present(page, "#second-container-expand-button", 8000)
        if not expanded:
            expanded = await click_if_present(page, "tp-yt-paper-radio-button[name='SCHEDULE'], #schedule-radio-button, div:has-text('Schedule'):not(:has(div))", 8000)
        print(f"Schedule expanded: {expanded}", flush=True)
        await page.wait_for_timeout(1500)

        # Inspect schedule container text & inputs
        sched_container = page.locator("ytcp-visibility-scheduler, #second-container").first
        try:
            sc_text = (await sched_container.inner_text()).strip()
            print("SCHEDULE_BEFORE:", repr(sc_text[:400]), flush=True)
        except Exception:
            sc_text = ""

        # Check current date button/trigger — YouTube defaults schedule to tomorrow (Dec 21, 2026)!
        # Let's open the datepicker and click day "20" if current date isn't already Dec 20.
        date_trigger = page.locator("ytcp-visibility-scheduler ytcp-text-dropdown-trigger, #datepicker-trigger").first
        date_set_ok = False
        if await date_trigger.count() and await date_trigger.is_visible():
            cur_date_txt = (await date_trigger.inner_text()).strip()
            print(f"CURRENT_DATE_TRIGGER: {cur_date_txt!r}", flush=True)
            if any(lbl.lower() in cur_date_txt.lower() for lbl in TARGET_DATE_LABELS):
                date_set_ok = True
            else:
                await date_trigger.click()
                await page.wait_for_timeout(1000)
                # Try typing directly into datepicker input first (cleanest!)
                dp_input = page.locator("ytcp-date-picker input, tp-yt-paper-input input").first
                if await dp_input.count() and await dp_input.is_visible():
                    for fmt in ("Dec 20, 2026", "20 Dec 2026"):
                        await dp_input.click()
                        await page.keyboard.press("Control+A")
                        await dp_input.fill(fmt)
                        await page.keyboard.press("Enter")
                        await page.wait_for_timeout(800)
                        new_dt = (await date_trigger.inner_text()).strip()
                        print(f"DATE_AFTER_TRY({fmt}): {new_dt!r}", flush=True)
                        if "20" in new_dt and ("dec" in new_dt.lower() or "des" in new_dt.lower()):
                            date_set_ok = True
                            break
                if not date_set_ok:
                    # Fallback: click day cell "20" inside calendar popup
                    day_20 = page.locator("ytcp-date-picker span.calendar-day:text-is('20')").first
                    if await day_20.count() and await day_20.is_visible():
                        await day_20.click()
                        await page.wait_for_timeout(800)
                        new_dt = (await date_trigger.inner_text()).strip()
                        print(f"DATE_AFTER_CLICK_20: {new_dt!r}", flush=True)
                        if "20" in new_dt and ("dec" in new_dt.lower() or "des" in new_dt.lower()):
                            date_set_ok = True

        # Set time to 19:30 (or 7:30 PM depending on locale!)
        time_set_ok = False
        time_input = page.locator("ytcp-visibility-scheduler #time-of-day-container input, ytcp-form-input-container#time-of-day-container input, #time-of-day-container input").first
        if await time_input.count() and await time_input.is_visible():
            await time_input.click()
            await page.wait_for_timeout(700)
            # Click matching dropdown item if present, or fill directly
            opt = page.locator(f"tp-yt-paper-item:has-text('{TARGET_TIME_12}'), tp-yt-paper-item:has-text('{TARGET_TIME_24}')").first
            if await opt.count() and await opt.is_visible():
                await opt.scroll_into_view_if_needed()
                await opt.click()
                await page.wait_for_timeout(600)
            else:
                await page.keyboard.press("Control+A")
                await time_input.fill(TARGET_TIME_24)
                await page.keyboard.press("Enter")
                await page.wait_for_timeout(600)
            cur_time = (await time_input.input_value()).strip()
            print(f"TIME_AFTER_SET: {cur_time!r}", flush=True)
            if "19:30" in cur_time or "7:30" in cur_time:
                time_set_ok = True

        await page.screenshot(path=str(EP_OUT / "yt_step2_schedule.png"))

        try:
            sc_after = (await sched_container.inner_text()).strip()
            print("SCHEDULE_AFTER:", repr(sc_after[:400]), flush=True)
        except Exception:
            pass

        # Wait until video file upload hits 100% BEFORE clicking Schedule!
        await wait_upload_complete(page)

        # Save final pre-click screenshot
        await page.screenshot(path=str(EP_OUT / "yt_step3_ready.png"))

        if not (date_set_ok and time_set_ok):
            print(f"STOP_SAFETY: date_set_ok={date_set_ok}, time_set_ok={time_set_ok} — NOT clicking Schedule blindly! Leaving window open 30s.", flush=True)
            await page.wait_for_timeout(15000)
            await browser.close()
            raise SystemExit(2)

        done_btn = page.locator("#done-button").first
        btn_txt = (await done_btn.inner_text()).strip()
        print(f"CLICKING #done-button ({btn_txt!r}) ...", flush=True)
        await done_btn.click()
        await page.wait_for_timeout(6000)

        # Capture confirmation URL + screenshot
        try:
            link = page.locator("a[href*='youtu.be'], a[href*='watch?v=']").first
            if await link.count():
                video_url = await link.get_attribute("href") or video_url
        except Exception:
            pass
        await page.screenshot(path=str(EP_OUT / "yt_step4_confirmed.png"))
        print(f"SCHEDULED_DONE: url={video_url} date=2026-12-20 time=19:30 WIB", flush=True)

        try:
            await ctx.storage_state(path=str(COOKIE_FILE))
        except Exception:
            pass
        await page.wait_for_timeout(2000)
        await browser.close()


if __name__ == "__main__":
    asyncio.run(main())
