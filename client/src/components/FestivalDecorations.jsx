import React, { useState, useEffect } from "react";
import { Clock } from "lucide-react";
import { api } from "../api";
import { getCalendarOverview } from "../services/indian-calendar";

/**
 * Cultural SVG Motifs for Indian Festivals
 */
function DiyaMotifSvg() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#ffffff" stroke="#fde68a" strokeWidth="0.8" />
      <path d="M12 3C12 3 9.5 6.5 9.5 8.5C9.5 10 10.5 11.2 12 11.2C13.5 11.2 14.5 10 14.5 8.5C14.5 6.5 12 3 12 3Z" fill="#f59e0b" stroke="#d97706" strokeWidth="1" />
      <path d="M5 13.5C5 17.5 8.1 20.2 12 20.2C15.9 20.2 19 17.5 19 13.5H5Z" fill="#b45309" stroke="#78350f" strokeWidth="1" />
      <circle cx="12" cy="7.5" r="1.3" fill="#ef4444" />
    </svg>
  );
}

function FlowersMotifSvg() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#ffffff" stroke="#fbcfe8" strokeWidth="0.8" />
      <circle cx="12" cy="12" r="3.2" fill="#fde047" stroke="#ca8a04" strokeWidth="1.2" />
      <path d="M12 2C13.5 5 15.5 6 18 6C15.5 8 15 10.5 16 13.5C13.5 12.5 11 13.5 9 16C9 13 7.5 11.5 5 12C7.5 10.5 8 8 7 5.5C9.5 7 11.5 6 12 2Z" fill="#f43f5e" opacity="0.9" />
      <circle cx="12" cy="6" r="2.2" fill="#ec4899" />
      <circle cx="17" cy="9" r="2.2" fill="#db2777" />
      <circle cx="16" cy="15" r="2.2" fill="#e11d48" />
      <circle cx="8" cy="15" r="2.2" fill="#f97316" />
      <circle cx="7" cy="9" r="2.2" fill="#c026d3" />
    </svg>
  );
}

function KitesMotifSvg() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#ffffff" stroke="#fed7aa" strokeWidth="0.8" />
      <path d="M12 3L19 10L12 17L5 10L12 3Z" fill="#f97316" stroke="#c2410c" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M12 3V17" stroke="#ffffff" strokeWidth="1.2" />
      <path d="M5 10C8.5 13 15.5 13 19 10" stroke="#ffffff" strokeWidth="1.2" />
      <path d="M12 17L10 21H14L12 17Z" fill="#ea580c" />
    </svg>
  );
}

function ColorsMotifSvg() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#ffffff" stroke="#e2e8f0" strokeWidth="0.8" />
      <circle cx="7.5" cy="8.5" r="4" fill="#0284c7" opacity="0.85" />
      <circle cx="16.5" cy="9" r="4.2" fill="#db2777" opacity="0.85" />
      <circle cx="12" cy="16" r="4.5" fill="#eab308" opacity="0.9" />
      <circle cx="12" cy="11.5" r="2.8" fill="#7c3aed" />
    </svg>
  );
}

function TricolorMotifSvg() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="2.5" y="4.5" width="19" height="5" rx="1" fill="#ff9933" />
      <rect x="2.5" y="9.5" width="19" height="5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="0.5" />
      <rect x="2.5" y="14.5" width="19" height="5" rx="1" fill="#138808" />
      <circle cx="12" cy="12" r="2.2" fill="none" stroke="#000080" strokeWidth="0.9" />
      <path d="M12 9.8V14.2M9.8 12H14.2" stroke="#000080" strokeWidth="0.6" />
    </svg>
  );
}

function CrescentMotifSvg() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#ffffff" stroke="#a7f3d0" strokeWidth="0.8" />
      <path d="M12 4C7.5 4 4 7.5 4 12C4 16.5 7.5 20 12 20C14.8 20 17.2 18.5 18.6 16.3C15 16.5 11.8 13.5 11.8 9.8C11.8 7.3 13.2 5.1 15.3 4.1C14.3 4 13.1 4 12 4Z" fill="#059669" stroke="#047857" strokeWidth="1" strokeLinejoin="round" />
      <path d="M17.5 6L18.1 7.4L19.5 7.6L18.4 8.5L18.8 9.9L17.5 9.1L16.2 9.9L16.6 8.5L15.5 7.6L16.9 7.4L17.5 6Z" fill="#10b981" />
    </svg>
  );
}

function StarMotifSvg() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#ffffff" stroke="#fef08a" strokeWidth="0.8" />
      <path d="M12 3L14.6 8.8L21 9.5L16.2 13.8L17.6 20L12 16.8L6.4 20L7.8 13.8L3 9.5L9.4 8.8L12 3Z" fill="#eab308" stroke="#ca8a04" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

function FlameMotifSvg() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#ffffff" stroke="#fed7aa" strokeWidth="0.8" />
      <path d="M12 3C12 3 15 6.5 15 9.5C15 11 14 12.5 12 13.5C10 12.5 9 11 9 9.5C9 6.5 12 3 12 3Z" fill="#f97316" />
      <path d="M12 7C15.5 11.5 17 14 17 17C17 19.8 14.8 21 12 21C9.2 21 7 19.8 7 17C7 14 8.5 11.5 12 7Z" fill="#ea580c" opacity="0.9" />
    </svg>
  );
}

