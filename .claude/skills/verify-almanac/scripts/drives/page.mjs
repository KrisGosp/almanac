const title = "Almanac";

export default async function drivePage({ url, live, log, open, capture }) {
  const page = await open(live ? {} : { scenario: "christmas-week" });
  log(`- action: open ${url}/`);
  const response = await page.goto(url + "/");
  const banner = page.getByRole("banner");
  await banner.waitFor();
  const weather = banner.getByText(/^Sofia, -?\d+°/);
  const unavailable = page.getByRole("status").filter({ hasText: "Forecast unavailable" });
  await weather.or(unavailable).first().waitFor({ timeout: 20_000 });
  const observed = {
    status: response?.status(),
    lang: await page.locator("html").getAttribute("lang"),
    title: await page.title(),
    brand: await banner.getByText(title, { exact: true }).allInnerTexts(),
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
