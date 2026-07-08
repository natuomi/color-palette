"use client";

import { useState, useCallback, useEffect } from "react";
import type { LogoStyle } from "@/lib/svgGen";
import { generateSVGLogo, LOGO_STYLE_LABELS } from "@/lib/svgGen";
import AnimatedLogo from "./AnimatedLogo";

const STYLES: LogoStyle[] = ["geo", "blob", "grid", "arc"];

type Props = {
  colors: string[];
  onClose: () => void;
};

export default function LogoPanel({ colors, onClose }: Props) {
  const [style, setStyle] = useState<LogoStyle>("geo");
  const [staticSvgs, setStaticSvgs] = useState<string[]>([]);
  const [selected, setSelected] = useState(0);
  const [mode, setMode] = useState<"animate" | "static">("animate");
  const [copied, setCopied] = useState(false);

  const generateStatic = useCallback((s: LogoStyle, cols: string[]) => {
    setStaticSvgs(Array.from({ length: 6 }, () => generateSVGLogo(cols, s)));
    setSelected(0);
  }, []);

  useEffect(() => { generateStatic(style, colors); }, [style, colors, generateStatic]);

  const downloadSVG = () => {
    const svg = staticSvgs[selected];
    if (!svg) return;
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `logo-${style}-${Date.now()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copySVGCode = async () => {
    await navigator.clipboard.writeText(staticSvgs[selected] ?? "");
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  const glass = {
    background:"rgba(255,255,255,0.92)",
    backdropFilter:"blur(24px)",
    WebkitBackdropFilter:"blur(24px)",
    border:"1px solid rgba(255,255,255,0.9)",
  } as React.CSSProperties;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center px-4 pb-4 sm:pb-0"
      style={{ background:"rgba(26,48,40,0.5)", backdropFilter:"blur(8px)" }}
      onClick={onClose}>
      <div
        className="w-full max-w-md rounded-3xl p-6 flex flex-col gap-4"
        style={{ ...glass, boxShadow:"0 24px 80px rgba(26,48,40,0.25)" }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-black text-xl tracking-tight" style={{ color:"#1a3028" }}>LOGO GEN</h2>
            <p className="text-xs mt-0.5" style={{ color:"#5BB8A3" }}>SVG アニメーション生成</p>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-black/5 transition-colors text-xl"
            style={{ color:"rgba(45,80,69,0.35)" }}>×</button>
        </div>

        {/* Style + mode toggle */}
        <div className="flex items-center gap-2">
          <div className="flex gap-1 flex-1 p-1 rounded-xl" style={{ background:"rgba(91,184,163,0.1)" }}>
            {STYLES.map(s => (
              <button key={s} onClick={() => setStyle(s)}
                className="flex-1 py-1.5 rounded-lg font-black uppercase transition-all"
                style={{
                  background: style===s ? "#5BB8A3" : "transparent",
                  color: style===s ? "#fff" : "#2d5045",
                  fontSize:9, letterSpacing:"0.08em",
                }}>
                {LOGO_STYLE_LABELS[s]}
              </button>
            ))}
          </div>

          {/* Animate / Static toggle */}
          <button
            onClick={() => setMode(m => m==="animate" ? "static" : "animate")}
            className="h-9 px-3 rounded-xl text-xs font-bold transition-all hover:scale-105"
            style={{
              background: mode==="animate" ? "rgba(91,184,163,0.15)" : "rgba(91,184,163,0.07)",
              color: mode==="animate" ? "#3a8a78" : "#2d5045",
              border: mode==="animate" ? "1px solid rgba(91,184,163,0.3)" : "1px solid transparent",
            }}>
            {mode==="animate" ? "▶ ANIM" : "◼ STATIC"}
          </button>
        </div>

        {/* Main display */}
        {mode === "animate" ? (
          /* Live animation preview */
          <div className="flex flex-col items-center gap-3">
            <div className="rounded-3xl overflow-hidden"
              style={{ boxShadow:"0 8px 32px rgba(26,48,40,0.15)", border:"2px solid rgba(255,255,255,0.8)" }}>
              <AnimatedLogo colors={colors} style={style} size={220} />
            </div>
            <p className="text-xs" style={{ color:"rgba(45,80,69,0.45)" }}>
              リアルタイム rAF アニメーション
            </p>
          </div>
        ) : (
          /* Static grid of 6 */
          <div className="grid grid-cols-3 gap-2">
            {staticSvgs.map((svg, i) => (
              <button key={i} onClick={() => setSelected(i)}
                className="rounded-2xl overflow-hidden transition-all hover:scale-105 aspect-square"
                style={{
                  outline: selected===i ? "2.5px solid #5BB8A3" : "2.5px solid transparent",
                  outlineOffset:2,
                  boxShadow: selected===i ? "0 4px 16px rgba(91,184,163,0.3)" : "none",
                }}
                dangerouslySetInnerHTML={{ __html: svg }}
              />
            ))}
          </div>
        )}

        {/* Controls */}
        <div className="flex gap-2">
          {mode === "static" && (
            <button onClick={() => generateStatic(style, colors)}
              className="h-10 px-4 rounded-xl font-black uppercase text-white text-xs tracking-widest transition-all hover:opacity-90 active:scale-95"
              style={{ background:"#5BB8A3", boxShadow:"0 3px 12px rgba(91,184,163,0.4)" }}>
              ↻ 再生成
            </button>
          )}

          <button onClick={downloadSVG}
            className="flex-1 h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all hover:scale-105"
            style={{ background:"rgba(91,184,163,0.1)", color:"#2d5045" }}>
            <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
            </svg>
            SVG 保存
          </button>

          <button onClick={copySVGCode}
            className="flex-1 h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all hover:scale-105"
            style={{
              background: copied ? "rgba(91,184,163,0.2)" : "rgba(91,184,163,0.1)",
              color: copied ? "#3a8a78" : "#2d5045",
            }}>
            {copied ? "✓ コピー済" : (
              <>
                <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/>
                </svg>
                コード
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
