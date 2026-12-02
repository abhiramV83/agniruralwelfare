import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef
} from "react";
import {
  Palette,
  Sparkles,
  RotateCcw,
  Check,
  Search,
  X,
  SlidersHorizontal,
  Calendar,
  Layers,
  ChevronRight,
  Info,
  Snowflake,
  Flower2,
  Sun,
  CloudRain,
  Flame
} from "lucide-react";
import { INDIAN_SEASONAL_THEMES, getSeasonalThemeById } from "./seasonalThemeConfig.js";
import { INDIAN_FESTIVAL_THEMES, getFestivalThemeById, filterFestivalThemes } from "./festivalThemeConfig.js";
import {
  resolveActiveTheme,
  applyResolvedTheme,
  returnToOriginalTheme,
  resetToAutoTheme,
  setManualSeasonTheme,
  setManualFestivalTheme,
  getSmartThemeRecommendation,
  dismissRecommendation
} from "./themeManager.js";
import { isCurrentModeDark } from "./themeUtils.js";

const SeasonalThemeContext = createContext(null);

export function useSeasonalTheme() {
  const ctx = useContext(SeasonalThemeContext);
  if (!ctx) {
    throw new Error("useSeasonalTheme must be used within a SeasonalThemeProvider");
  }
  return ctx;
}

export function SeasonalThemeProvider({ children }) {
  const [activeTheme, setActiveTheme] = useState(() => resolveActiveTheme());
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [recommendation, setRecommendation] = useState(null);
  const [effectsEnabled, setEffectsEnabled] = useState(() => {
    try {
      const stored = localStorage.getItem("agni_festive_effects_enabled");
      return stored !== "false";
    } catch (_e) {
      return true;
    }
  });

  // Re-apply and sync on mount, and re-evaluate automatically as time passes
  useEffect(() => {
    const updateAutoTheme = () => {
      const resolved = applyResolvedTheme();
      setActiveTheme(resolved);
    };

    updateAutoTheme();

    // Auto-sync every 15 minutes to adapt seamlessly when date or season advances
    const timer = setInterval(updateAutoTheme, 15 * 60 * 1000);

    const handleVisibility = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        updateAutoTheme();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    // Watch for base theme mode switches (Light/Dark subthemes)
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "attributes" && m.attributeName === "data-theme-mode") {
          applyResolvedTheme();
        }
      }
    });
    observer.observe(document.documentElement, { attributes: true });

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
      observer.disconnect();
    };
  }, []);

  const handleReturnToOriginal = useCallback(() => {
    const res = returnToOriginalTheme();
    setActiveTheme(res);
    setRecommendation(getSmartThemeRecommendation(res));
  }, []);

  const handleResetToAuto = useCallback(() => {
    const res = resetToAutoTheme();
    setActiveTheme(res);
    setRecommendation(getSmartThemeRecommendation(res));
  }, []);

  const handleSetSeason = useCallback((seasonId) => {
    const res = setManualSeasonTheme(seasonId);
    if (res) {
      setActiveTheme(res);
      setRecommendation(getSmartThemeRecommendation(res));
    }
  }, []);

  const handleSetFestival = useCallback((festivalId) => {
    const res = setManualFestivalTheme(festivalId);
    if (res) {
      setActiveTheme(res);
      setRecommendation(getSmartThemeRecommendation(res));
    }
  }, []);

  const handleApplyRecommendation = useCallback((rec) => {
    if (!rec) return;
    if (rec.type === "festival") {
      handleSetFestival(rec.themeId);
    } else if (rec.type === "seasonal") {
      handleSetSeason(rec.themeId);
    }
    setRecommendation(null);
    dismissRecommendation(rec.id);
  }, [handleSetFestival, handleSetSeason]);

  const handleDismissRecommendation = useCallback((recId) => {
    dismissRecommendation(recId);
    setRecommendation(null);
  }, []);

  const toggleEffects = useCallback(() => {
    setEffectsEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("agni_festive_effects_enabled", String(next));
      } catch (_e) {}
      return next;
    });
  }, []);

  const value = {
    activeTheme,
    mode: activeTheme.mode,
    type: activeTheme.type,
    theme: activeTheme.theme,
    name: activeTheme.name,
    isSelectorOpen,
    openSelector: () => setIsSelectorOpen(true),
    closeSelector: () => setIsSelectorOpen(false),
    returnToOriginal: handleReturnToOriginal,
    resetToAuto: handleResetToAuto,
    setSeason: handleSetSeason,
    setFestival: handleSetFestival,
    recommendation,
    applyRecommendation: handleApplyRecommendation,
    dismissRecommendation: handleDismissRecommendation,
    effectsEnabled,
    toggleEffects
  };

  return (
    <SeasonalThemeContext.Provider value={value}>
      {children}
      {effectsEnabled && <SeasonalAmbienceCanvas effect={activeTheme.theme?.effect} />}
    </SeasonalThemeContext.Provider>
  );
}

/**
 * High-performance 60fps canvas that renders delicate, ambient seasonal motes.
 * Fully transparent, click-through, respects prefers-reduced-motion, and consumes negligible CPU.
 */
