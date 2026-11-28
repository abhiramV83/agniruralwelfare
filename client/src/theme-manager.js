/**
 * AGNI Rural Welfare Society - Advanced Multi-Theme Engine with Subthemes & Auto-Rotation
 * 
 * 4 Normal Themes:
 * 1. Emerald Grove (Botanical Leaf Green & Warm Ivory Light)
 * 2. Midnight Forest (Nocturnal Forest Obsidian & Mint Glow Dark)
 * 3. Terracotta Earth (Warm Indian Clay, Desert Sandstone & Earth Ember Light)
 * 4. Ocean Breeze (Crisp Ocean Azure & Marine Blue Light)
 * 
 * 4 Base AI Themes:
 * 5. Cyber Jade AI (Luminous Neural Matrix & Neon Jade Dark)
 * 6. Neural Violet AI (Quantum Deep Space & Nebula Violet Dark)
 * 7. Synthwave Solar AI (Radiant Cyber Sunset & Solar Amber Core Dark)
 * 8. Arctic Quantum AI (Crystalline Glacier Cyan & Hologram Dark)
 * 
 * 7 Advanced AI Themes:
 * 9.  Holographic Prism AI (Iridescent Prism, Cyan-Violet-Pink & Glass Surfaces)
 * 10. Plasma Pulse AI (Electric Hot Pink, Neon Magenta & Controlled Glow)
 * 11. Digital Pearl AI (Opalescent Silver, Lavender-Cyan & Pearl Luster)
 * 12. Aurora Flux AI (Emerald Aurora, Cyan & Atmospheric Polar Glow)
 * 13. Liquid Glass AI (Frosted Crystal Glass, Translucent Azure & Subtle Reflections)
 * 14. Quantum Luxe AI (Champagne Gold, Metallic Graphite & Dashboard Luxury)
 * 15. Dreamwave AI (Pastel Violet, Dreamy Neon Pink & Midnight Atmospheric Glow)
 * 
 * Seamless Auto-Rotation & Manual Selection:
 * Visitors can manually select any theme via the Theme Selector or let the website auto-rotate
 * on visits. Manual theme choices persist in localStorage across sessions and routes.
 * 
 * Global Light & Dark Subthemes:
 * Global [ Light | Dark ] buttons switch between the tailored lighter and darker variations
 * of the currently selected theme across the entire website.
 */

