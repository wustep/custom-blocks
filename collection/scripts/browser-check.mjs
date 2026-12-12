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
    for (const width of [390, 490, desktop.width]) {
      await page.setViewportSize({ ...desktop, width })
      await app.locator("body").evaluate(async (el) => {
        await document.fonts.ready
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        if (el.scrollWidth > el.clientWidth) throw Error("Overflow at " + el.clientWidth)
      })
    }
    assert.equal(await app.getByRole("alert").count(), 0)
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
  assert.deepEqual(errors, [])
  console.log("All five interaction checks passed")
} finally {
  await browser.close()
}
