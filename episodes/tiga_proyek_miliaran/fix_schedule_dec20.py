#!/usr/bin/env python3
import asyncio, re
from pathlib import Path
from patchright.async_api import async_playwright

COOKIE = r"C:\Users\WINDOWS 11\Downloads\Praktikum Database\social-auto-upload\cookies\youtube_creator.json"
OUT = Path(__file__).resolve().parent / "out"
EDIT_URL = "https://studio.youtube.com/video/bewXadnet6A/edit"


def is_dec_20(s: str) -> bool:
    return bool(re.search(r"(dec|des)\s+20,?\s+2026|20\s+(dec|des)\s+2026", s.lower()))


async def main() -> None:
    async with async_playwright() as pw:
        b = await pw.chromium.launch(headless=False, channel="chrome")
        ctx = await b.new_context(storage_state=COOKIE, viewport={"width": 1366, "height": 900})
        page = await ctx.new_page()
        page.set_default_timeout(30000)
        await page.goto(EDIT_URL, wait_until="domcontentloaded")
        await page.wait_for_timeout(4500)

        vis = page.locator("ytcp-video-metadata-visibility").first
        await vis.scroll_into_view_if_needed()
        await vis.click()
        await page.wait_for_timeout(1500)

        dp = page.locator("#datepicker-trigger").first
        cur_d = (await dp.inner_text()).strip()
        time_inp = page.locator("#time-of-day-container input, ytcp-visibility-scheduler input").first
        cur_t = (await time_inp.input_value()).strip() if await time_inp.count() else ""
        print(f"BEFORE_FIX: date={cur_d!r} time={cur_t!r}", flush=True)

        if not is_dec_20(cur_d):
            await dp.click()
            await page.wait_for_timeout(1000)
            # Try clicking calendar day 20 directly first, OR input strictly inside ytcp-date-picker!
            day_el = page.locator("ytcp-date-picker span.calendar-day:text-is('20')").first
            if await day_el.count() and await day_el.is_visible():
                await day_el.click()
                await page.wait_for_timeout(900)
            else:
                inp = page.locator("ytcp-date-picker input").first
                if await inp.count() and await inp.is_visible():
                    await inp.click()
                    await page.keyboard.press("Control+A")
                    await inp.fill("Dec 20, 2026")
                    await page.keyboard.press("Enter")
                    await page.wait_for_timeout(900)
            new_d = (await dp.inner_text()).strip()
            print(f"AFTER_DATE_SET: date={new_d!r}", flush=True)
            cur_d = new_d

        # Ensure time is 7:30 PM / 19:30
        cur_t = (await time_inp.input_value()).strip() if await time_inp.count() else ""
        if "7:30" not in cur_t and "19:30" not in cur_t:
            await time_inp.click()
            await page.wait_for_timeout(700)
            opt = page.locator("tp-yt-paper-item:has-text('7:30 PM'), tp-yt-paper-item:has-text('19:30')").first
            if await opt.count() and await opt.is_visible():
                await opt.click()
            else:
                await page.keyboard.press("Control+A")
                await time_inp.fill("19:30")
                await page.keyboard.press("Enter")
            await page.wait_for_timeout(700)
            cur_t = (await time_inp.input_value()).strip()

        # Verify timezone label & popup text
        sched_txt = (await page.locator("ytcp-visibility-scheduler").first.inner_text()).strip()
        print(f"SCHED_PANEL: {sched_txt!r} | cur_d={cur_d!r} | cur_t={cur_t!r}", flush=True)
        await page.screenshot(path=str(OUT / "yt_fixed_schedule_popup.png"))

        if not is_dec_20(cur_d) or ("7:30" not in cur_t and "19:30" not in cur_t):
            print("ABORT_FIX: target date/time not matched!", flush=True)
            await b.close()
            raise SystemExit(2)

        # Click Done in popup, then Save on edit page
        done = page.locator("ytcp-video-visibility-select #save-button, #save-button, button:has-text('Done')").first
        if await done.count() and await done.is_visible():
            await done.click()
            await page.wait_for_timeout(1200)

        save_btn = page.locator("#save button, ytcp-button#save").first
        if await save_btn.count() and await save_btn.is_visible():
            is_dis = await save_btn.is_disabled()
            print(f"SAVE_BTN_VISIBLE disabled={is_dis}", flush=True)
            if not is_dis:
                await save_btn.click()
                await page.wait_for_timeout(4500)

        # Reload & verify from YouTube's servers!
        await page.reload(wait_until="domcontentloaded")
        await page.wait_for_timeout(4500)
        vis2 = page.locator("ytcp-video-metadata-visibility").first
        await vis2.scroll_into_view_if_needed()
        vis2_txt = (await vis2.inner_text()).strip()
        await vis2.click()
        await page.wait_for_timeout(1500)
        dp2 = page.locator("#datepicker-trigger").first
        t2 = page.locator("#time-of-day-container input, ytcp-visibility-scheduler input").first
        print("SERVER_VERIFIED_VIS:", repr(vis2_txt), flush=True)
        print("SERVER_VERIFIED_DATE:", repr((await dp2.inner_text()).strip()), flush=True)
        print("SERVER_VERIFIED_TIME:", repr((await t2.input_value()).strip()), flush=True)
        # Also verify thumbnail presence on edit page
        has_custom_thumb = await page.locator("ytcp-video-thumbnail-editor img").count()
        print("SERVER_THUMB_IMGS:", has_custom_thumb, flush=True)
        await page.screenshot(path=str(OUT / "yt_server_verified_dec20.png"))
        await b.close()


if __name__ == "__main__":
    asyncio.run(main())
