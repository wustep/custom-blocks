// Run against a local ntn dev shell with freshly generated sample data.
import assert from "node:assert/strict"
import { writeFile } from "node:fs/promises"
import { join } from "node:path"
import { chromium } from "playwright"

const port = Number(process.env.NTN_DEV_PORT ?? 9873)
const output = process.argv[2]
const desktop = { width: 888, height: 1150 }
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: desktop, deviceScaleFactor: output ? 2 : 1 })
const errors = []
page.setDefaultTimeout(9000)
page.on("pageerror", (error) => errors.push(error.message))
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(msg.text())
})
const app = page.frameLocator("iframe")
const button = (name) => app.getByRole("button", { name })
const byText = (text) => app.getByText(text, { exact: true })
const toolbar = (name) => page.getByRole("button", { name })
async function switchTo(name) {
  await toolbar(/Switch block/).click()
  await page.getByRole("menuitemradio", { name }).click()
  await app.getByRole("heading", { name, level: 1 }).waitFor()
}

async function inspect(name, ready) {
  await switchTo(name)
  const slug = name.toLowerCase().replaceAll(" ", "-")
  for (const theme of ["Light", "Dark"]) {
    await toolbar("Appearance").click()
    await page.getByRole("combobox", { name: "Theme" }).selectOption({ label: theme })
    await page.keyboard.press("Escape")
    await app.locator("html[data-display-mode=" + theme.toLowerCase() + "]").waitFor()
    await ready.waitFor()
    await page.mouse.move(0, 0)
    for (const width of [345, 390, 490, desktop.width]) {
      await page.setViewportSize({ ...desktop, width })
      await app.locator("body").evaluate(async (el) => {
        await document.fonts.ready
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        if (el.scrollWidth > el.clientWidth) throw Error("Overflow at " + el.clientWidth)
      })
    }
    assert.equal(await app.getByRole("alert").count(), 0)
    assert.equal(await app.locator(".mappings").count(), 0)
    // Notion's reduced-motion token sets transitions to 0.01 ms.
    assert.ok(
      await app
        .locator("button")
        .first()
        .evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration) <= 0.00001),
    )
    if (output) {
      const path = join(output, slug + (theme === "Dark" ? "-dark" : "") + ".png")
      // Wait for Notion to resize its iframe after restoring the desktop width.
      await app.locator("main").evaluate(async (el) => {
        const ready = () => Math.abs(el.getBoundingClientRect().height - innerHeight) <= 1
        for (let i = 0; i < 90 && !ready(); i++)
          await new Promise((resolve) => requestAnimationFrame(resolve))
        if (!ready()) throw Error("Preview height did not settle")
      })
      const image = await page.locator("iframe").screenshot({ animations: "disabled" })
      await writeFile(path, image, { flag: "wx" })
    }
  }
  console.log(name + " passed light, dark and narrow preview checks")
}

