import { useRef, useState } from "react";
import type { City } from "../../domain/data";
import { cityActions } from "./cityActions";
import "./city.css";

type Search = { status: "idle" | "searching" | "failed" } | { status: "found"; cities: readonly City[] };

function searchText(search: Search): string {
  if (search.status === "searching") return "Searching";
  if (search.status === "failed") return "City search unavailable";
  return search.status === "found" && search.cities.length === 0 ? "No city found" : "";
}

function CitySearch({ onChoose }: { onChoose: (city: City) => void }) {
  const [name, setName] = useState("");
  const [search, setSearch] = useState<Search>({ status: "idle" });
  const lastSearch = useRef(0);
  const run = async (text: string) => {
    if (text === "") return;
    const id = ++lastSearch.current;
    setSearch({ status: "searching" });
    const cities = await cityActions.search(text);
    if (id === lastSearch.current) setSearch(cities ? { status: "found", cities } : { status: "failed" });
  };
  return (
    <>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          void run(name.trim());
        }}
      >
        <input className="text-field" type="text" aria-label="City name" placeholder="Search for a city" autoComplete="off" autoFocus value={name} onChange={(event) => setName(event.target.value)} />
        <button type="submit">Search</button>
      </form>
      <p role="status">{searchText(search)}</p>
      {search.status === "found" && search.cities.length > 0 && (
        <ul aria-label="Cities">
          {search.cities.map((city) => (
            <li key={`${city.latitude} ${city.longitude}`}>
              <button type="button" onClick={() => onChoose(city)}>
                <strong>{city.name}</strong> <span>{city.region === null ? city.country : `${city.region}, ${city.country}`}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** The city's weather with `Change city` beside it. The search opens below, across the header. */
export function CityPicker({ weather }: { weather: string }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    toggle.current?.focus();
  };
  return (
    <>
      <div className="city">
        <div className="weather">{weather}</div>
        <button ref={toggle} type="button" className="city-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          Change city
        </button>
      </div>
      {open && (
        <div
          className="city-search"
          onKeyDown={(event) => {
            if (event.key === "Escape") close();
          }}
        >
          <CitySearch
            onChoose={(city) => {
              cityActions.choose(city);
              close();
            }}
          />
        </div>
      )}
    </>
  );
}