export const THEMES = [
  // 1. Normal Theme 1: Emerald Grove
  {
    id: "emerald-grove",
    name: "Emerald Grove",
    category: "normal",
    mode: "light",
    accentColor: "#059669",
    bgPreview: "#f4f3ec",
    tagline: "Botanical Leaf Green & Warm Ivory",
    swatch: ["#059669", "#10b981", "#34d399"]
  },
  // 2. Normal Theme 2: Midnight Forest
  {
    id: "midnight-forest",
    name: "Midnight Forest",
    category: "normal",
    mode: "dark",
    accentColor: "#10b981",
    bgPreview: "#071013",
    tagline: "Nocturnal Forest Obsidian & Mint Glow",
    swatch: ["#10b981", "#059669", "#064e3b"]
  },
  // 3. Normal Theme 3: Terracotta Earth (Warm Indian clay and desert sandstone)
  {
    id: "terracotta-earth",
    name: "Terracotta Earth",
    category: "normal",
    mode: "light",
    accentColor: "#c2410c",
    bgPreview: "#fdf6ee",
    tagline: "Warm Indian Clay & Desert Sandstone",
    swatch: ["#c2410c", "#ea580c", "#fbbf24"]
  },
  // 4. Normal Theme 4: Ocean Breeze
  {
    id: "ocean-breeze",
    name: "Ocean Breeze",
    category: "normal",
    mode: "light",
    accentColor: "#0284c7",
    bgPreview: "#f0f7fb",
    tagline: "Crisp Ocean Azure & Marine Blue",
    swatch: ["#0284c7", "#38bdf8", "#0284c7"]
  },
  // 5. AI Theme 1: Cyber Jade AI
  {
    id: "cyber-jade-ai",
    name: "Cyber Jade AI",
    category: "ai",
    mode: "dark",
    accentColor: "#00ff9d",
    bgPreview: "#030806",
    tagline: "Neural Matrix & Neon Jade",
    swatch: ["#00ff9d", "#10b981", "#064e3b"]
  },
  // 6. AI Theme 2: Neural Violet AI
  {
    id: "neural-violet-ai",
    name: "Neural Violet AI",
    category: "ai",
    mode: "dark",
    accentColor: "#a855f7",
    bgPreview: "#080411",
    tagline: "Quantum Deep Space & Nebula Violet",
    swatch: ["#a855f7", "#7c3aed", "#4c1d95"]
  },
  // 7. AI Theme 3: Synthwave Solar AI
  {
    id: "synthwave-solar-ai",
    name: "Synthwave Solar AI",
    category: "ai",
    mode: "dark",
    accentColor: "#f59e0b",
    bgPreview: "#0c070d",
    tagline: "Cyber Sunset & Solar Core",
    swatch: ["#f59e0b", "#ec4899", "#7c3aed"]
  },
  // 8. AI Theme 4: Arctic Quantum AI
  {
    id: "arctic-quantum-ai",
    name: "Arctic Quantum AI",
    category: "ai",
    mode: "dark",
    accentColor: "#00e5ff",
    bgPreview: "#040a12",
    tagline: "Crystalline Glacier & Hyper Cyan",
    swatch: ["#00e5ff", "#0284c7", "#0369a1"]
  },
  // 9. AI Theme 5: Holographic Prism AI
  {
    id: "holographic-prism-ai",
    name: "Holographic Prism AI",
    category: "ai",
    mode: "dark",
    accentColor: "#06b6d4",
    bgPreview: "#060714",
    tagline: "Iridescent Prism & Holographic Matrix",
    swatch: ["#7c3aed", "#06b6d4", "#ec4899"]
  },
  // 10. AI Theme 6: Plasma Pulse AI
  {
    id: "plasma-pulse-ai",
    name: "Plasma Pulse AI",
    category: "ai",
    mode: "dark",
    accentColor: "#ff007f",
    bgPreview: "#0d060a",
    tagline: "Electric Hot Pink & Plasma Core",
    swatch: ["#ff007f", "#f43f5e", "#db2777"]
  },
  // 11. AI Theme 7: Digital Pearl AI
  {
    id: "digital-pearl-ai",
    name: "Digital Pearl AI",
    category: "ai",
    mode: "light",
    accentColor: "#6366f1",
    bgPreview: "#f9fafd",
    tagline: "Opalescent Silver & Pearl Luster",
    swatch: ["#6366f1", "#0ea5e9", "#c7d2fe"]
  },
  // 12. AI Theme 8: Aurora Flux AI
  {
    id: "aurora-flux-ai",
    name: "Aurora Flux AI",
    category: "ai",
    mode: "dark",
    accentColor: "#10b981",
    bgPreview: "#030d10",
    tagline: "Emerald Aurora & Polar Atmospheric Glow",
    swatch: ["#10b981", "#06b6d4", "#8b5cf6"]
  },
  // 13. AI Theme 9: Liquid Glass AI
  {
    id: "liquid-glass-ai",
    name: "Liquid Glass AI",
    category: "ai",
    mode: "light",
    accentColor: "#0284c7",
    bgPreview: "#f3f8fd",
    tagline: "Frosted Crystal Glass & Translucent Azure",
    swatch: ["#0284c7", "#38bdf8", "#818cf8"]
  },
  // 14. AI Theme 10: Quantum Luxe AI
  {
    id: "quantum-luxe-ai",
    name: "Quantum Luxe AI",
    category: "ai",
    mode: "dark",
    accentColor: "#f59e0b",
    bgPreview: "#08080a",
    tagline: "Champagne Gold & Graphite Matrix",
    swatch: ["#f59e0b", "#fbbf24", "#d97706"]
  },
  // 15. AI Theme 11: Dreamwave AI
  {
    id: "dreamwave-ai",
    name: "Dreamwave AI",
    category: "ai",
    mode: "light",
    accentColor: "#a855f7",
    bgPreview: "#fbf7fe",
    tagline: "Pastel Violet & Dreamy Neon Glow",
    swatch: ["#c084fc", "#ec4899", "#38bdf8"]
  }
];

export function getThemeById(id) {
  return THEMES.find((t) => t.id === id) || THEMES[0];
}

/**
 * Gets the current subtheme mode: "light" or "dark".
 */
