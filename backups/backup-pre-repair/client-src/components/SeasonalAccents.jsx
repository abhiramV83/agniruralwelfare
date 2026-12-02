import React, { useState, useEffect, useRef } from "react";
import { Flower2, Sun, CloudRain, Sparkles, Flame, Snowflake, Info, X } from "lucide-react";
import { api } from "../api";
import { getCurrentSeason, getCalendarOverview } from "../services/indian-calendar";
import { getSeasonalThemeById } from "../themes/seasonalThemeConfig";

const SEASON_ICONS = {
  Flower2,
  Sun,
  CloudRain,
  Sparkles,
  Flame,
  Snowflake,
};

/**
 * Custom React hook to synchronize current Indian Season with the document root
 */
export function useCurrentSeason() {
  const [calendarData, setCalendarData] = useState(() => getCalendarOverview());

  useEffect(() => {
    let isMounted = true;
    api("/calendar/status")
      .then((res) => {
        if (isMounted && res) {
          setCalendarData(res);
        }
      })
      .catch(() => {
        // Safe offline fallback in state
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const calendarSeason = calendarData?.currentSeason || getCurrentSeason();
  const [season, setSeason] = useState(calendarSeason);

  // Apply season accent to document root and sync with manual/auto theme changes
  useEffect(() => {
    const syncActiveSeason = () => {
      if (typeof document === "undefined") return;
      const root = document.documentElement;
      const seasonalId = root.dataset.seasonalTheme;
      if (seasonalId) {
        const found = getSeasonalThemeById(seasonalId);
        if (found) {
          setSeason(found);
          root.dataset.season = found.id;
          root.style.setProperty("--season-accent", found.colors?.primary || "#0284c7");
          return;
        }
      }
      if (calendarSeason) {
        setSeason(calendarSeason);
        root.dataset.season = calendarSeason.id;
        root.style.setProperty("--season-accent", calendarSeason.accentColor || "#10b981");
      }
    };

    syncActiveSeason();
    window.addEventListener("agni-theme-layer-changed", syncActiveSeason);
    return () => window.removeEventListener("agni-theme-layer-changed", syncActiveSeason);
  }, [calendarSeason]);

  return { season, calendarData };
}

/**
 * Interactive Seasonal Indicator Chip in the Header / Navigation
 * (Deactivated - seasons adapt automatically in the background based on real-world date & time)
 */
export function SeasonalIndicatorChip() {
  return null;
}


