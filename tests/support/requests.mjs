const nameOfHost = { "api.open-meteo.com": "forecast", "date.nager.at": "holidays", "dummyjson.com": "quote" };

export function apiRequests(page) {
  const requests = { forecast: [], holidays: [], quote: [] };
  page.on("request", (request) => requests[nameOfHost[new URL(request.url()).hostname]]?.push(request));
  return requests;
}

const reported = (page) => page.evaluate(() => fetch("/").then((response) => response.text()).then(() => {}));

export async function requestCounts(page, requests) {
  await reported(page);
  return { forecast: requests.forecast.length, holidays: requests.holidays.length, quote: requests.quote.length };
}

export async function answered(page, list, n) {
  for (let tries = 0; list.length < n; tries++) {
    if (tries === 20) throw new Error(`request ${n} never started, saw ${list.length}`);
    await reported(page);
  }
  await (await list[n - 1].response()).finished();
  await reported(page);
}
