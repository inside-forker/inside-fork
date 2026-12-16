"use client";

/**
 * City Context
 * The active cities come from the `cities` table (root layout passes them in),
 * so a city shows up here only once it's marked active. The chosen city
 * persists in a cookie. Public pages don't read it yet: the website is pinned
 * to Karachi until the web city picker (#319).
 */

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";

export interface City {
  id?: number;
  slug: string;
  name: string;
  short_code: string;
  center_lat?: number;
  center_lng?: number;
  is_active: boolean;
}

const KARACHI: City = {
  slug: "karachi",
  name: "Karachi",
  short_code: "KHI",
  center_lat: 24.8607,
  center_lng: 67.0011,
  is_active: true,
};

const CITY_COOKIE_KEY = "inside_city_slug";
const DEFAULT_CITY_SLUG = "karachi";

interface CityContextValue {
  activeCity: City;
  cities: City[];
  setActiveCity: (city: City) => void;
}

const CityContext = createContext<CityContextValue | null>(null);

function getCityFromCookie(): string {
  if (typeof document === "undefined") return DEFAULT_CITY_SLUG;
  const match = document.cookie.match(new RegExp(`${CITY_COOKIE_KEY}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : DEFAULT_CITY_SLUG;
}

function setCityCookie(slug: string) {
  if (typeof document === "undefined") return;
  const maxAge = 60 * 60 * 24 * 365; // 1 year
  document.cookie = `${CITY_COOKIE_KEY}=${encodeURIComponent(slug)};max-age=${maxAge};path=/;SameSite=Lax`;
}

function pick(cities: City[], slug: string): City {
  return (
    cities.find((c) => c.slug === slug) ??
    cities.find((c) => c.slug === DEFAULT_CITY_SLUG) ??
    cities[0] ??
    KARACHI
  );
}

export function CityProvider({
  cities: provided,
  children,
}: {
  /** Active cities from the DB. Falls back to Karachi alone. */
  cities?: City[];
  children: React.ReactNode;
}) {
  const cities = provided && provided.length > 0 ? provided : [KARACHI];

  const [activeCity, setActiveCityState] = useState<City>(() =>
    pick(cities, getCityFromCookie()),
  );

  const setActiveCity = useCallback((city: City) => {
    setActiveCityState(city);
    setCityCookie(city.slug);
  }, []);

  // Sync from cookie on mount (handles SSR/CSR mismatch). A cookie naming a
  // city that's no longer active falls back to Karachi.
  useEffect(() => {
    const city = pick(cities, getCityFromCookie());
    if (city.slug !== activeCity.slug) {
      setActiveCityState(city);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <CityContext.Provider value={{ activeCity, cities, setActiveCity }}>
      {children}
    </CityContext.Provider>
  );
}

export function useCity(): CityContextValue {
  const ctx = useContext(CityContext);
  if (!ctx) {
    throw new Error("useCity must be used inside <CityProvider>");
  }
  return ctx;
}