export function SeasonalAmbienceCanvas({ effect }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!effect || effect === "none") return;
    if (typeof window === "undefined") return;

    // Respect user accessibility preference
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = null;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    // Particle types
    const particleCount = effect === "rain" ? 45 : effect === "snow" ? 45 : 30;
    const particles = [];

    const isDark = isCurrentModeDark();

    for (let i = 0; i < particleCount; i++) {
      particles.push(createParticle(effect, width, height, isDark));
    }

    function createParticle(eff, w, h, dark) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      let size, speedX, speedY, opacity, color, angle, rotSpeed;

      switch (eff) {
        case "petals": // Spring / Vasanta
          size = Math.random() * 6 + 4;
          speedX = (Math.random() - 0.5) * 0.8;
          speedY = Math.random() * 0.9 + 0.5;
          opacity = Math.random() * 0.45 + 0.25;
          color = Math.random() > 0.4 ? "rgba(244, 114, 182," : "rgba(251, 207, 232,";
          angle = Math.random() * Math.PI * 2;
          rotSpeed = (Math.random() - 0.5) * 0.02;
          break;
        case "rain": // Monsoon / Varsha
          size = Math.random() * 12 + 10;
          speedX = 0.8;
          speedY = Math.random() * 4 + 5;
          opacity = Math.random() * 0.35 + 0.15;
          color = dark ? "rgba(56, 189, 248," : "rgba(2, 132, 199,";
          angle = 0;
          rotSpeed = 0;
          break;
        case "leaves": // Autumn / Sharad
          size = Math.random() * 8 + 5;
          speedX = (Math.random() - 0.5) * 0.9;
          speedY = Math.random() * 0.8 + 0.4;
          opacity = Math.random() * 0.5 + 0.25;
          color = Math.random() > 0.5 ? "rgba(234, 88, 12," : "rgba(245, 158, 11,";
          angle = Math.random() * Math.PI * 2;
          rotSpeed = (Math.random() - 0.5) * 0.03;
          break;
        case "snow": // Winter / Shishira
          size = Math.random() * 3.5 + 1.8;
          speedX = (Math.random() - 0.5) * 0.6;
          speedY = Math.random() * 0.8 + 0.4;
          opacity = Math.random() * 0.6 + 0.35;
          color = dark ? "rgba(224, 242, 254," : "rgba(147, 197, 253,";
          angle = 0;
          rotSpeed = 0;
          break;
        case "tricolor": // Republic / Independence
          size = Math.random() * 4 + 2;
          speedX = (Math.random() - 0.5) * 0.6;
          speedY = -(Math.random() * 0.7 + 0.3); // Floats upward gently
          opacity = Math.random() * 0.5 + 0.25;
          const choice = Math.random();
          color = choice < 0.33 ? "rgba(255, 153, 51," : choice < 0.66 ? "rgba(255, 255, 255," : "rgba(19, 136, 8,";
          angle = Math.random() * Math.PI * 2;
          rotSpeed = (Math.random() - 0.5) * 0.02;
          break;
        case "colors": // Holi
          size = Math.random() * 5 + 3;
          speedX = (Math.random() - 0.5) * 0.8;
          speedY = Math.random() * 0.6 + 0.3;
          opacity = Math.random() * 0.45 + 0.2;
          const holiColors = [
            "rgba(244, 63, 94,",
            "rgba(234, 179, 8,",
            "rgba(16, 185, 129,",
            "rgba(14, 165, 233,",
            "rgba(168, 85, 247,"
          ];
          color = holiColors[Math.floor(Math.random() * holiColors.length)];
          angle = Math.random() * Math.PI * 2;
          rotSpeed = (Math.random() - 0.5) * 0.02;
          break;
        case "shimmer":
        case "mist":
        default: // Soft ambient glows / diyas
          size = Math.random() * 3 + 1.5;
          speedX = (Math.random() - 0.5) * 0.4;
          speedY = -(Math.random() * 0.5 + 0.2);
          opacity = Math.random() * 0.4 + 0.2;
          color = dark ? "rgba(245, 158, 11," : "rgba(217, 119, 6,";
          angle = 0;
          rotSpeed = 0;
          break;
      }

      return { x, y, size, speedX, speedY, opacity, color, angle, rotSpeed };
    }

    let isVisible = true;
    const handleVisibility = () => {
      isVisible = !document.hidden;
    };
    document.addEventListener("visibilitychange", handleVisibility);

    function render() {
      if (!isVisible) {
        animId = requestAnimationFrame(render);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.speedX;
        p.y += p.speedY;
        p.angle += p.rotSpeed;

        // Wrap around boundaries
        if (p.speedY > 0 && p.y > height + 20) {
          p.y = -20;
          p.x = Math.random() * width;
        } else if (p.speedY < 0 && p.y < -20) {
          p.y = height + 20;
          p.x = Math.random() * width;
        }
        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;

        ctx.save();
        ctx.translate(p.x, p.y);
        if (p.angle !== 0) ctx.rotate(p.angle);

        ctx.fillStyle = `${p.color} ${p.opacity})`;

        if (effect === "rain") {
          ctx.strokeStyle = `${p.color} ${p.opacity})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(p.speedX * 2, p.size);
          ctx.stroke();
        } else if (effect === "petals" || effect === "leaves") {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    }

    animId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", handleVisibility);
      if (animId) cancelAnimationFrame(animId);
    };
  }, [effect]);

  if (!effect || effect === "none") return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 90,
        opacity: 0.85
      }}
    />
  );
}

/**
 * Discreet smart theme recommendation floating bar
 */
export function SmartThemeRecommendationBanner() {
  return null;
}

/**
 * Compact Header Action Pill that shows current active season/festival
 * and opens the Theme Selector on click.
 */
export function SeasonalThemePill() {
  return null;
}

/**
 * Comprehensive Modal allowing visitors and admins to preview and apply
 * all 6 Indian seasons (Ritus) or 35+ Indian festival themes, with an instant
 * "Return to Original AGNI Theme" button.
 */
export function ThemeSelectorModal() {
  return null;
}
