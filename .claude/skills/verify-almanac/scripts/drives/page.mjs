const title = "Almanac";

export default async function drivePage({ url, live, log, open, capture }) {
  const page = await open(live ? {} : { scenario: "christmas-week" });
  log(`- action: open ${url}/`);
  const response = await page.goto(url + "/", { waitUntil: "networkidle" });
  const observed = {
    status: response?.status(),
    lang: await page.locator("html").getAttribute("lang"),
    title: await page.title(),
    h1: await page.getByRole("heading", { level: 1 }).allInnerTexts(),
  };
  log(`- observed: ${JSON.stringify(observed)}`);
  await capture();
  return [
    ["HTTP 200", observed.status === 200],
    ['html lang="en"', observed.lang === "en"],
    [`title is ${title}`, observed.title === title],
    [`one h1 reading ${title}`, observed.h1.length === 1 && observed.h1[0] === title],
  ];
}
