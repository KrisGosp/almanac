const title = "Almanac";

export default async function drivePage({ url, live, log, open, capture }) {
  const page = await open(live ? {} : { scenario: "christmas-week" });
  log(`- action: open ${url}/`);
  const response = await page.goto(url + "/", { waitUntil: "networkidle" });
  const observed = {
    status: response?.status(),
    lang: await page.locator("html").getAttribute("lang"),
    title: await page.title(),
    brand: await page.getByRole("banner").getByText(title, { exact: true }).allInnerTexts(),
  };
  log(`- observed: ${JSON.stringify(observed)}`);
  await capture();
  return [
    ["HTTP 200", observed.status === 200],
    ['html lang="en"', observed.lang === "en"],
    [`title is ${title}`, observed.title === title],
    [`banner shows the brand ${title}`, observed.brand.length === 1],
  ];
}