try {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("http://localhost:" + port)
  const slider = app.getByRole("slider")
  await inspect("Post Arc", slider)
  await byText("Day 3 · 86%").waitFor()
  await slider.press("Home")
  assert.match(await slider.getAttribute("aria-valuetext"), /^0 views at 0/)
  await button("Per hour").click()
  assert.match(await slider.getAttribute("aria-valuetext"), /views per hour/)
  await app
    .getByLabel("Post", { exact: true })
    .selectOption({ label: "A little tool for swapping plant cuttings" })
  await byText("at 52h").waitFor()
  assert.equal(await byText("Day 3 · 86%").count(), 0)

  await app
    .getByLabel("Post", { exact: true })
    .selectOption({ label: "An untimed sketch · No data" })
  await app.getByText(/No linked view counts/).waitFor()

  await inspect("Word Recall", button("Reveal word"))
  await button("Hint").click()
  await byText("At the threshold between two states or places.").waitFor()
  await button("Reveal word").click()
  await byText("liminal").waitFor()
  assert.equal(await button("Again 10m").evaluate((el) => el === document.activeElement), true)
  await button("Good 4d").click()
  await byText("0 due").waitFor()
  await button("Reveal word").click()
  await button("Again 10m").click()
  await byText("5 new").waitFor()
  await toolbar("Workspace").click()
  await toolbar(/Word Reviews 3 pages/).waitFor()
  await toolbar(/New Words 8 pages/).waitFor()
  await toolbar("Close workspace").click()

  await inspect("Agent Pulse", button("Quiet 2"))
  await button("Quiet 2").click()
  assert.equal(await byText("Atlas").count(), 0)
  await button(/Marble/).click()
  await byText("Updated the sample catalogue").waitFor()
  await button("All 7").click()
  await button(/^\w{3} \d+$/)
    .last()
    .click()
  await button("Show 14 days").click()
  await switchTo("Word Recall")
  // Reopening the block discards React state and reads the saved rows from the host.
  await byText("0 due").waitFor()
  await byText("5 new").waitFor()

  await inspect("Forecast Check", byText("0.189"))
  await button(/10% predicted/).press("ArrowRight")
  await byText("4 of 10 happened").waitFor()
  await button("Show all 4").click()
  await byText("Will the library extend its hours?").waitFor()

  const first = app.getByLabel("First film")
  const second = app.getByLabel("Second film")
  await inspect("Double Feature", first)
  const anchor = await first.inputValue(),
    partner = await second.inputValue()
  await button("Pin").first().click()
  await button("Shuffle partner").click()
  assert.equal(await first.inputValue(), anchor)
  assert.notEqual(await second.inputValue(), partner)
  await app.getByLabel("Minimum rating").selectOption("5")
  await app.getByText(/^2 films ·/).waitFor()
  assert.equal(await button("Shuffle pair").isDisabled(), true)
  await app.getByLabel("Film list").selectOption("Watchlist")
  await byText("Choose a list with at least two films.").waitFor()
  await app.getByLabel("Film list").selectOption("Watched")
  await app.getByLabel("Minimum rating").selectOption("4.5")
  await app.getByText(/^5 films ·/).waitFor()

  await inspect("Byte Ladder", byText("20,761,804").first())
  await button("All runs 8").click()
  await button(/Two dictionary passes/).click()
  await byText("Extra dictionary cost offset the match savings.").waitFor()
  await app.getByLabel("Dataset").selectOption("slice")
  await byText("309,311").first().waitFor()
  assert.equal(await button(/Two dictionary/).count(), 0)

  await inspect("Tool Match", app.getByLabel("Left tool"))
  await button("Kite").click()
  await button("Scribe").click()
  await byText("3 of 7 active tools").waitFor()
  await app.getByLabel("Left tool").selectOption({ label: "Plume" })
  await button("Differences only").click()
  await button("Shellkit").click()
  await byText("1 of 7 active tools").waitFor()
  await button("Folio").click()
  await button("Clear filters").click()
  await button("Untried only").click()
  await byText("4 of 7 active tools").waitFor()

  await inspect("Action Inbox", app.getByRole("heading", { name: "Publish the field notes" }))
  await button("Next request").click()
  await app.getByRole("heading", { name: "Move the rehearsal" }).waitFor()
  await button("Filter by Calendar").click()
  assert.equal(await button("Next request").isDisabled(), true)
  await button("Errors 1").click()
  await app.getByRole("heading", { name: "Reserve the workshop" }).waitFor()
  await app.getByLabel("Action tag").selectOption("Publishing")
  await app.getByText("No failed actions.").waitFor()

  await inspect("Memory Audit", button("Review 4"))
  await button("Review 4").click()
  assert.equal(await button(/Marble/).count(), 0)
  await button(/Sprout/).click()
  await byText("No memory file matches this agent.").waitFor()
  await button(/Atlas/).click()
  await byText("Filed the weekly route notes").waitFor()

  await inspect("Sync Reel", byText("Import 311"))
  await button("Errors 2").click()
  await byText("Import 308").waitFor()
  await button(/Error · Import 308/).press("Home")
  await byText("Import 304").waitFor()
  await button("Newer run").click()
  await byText("Import 308").waitFor()
  await button(/Changes/).click()
  await byText("Import 311").waitFor()

  assert.deepEqual(errors, [])
  console.log("All ten interaction checks passed")
} catch (error) {
  console.error(
    (
      await app
        .locator("body")
        .innerText({ timeout: 2000 })
        .catch(() => "")
    ).slice(0, 1000),
  )
  throw error
} finally {
  await browser.close()
}
