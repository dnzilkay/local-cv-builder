"use client";

import type { Locale } from "@/types/resume";

const LOCALE_KEY = "local-cv-locale";
const THEME_KEY = "local-cv-theme";

export function getLocalePreference(): Locale {
  return localStorage.getItem(LOCALE_KEY) === "en" ? "en" : "tr";
}

export function setLocalePreference(locale: Locale) {
  localStorage.setItem(LOCALE_KEY, locale);
}

export function getThemePreference() {
  return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
}

export function setThemePreference(theme: "light" | "dark") {
  localStorage.setItem(THEME_KEY, theme);
}
