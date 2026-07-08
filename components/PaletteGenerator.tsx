"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { HarmonyMode, ColorInfo, SavedPalette } from "@/lib/colorUtils";
import { generatePalette, getTextColor, getColorName, HARMONY_LABELS } from "@/lib/colorUtils";
import { loadSaved, savePalette, deletePalette } from "@/lib/storage";
import LogoPanel from "./LogoPanel";

const MODES: HarmonyMode[] = ["random","analogous","complementary","triadic","tetradic","monochromatic"];
const MODE_JP: Record<HarmonyMode, string> = {
  random:"ランダム", analogous:"アナログ", complementary:"補色",
  triadic:"トライアド", tetradic:"テトラード", monochromatic:"モノクロ",
};

type CopyFormat = "hex" | "css";

export default function PaletteGenerator() {
  const [mode, setMode] = useState<HarmonyMode>("random");
  const [colors, setColors] = useState<ColorInfo[]>([]);
  const [saved, setSaved] = useState<SavedPalette[]>([]);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);
  const [genKey, setGenKey] = useState(0);
  const [copyFormat, setCopyFormat] = useState<CopyFormat>("hex");
  const [showLogo, setShowLogo] = useState(false);
  const savedRef = useRef<HTMLDivElement>(null);

  const generate = useCallback((m: HarmonyMode, existing?: ColorInfo[]) => {
    setColors(generatePalette(m, existing));
    setGenKey(k => k + 1);
  }, []);

  useEffect(() => { generate("random"); setSaved(loadSaved()); }, [generate]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.code === "Space" && e.target === document.body) { e.preventDefault(); generate(mode, colors); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [mode, colors, generate]);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (showSaved && savedRef.current && !savedRef.current.contains(e.target as Node)) setShowSaved(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [showSaved]);

  const toggleLock = (i: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setColors(prev => prev.map((c,idx) => idx===i ? {...c,locked:!c.locked} : c));
  };

  const copy = async (text: string, isAll = false) => {
    await navigator.clipboard.writeText(text);
    if (isAll) { setCopiedAll(true); setTimeout(() => setCopiedAll(false), 1500); }
    else { setCopiedHex(text); setTimeout(() => setCopiedHex(null), 1400); }
  };

  const copyAll = () => {
    const text = copyFormat === "hex"
      ? colors.map(c => c.hex.toUpperCase()).join("  ")
      : colors.map((c,i) => `--color-${i+1}: ${c.hex};`).join("\n");
    copy(text, true);
  };

  const handleSave = () => {
    savePalette({ id: Math.random().toString(36).slice(2), colors: colors.map(c=>c.hex), savedAt: new Date().toISOString() });
    setSaved(loadSaved());
  };

  const loadPalette = (p: SavedPalette) => {
    setColors(p.colors.map(hex => ({ hex, hsl:[0,0,0] as [number,number,number], locked:false })));
    setShowSaved(false);
  };

  if (colors.length === 0) return null;

  const glass = {
    background:"rgba(255,255,255,0.58)",
    backdropFilter:"blur(14px)",
    WebkitBackdropFilter:"blur(14px)",
    border:"1px solid rgba(255,255,255,0.78)",
  } as React.CSSProperties;

  return (
    <div className="flex flex-col" style={{ height:"100dvh" }}>

      {/* ── Header ── */}
      <div className="flex items-center justify-between px-5 pt-5 pb-3 flex-shrink-0">
        <div className="flex items-baseline gap-3">
          <h1 className="text-2xl font-black tracking-tight" style={{ color:"#1a3028" }}>PALETTE</h1>
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
            style={{ background:"rgba(91,184,163,0.15)", color:"#3a8a78" }}>
            {MODE_JP[mode]}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Logo Gen */}
          <button onClick={() => setShowLogo(true)}
            className="h-8 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all hover:scale-105 active:scale-95 tracking-widest uppercase"
            style={{ background:"#5BB8A3", color:"#fff" }}>
            LOGO
          </button>

          {/* Save */}
          <button onClick={handleSave}
            className="h-8 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all hover:scale-105 active:scale-95"
            style={{ ...glass, color:"#2d5045" }}>
            <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/>
            </svg>
            保存
          </button>

          {/* History */}
          <div className="relative" ref={savedRef}>
            <button onClick={() => setShowSaved(v=>!v)}
              className="h-8 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all hover:scale-105 active:scale-95"
              style={{ ...glass, color:"#2d5045" }}>
              履歴
              {saved.length > 0 && (
                <span className="w-4 h-4 rounded-full text-white flex items-center justify-center"
                  style={{ background:"#5BB8A3", fontSize:8, fontWeight:900 }}>
                  {saved.length}
                </span>
              )}
            </button>

            {showSaved && (
              <div className="dropdown-animate absolute right-0 top-10 w-72 rounded-2xl p-4 flex flex-col gap-3 z-50"
                style={{
                  background:"rgba(255,255,255,0.96)", backdropFilter:"blur(20px)",
                  border:"1px solid rgba(255,255,255,0.9)", boxShadow:"0 16px 56px rgba(26,48,40,0.18)",
                }}>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-black tracking-widest uppercase" style={{ color:"#1a3028" }}>SAVED</p>
                  <button onClick={() => setShowSaved(false)} className="text-lg leading-none" style={{ color:"rgba(45,80,69,0.3)" }}>×</button>
                </div>
                {saved.length === 0 ? (
                  <p className="text-xs text-center py-5" style={{ color:"#2d5045", opacity:0.35 }}>まだ保存なし</p>
                ) : (
                  <div className="flex flex-col gap-1.5 max-h-60 overflow-y-auto">
                    {saved.map(p => (
                      <div key={p.id} className="flex items-center gap-2 group">
                        <button onClick={() => loadPalette(p)}
                          className="flex flex-1 rounded-xl overflow-hidden transition-all hover:scale-[1.02] hover:shadow-md"
                          style={{ height:34 }}>
                          {p.colors.map((hex,i) => <div key={i} className="flex-1" style={{ background:hex }} />)}
                        </button>
                        <button onClick={() => { deletePalette(p.id); setSaved(loadSaved()); }}
                          className="opacity-0 group-hover:opacity-100 text-base transition-opacity"
                          style={{ color:"rgba(45,80,69,0.4)" }}>×</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Strips + Hex row as one unit ── */}
      <div className="mx-5 flex-1 flex flex-col min-h-0"
        style={{ borderRadius:24, overflow:"hidden", boxShadow:"0 10px 56px rgba(26,48,40,0.2), 0 2px 6px rgba(0,0,0,0.06)", border:"2px solid rgba(255,255,255,0.75)" }}>

        {/* Strips */}
        <div className="flex flex-1 min-h-0">
          {colors.map((color, i) => {
            const text = getTextColor(color.hex);
            const isHov = hovered === i;
            const [h,s,l] = color.hsl;

            return (
              <div
                key={`${genKey}-${i}`}
                className="strip-animate relative flex flex-col justify-between cursor-pointer"
                style={{
                  flex: isHov ? 2.6 : 1,
                  background: color.hex,
                  transition:"flex 0.4s cubic-bezier(0.4,0,0.2,1)",
                  padding:"14px 0 12px",
                }}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => copy(color.hex)}
              >
                {/* Vignette overlay */}
                <div className="absolute inset-0 pointer-events-none"
                  style={{ background:"linear-gradient(to bottom, rgba(0,0,0,0.08) 0%, transparent 30%, transparent 70%, rgba(0,0,0,0.1) 100%)" }} />

                {/* Top: index + lock */}
                <div className="relative flex items-center justify-between px-3">
                  <span style={{ color:text, opacity:0.4, fontSize:9, fontWeight:900, letterSpacing:"0.12em" }}>
                    {String(i+1).padStart(2,"0")}
                  </span>
                  <button onClick={e=>toggleLock(i,e)}
                    className="w-6 h-6 rounded-md flex items-center justify-center transition-all duration-200"
                    style={{
                      background:"rgba(0,0,0,0.14)",
                      opacity: color.locked || isHov ? 1 : 0,
                      transform: color.locked || isHov ? "scale(1)" : "scale(0.7)",
                    }}>
                    {color.locked ? (
                      <svg width="10" height="10" fill={text} viewBox="0 0 24 24">
                        <path d="M12 1C9.24 1 7 3.24 7 6v1H5a2 2 0 00-2 2v11a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-2V6c0-2.76-2.24-5-5-5zm0 2c1.66 0 3 1.34 3 3v1H9V6c0-1.66 1.34-3 3-3zm0 9a2 2 0 110 4 2 2 0 010-4z"/>
                      </svg>
                    ) : (
                      <svg width="10" height="10" fill={text} opacity="0.5" viewBox="0 0 24 24">
                        <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6h2c0-1.66 1.34-3 3-3s3 1.34 3 3v2H6a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V10a2 2 0 00-2-2z"/>
                      </svg>
                    )}
                  </button>
                </div>

                {/* Center */}
                <div className="relative flex flex-col items-center justify-center flex-1 gap-2 px-2">
                  {copiedHex === color.hex ? (
                    <span style={{ color:text, fontSize:10, fontWeight:900, letterSpacing:"0.2em" }}>COPIED!</span>
                  ) : (
                    <>
                      <span style={{
                        color:text,
                        opacity: isHov ? 1 : 0.5,
                        fontSize: isHov ? 12 : 9,
                        fontWeight:800,
                        letterSpacing:"0.16em",
                        writingMode:"vertical-rl",
                        textOrientation:"mixed",
                        transform:"rotate(180deg)",
                        transition:"opacity 0.3s, font-size 0.3s",
                        whiteSpace:"nowrap",
                      }}>
                        {color.hex.toUpperCase()}
                      </span>
                      {isHov && (
                        <span style={{
                          color:text, opacity:0.5, fontSize:8, fontWeight:700,
                          letterSpacing:"0.14em", textTransform:"uppercase",
                          writingMode:"vertical-rl", transform:"rotate(180deg)",
                        }}>
                          {getColorName(h,s,l)}
                        </span>
                      )}
                    </>
                  )}
                </div>

                {/* Bottom: HSL */}
                <div className="relative px-3 overflow-hidden transition-all duration-300"
                  style={{ maxHeight: isHov ? 68 : 0, opacity: isHov ? 1 : 0 }}>
                  {[["H",`${Math.round(h)}°`],["S",`${Math.round(s)}%`],["L",`${Math.round(l)}%`]].map(([k,v])=>(
                    <div key={k} className="flex justify-between mb-1">
                      <span style={{ color:text, opacity:0.38, fontSize:8, fontWeight:700 }}>{k}</span>
                      <span style={{ color:text, fontSize:8, fontWeight:900 }}>{v}</span>
                    </div>
                  ))}
                </div>

                {/* Lock bottom bar */}
                {color.locked && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5"
                    style={{ background:`rgba(${getTextColor(color.hex)==="#ffffff"?"255,255,255":"0,0,0"},0.4)` }} />
                )}
              </div>
            );
          })}
        </div>

        {/* Hex row — fused to strips */}
        <div className="flex" style={{ background:"rgba(255,255,255,0.72)", backdropFilter:"blur(8px)" }}>
          {colors.map((c,i) => (
            <button key={i} onClick={() => copy(c.hex)}
              className="flex-1 flex flex-col items-center justify-center py-2.5 gap-1 transition-colors"
              style={{ borderRight: i<4 ? "1px solid rgba(255,255,255,0.6)" : "none" }}
              onMouseEnter={e => (e.currentTarget.style.background="rgba(255,255,255,0.4)")}
              onMouseLeave={e => (e.currentTarget.style.background="transparent")}
            >
              <div className="w-4 h-4 rounded" style={{ background:c.hex, boxShadow:"0 1px 4px rgba(0,0,0,0.15)" }} />
              <span style={{ fontSize:8, fontWeight:800, color:"#1a3028", fontFamily:"monospace", letterSpacing:"0.05em" }}>
                {c.hex.toUpperCase()}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Controls ── */}
      <div className="px-5 pt-3 pb-5 flex flex-col gap-2.5 flex-shrink-0">

        {/* Mode row */}
        <div className="flex rounded-xl p-1 gap-0.5"
          style={{ ...glass }}>
          {MODES.map(m => (
            <button key={m} onClick={() => { setMode(m); generate(m, colors); }}
              className="flex-1 py-1.5 rounded-lg font-black uppercase transition-all"
              style={{
                background: mode===m ? "#5BB8A3" : "transparent",
                color: mode===m ? "#fff" : "#2d5045",
                opacity: mode===m ? 1 : 0.55,
                fontSize:8, letterSpacing:"0.06em",
              }}>
              {HARMONY_LABELS[m]}
            </button>
          ))}
        </div>

        {/* Generate + Copy all */}
        <div className="flex gap-2">
          <button onClick={() => generate(mode, colors)}
            className="flex-1 py-3 rounded-2xl font-black tracking-widest uppercase text-white transition-all hover:opacity-90 active:scale-[0.98] flex items-center justify-center gap-2"
            style={{ background:"#5BB8A3", boxShadow:"0 4px 20px rgba(91,184,163,0.4)", fontSize:12 }}>
            <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
            </svg>
            GENERATE
            <span className="font-normal opacity-50 text-xs normal-case tracking-normal">Space</span>
          </button>

          {/* Copy all toggle + button */}
          <div className="flex rounded-2xl overflow-hidden" style={{ ...glass }}>
            <button
              onClick={copyAll}
              className="px-4 font-bold text-xs flex items-center gap-1.5 transition-colors hover:bg-white/40"
              style={{ color: copiedAll ? "#5BB8A3" : "#2d5045" }}>
              {copiedAll ? "✓ コピー" : (
                <>
                  <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/>
                  </svg>
                  全コピー
                </>
              )}
            </button>
            <div style={{ width:1, background:"rgba(91,184,163,0.2)" }} />
            <button
              onClick={() => setCopyFormat(f => f==="hex"?"css":"hex")}
              className="px-3 font-black text-xs transition-colors hover:bg-white/40"
              style={{ color:"#5BB8A3", fontSize:8, letterSpacing:"0.08em" }}>
              {copyFormat.toUpperCase()}
            </button>
          </div>
        </div>
      </div>

      {showLogo && (
        <LogoPanel colors={colors.map(c => c.hex)} onClose={() => setShowLogo(false)} />
      )}
    </div>
  );
}