export function getCurrentSubthemeMode(themeFallback = null) {
  try {
    const stored = localStorage.getItem("agni_subtheme_mode");
    if (stored === "light" || stored === "dark") return stored;
  } catch (_e) {
    /* storage unavailable */
  }
  if (typeof document !== "undefined") {
    const domMode = document.documentElement.dataset.themeMode;
    if (domMode === "light" || domMode === "dark") return domMode;
  }
  return themeFallback || "dark";
}

/**
 * Sets the subtheme mode to "light" or "dark" and persists the choice.
 */
export function setSubthemeMode(mode) {
  const cleanMode = mode === "light" ? "light" : "dark";
  try {
    localStorage.setItem("agni_subtheme_mode", cleanMode);
  } catch (_e) {
    /* storage unavailable */
  }
  const currentTheme = getCurrentTheme();
  applyThemeToDOM(currentTheme, cleanMode);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("agni-theme-changed", { detail: { theme: currentTheme, mode: cleanMode } }));
  }
  return cleanMode;
}

/**
 * Explicitly sets and persists the chosen theme.
 * Keeps the current subtheme mode (or uses explicitMode if provided).
 */
export function setTheme(themeOrId, explicitMode = null) {
  const targetTheme = typeof themeOrId === "string" ? getThemeById(themeOrId) : themeOrId;
  if (!targetTheme || !targetTheme.id) return null;

  try {
    localStorage.setItem("agni_selected_theme_id", targetTheme.id);
    const idx = THEMES.findIndex((t) => t.id === targetTheme.id);
    if (idx !== -1) {
      localStorage.setItem("agni_theme_rotation_idx", idx.toString());
    }
  } catch (_e) {
    /* storage unavailable */
  }

  const mode = explicitMode || getCurrentSubthemeMode(targetTheme.mode);
  applyThemeToDOM(targetTheme, mode);

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("agni-theme-changed", { detail: { theme: targetTheme, mode } }));
  }

  return { theme: targetTheme, mode };
}

/**
 * Gets the current theme from DOM attributes, localStorage explicit choice, or auto-rotation.
 */
export function getCurrentTheme() {
  if (typeof document !== "undefined") {
    const currentId = document.documentElement.dataset.theme;
    if (currentId) {
      const found = THEMES.find((t) => t.id === currentId);
      if (found) return found;
    }
  }

  try {
    const explicitId = localStorage.getItem("agni_selected_theme_id");
    if (explicitId) {
      const found = THEMES.find((t) => t.id === explicitId);
      if (found) return found;
    }
  } catch (_e) {}

  return rotateToNextTheme();
}

/**
 * Automatically advances to the next theme in the sequence of 15 themes
 * and applies it immediately to the DOM.
 */
export function rotateToNextTheme() {
  let nextIndex = 0;
  try {
    const stored = localStorage.getItem("agni_theme_rotation_idx");
    if (stored !== null) {
      const parsed = parseInt(stored, 10);
      if (!isNaN(parsed)) {
        nextIndex = (parsed + 1) % THEMES.length;
      }
    }
    localStorage.setItem("agni_theme_rotation_idx", nextIndex.toString());
  } catch (_e) {
    nextIndex = 0;
  }

  const selectedTheme = THEMES[nextIndex] || THEMES[0];
  const mode = getCurrentSubthemeMode(selectedTheme.mode);
  applyThemeToDOM(selectedTheme, mode);
  return selectedTheme;
}

/**
 * Applies a theme object and subtheme mode to the DOM root and updates meta tags.
 */
export function applyThemeToDOM(theme, explicitMode = null) {
  if (!theme || !theme.id || typeof document === "undefined") return;
  const root = document.documentElement;

  const mode = explicitMode || getCurrentSubthemeMode(theme.mode);

  root.dataset.theme = theme.id;
  root.dataset.themeMode = mode;
  root.dataset.subtheme = mode;
  root.dataset.themeCategory = theme.category;
  root.dataset.themeAi = theme.category === "ai" ? "true" : "false";

  // Support legacy class helpers for backward compatibility
  if (mode === "light") {
    root.classList.remove("theme-dark");
    root.classList.add("theme-light");
  } else {
    root.classList.remove("theme-light");
    root.classList.add("theme-dark");
  }

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", mode === "light" ? (theme.category === "ai" ? "#f8f9ff" : "#f4f3ec") : theme.bgPreview);
  }
}