function ChakraMotifSvg() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Ashoka Chakra">
      {/* Pristine white circular backing disc ensuring maximum contrast */}
      <circle cx="12" cy="12" r="11" fill="#ffffff" stroke="#bfdbfe" strokeWidth="0.9" />
      
      {/* Outer concentric navy rims */}
      <circle cx="12" cy="12" r="8.8" stroke="#000080" strokeWidth="1.3" fill="none" />
      <circle cx="12" cy="12" r="9.7" stroke="#000080" strokeWidth="0.6" strokeDasharray="0.6 1.95" fill="none" />
      
      {/* 24 Authentic Indian Ashoka Chakra Spokes */}
      <g stroke="#000080" strokeWidth="0.75" strokeLinecap="round">
        <line x1="3.2" y1="12" x2="20.8" y2="12" />
        <line x1="3.5" y1="9.72" x2="20.5" y2="14.28" />
        <line x1="4.38" y1="7.6" x2="19.62" y2="16.4" />
        <line x1="5.78" y1="5.78" x2="18.22" y2="18.22" />
        <line x1="7.6" y1="4.38" x2="16.4" y2="19.62" />
        <line x1="9.72" y1="3.5" x2="14.28" y2="20.5" />
        <line x1="12" y1="3.2" x2="12" y2="20.8" />
        <line x1="14.28" y1="3.5" x2="9.72" y2="20.5" />
        <line x1="16.4" y1="4.38" x2="7.6" y2="19.62" />
        <line x1="18.22" y1="5.78" x2="5.78" y2="18.22" />
        <line x1="19.62" y1="7.6" x2="4.38" y2="16.4" />
        <line x1="20.5" y1="9.72" x2="3.5" y2="14.28" />
      </g>
      
      {/* Central Hub & Point */}
      <circle cx="12" cy="12" r="2.2" fill="#000080" />
      <circle cx="12" cy="12" r="0.8" fill="#ffffff" />
    </svg>
  );
}

const MOTIF_COMPONENTS = {
  diya: DiyaMotifSvg,
  flowers: FlowersMotifSvg,
  kites: KitesMotifSvg,
  colors: ColorsMotifSvg,
  tricolor: TricolorMotifSvg,
  crescent: CrescentMotifSvg,
  star: StarMotifSvg,
  flame: FlameMotifSvg,
  chakra: ChakraMotifSvg,
};

/**
 * Dynamic Indian Festival Announcement Banner Component
 */
export function FestiveBanner() {
  const [calendarData, setCalendarData] = useState(() => getCalendarOverview());
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let isMounted = true;
    api("/calendar/status")
      .then((res) => {
        if (isMounted && res) {
          setCalendarData(res);
        }
      })
      .catch(() => {
        // Safe offline fallback already present in state
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const activeFestival = calendarData?.activeFestival || {
    id: "everyday-special",
    name: "AGNI Rural Welfare & Empowerment",
    culturalMotif: "flame",
    greeting: "Spreading Joy Through Community Welfare & Service",
    socialMessage: "AGNI Rural Welfare Society actively conducts grassroots education, healthcare camps, youth leadership, and women empowerment across West Bengal.",
  };
  const customMessage = calendarData?.settings?.customMessage || "";

  const istFormattedTime = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(now);

  const MotifComponent = MOTIF_COMPONENTS[activeFestival.culturalMotif] || FlameMotifSvg;

  return (
    <aside
      className="festive-banner-root"
      role="region"
      aria-label={`Announcement & IST Clock: ${activeFestival.name}`}
    >
      <div className="festive-banner">
        <div className="festive-banner-inner">
          <div className="festive-banner-content">
            <div
              className={`festive-motif-badge motif-${activeFestival.culturalMotif || "flame"}`}
              style={
                activeFestival.culturalMotif === "chakra"
                  ? {
                      background: "#ffffff",
                      borderColor: "#1d4ed8",
                      borderWidth: "2px",
                      borderStyle: "solid",
                      boxShadow: "0 4px 14px rgba(29, 78, 216, 0.35)",
                    }
                  : undefined
              }
              aria-label={activeFestival.name}
              role="img"
            >
              {activeFestival.imageUrl ? (
                <img
                  src={activeFestival.imageUrl}
                  alt={activeFestival.name}
                  style={{ width: "100%", height: "100%", objectFit: "contain" }}
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                <MotifComponent />
              )}
            </div>
            <div className="festive-text-wrap">
              <div className="festive-headline">
                <span className="festive-greeting-text">{activeFestival.greeting}</span>
                <span className="festive-name-tag">{activeFestival.name}</span>
              </div>
              <div className="festive-message" title={activeFestival.socialMessage}>
                {activeFestival.socialMessage}
              </div>
              {customMessage && (
                <div className="festive-custom-alert">
                  📢 <strong>Notice:</strong> {customMessage}
                </div>
              )}
            </div>
          </div>
          <div className="festive-actions">
            <div
              className="festive-ist-clock"
              aria-label="Current Indian Standard Time (IST)"
              aria-live="off"
            >
              <Clock size={14} className="festive-clock-icon" aria-hidden="true" />
              <span className="festive-clock-time">{istFormattedTime}</span>
              <span className="festive-clock-tz">IST</span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}

