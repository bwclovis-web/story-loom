/**
 * Isolated keyboard check for story-time relation radios.
 * Uses Playwright CDP key input (trusted in-page), not DOM dispatchEvent.
 * Does not touch the working database.
 */
import { chromium } from "playwright";

const url =
  process.env.STORY_TIME_URL ??
  "http://127.0.0.1:2160/projects/prj_story_time_ui/records/rec_st_sc_unanchored";

function radioState(page) {
  return page.evaluate(() => {
    const radios = [...document.querySelectorAll('input[type=radio][name^="story-time-relation"]')];
    return {
      radios: radios.map((r) => ({
        id: r.id,
        name: r.name,
        value: r.value,
        checked: r.checked,
        disabled: r.disabled,
        formOwner: r.form ? r.form.className || r.form.id || "form" : null,
        labelFor: r.labels?.[0]?.htmlFor ?? null,
        labelText: (r.labels?.[0]?.textContent || "").trim().slice(0, 40),
      })),
      activeId: document.activeElement?.id || null,
      activeTag: document.activeElement?.tagName || null,
    };
  });
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const keyLog = [];

  await page.exposeFunction("__stPushKey", (entry) => {
    keyLog.push(entry);
  });
  await page.addInitScript(() => {
    window.addEventListener(
      "keydown",
      (e) => {
        if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(e.key)) return;
        window.__stPushKey?.({
          type: e.type,
          key: e.key,
          isTrusted: e.isTrusted,
          defaultPrevented: e.defaultPrevented,
          targetId: e.target?.id || null,
          value: e.target?.value || null,
        });
      },
      true,
    );
  });

  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto(url, { waitUntil: "domcontentloaded" });
  // Fresh sessions open Desk; Companion shows the At this point rail.
  await page.getByRole("radio", { name: /^Companion$/i }).click({ timeout: 15000 }).catch(() => {});
  await page.getByRole("button", { name: /^Tools$/i }).click({ timeout: 5000 }).catch(() => {});
  // Force-open even if layout chrome differs.
  await page.evaluate(() => {
    const el = document.querySelector(".story-time-rail input[type=radio]");
    el?.scrollIntoView({ block: "center", inline: "center" });
  });
  const probe = await page.evaluate(() => {
    const r = document.querySelector('input[name^="story-time-relation"]');
    if (!r) return { missing: true };
    const b = r.getBoundingClientRect();
    return {
      missing: false,
      disabled: r.disabled,
      rect: { x: b.x, y: b.y, w: b.width, h: b.height },
      companionChecked: !!document.querySelector('input[type=radio][value="companion"]:checked, [aria-checked="true"][value="companion"]'),
      aside: (() => {
        const a = document.querySelector(".write-context");
        if (!a) return null;
        const ab = a.getBoundingClientRect();
        return { x: ab.x, y: ab.y, w: ab.width, h: ab.height, hidden: a.hidden };
      })(),
    };
  });
  console.error("PROBE", JSON.stringify(probe));
  await page.waitForFunction(
    () => {
      const r = document.querySelector('input[name^="story-time-relation"]:not([disabled])');
      if (!r) return false;
      const b = r.getBoundingClientRect();
      return b.width > 0 && b.height > 0;
    },
    { timeout: 60000 },
  );

  const structure = await radioState(page);
  const names = new Set(structure.radios.map((r) => r.name));
  const forms = new Set(structure.radios.map((r) => String(r.formOwner)));
  const ids = structure.radios.map((r) => r.id);
  const uniqueIds = new Set(ids);

  const at = page.locator("#story-time-relation-rec_st_sc_unanchored-at");
  const after = page.locator("#story-time-relation-rec_st_sc_unanchored-after");

  // Contrast: untrusted synthetic does not move native radios
  await at.click();
  await at.evaluate((el) => {
    el.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowRight",
        code: "ArrowRight",
        keyCode: 39,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  const afterSynth = await radioState(page);

  // Trusted Playwright keyboard (CDP Input under the hood)
  keyLog.length = 0;
  await at.click();
  await at.focus();
  const focusedBeforeArrow = await page.evaluate(() => document.activeElement?.id || null);
  await page.keyboard.press("ArrowRight");
  const afterArrow1 = await radioState(page);
  await page.keyboard.press("ArrowRight");
  const afterArrow2 = await radioState(page);
  await page.keyboard.press("ArrowLeft");
  const afterArrowLeft = await radioState(page);

  // Space selects the focused option. Focus an unchecked radio without clicking it.
  await at.click();
  await after.evaluate((el) => el.focus());
  const focusedBeforeSpace = await page.evaluate(() => ({
    id: document.activeElement?.id || null,
    checked: document.activeElement?.checked ?? null,
  }));
  await page.keyboard.press(" ");
  const afterSpace = await radioState(page);

  // Tab enters group at selected option: focus the story-event select, then Tab
  await page.locator(".story-time-rail select").first().focus();
  const focusedBeforeTab = await page.evaluate(() => document.activeElement?.tagName || null);
  await page.keyboard.press("Tab");
  const afterTab = await radioState(page);

  const report = {
    structure: {
      sharedName: names.size === 1 ? [...names][0] : [...names],
      sharedFormOwner: forms.size === 1 ? [...forms][0] : [...forms],
      uniqueIds: uniqueIds.size === ids.length,
      ids,
      labelBindings: structure.radios.map((r) => ({ id: r.id, labelFor: r.labelFor, ok: r.id && r.labelFor === r.id })),
    },
    synth: {
      moved: afterSynth.radios.find((r) => r.checked)?.value !== "at",
      checked: afterSynth.radios.find((r) => r.checked)?.value,
      note: "DOM KeyboardEvent isTrusted=false; must not be treated as proof",
    },
    trustedArrow: {
      focusedBeforeArrow,
      afterFirstRight: afterArrow1.radios.find((r) => r.checked)?.value,
      activeAfterFirst: afterArrow1.activeId,
      afterSecondRight: afterArrow2.radios.find((r) => r.checked)?.value,
      afterLeft: afterArrowLeft.radios.find((r) => r.checked)?.value,
      keyLogSample: keyLog.slice(0, 8),
    },
    space: {
      focusedBeforeSpace,
      checked: afterSpace.radios.find((r) => r.checked)?.value,
      activeId: afterSpace.activeId,
    },
    tabIntoGroup: {
      focusedBeforeTab,
      activeId: afterTab.activeId,
      checked: afterTab.radios.find((r) => r.checked)?.value,
      enteredAtSelected: afterTab.activeId?.endsWith(`-${afterTab.radios.find((r) => r.checked)?.value}`),
    },
  };

  console.log(JSON.stringify(report, null, 2));
  await browser.close();

  const arrowOk =
    report.trustedArrow.afterFirstRight === "before" &&
    report.trustedArrow.afterSecondRight === "after" &&
    report.trustedArrow.afterLeft === "before";
  const spaceOk = report.space.checked === "after";
  const tabOk = report.tabIntoGroup.enteredAtSelected === true;
  const structureOk =
    names.size === 1 && forms.size === 1 && report.structure.uniqueIds && report.structure.labelBindings.every((b) => b.ok);

  if (!structureOk || !arrowOk || !spaceOk || !tabOk || report.synth.moved) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
