export type HarmonyMode = "random" | "analogous" | "complementary" | "triadic" | "tetradic" | "monochromatic";

export type ColorInfo = {
  hex: string;
  hsl: [number, number, number];
  locked: boolean;
};

export function hslToHex(h: number, s: number, l: number): string {
  s /= 100; l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

export function hexToRgb(hex: string): [number, number, number] {
  return [parseInt(hex.slice(1,3),16), parseInt(hex.slice(3,5),16), parseInt(hex.slice(5,7),16)];
}

export function getLuminance(hex: string): number {
  const [r,g,b] = hexToRgb(hex).map(v => {
    const n = v/255;
    return n <= 0.03928 ? n/12.92 : Math.pow((n+0.055)/1.055, 2.4);
  });
  return 0.2126*r + 0.7152*g + 0.0722*b;
}

export function getTextColor(hex: string): string {
  return getLuminance(hex) > 0.35 ? "#0a1a14" : "#ffffff";
}

export function getColorName(h: number, s: number, l: number): string {
  if (s < 10) {
    if (l < 20) return "ブラック";
    if (l < 40) return "チャコール";
    if (l < 60) return "グレー";
    if (l < 80) return "シルバー";
    return "ホワイト";
  }
  if (l < 20) return "ディープ";
  if (l > 80) return "ペール";
  const hueNames: [number, string][] = [
    [15, "レッド"], [30, "オレンジレッド"], [45, "オレンジ"], [60, "アンバー"],
    [75, "イエロー"], [105, "チャートリューズ"], [150, "グリーン"], [175, "エメラルド"],
    [195, "ティール"], [210, "シアン"], [240, "ブルー"], [260, "インディゴ"],
    [280, "バイオレット"], [300, "パープル"], [330, "マゼンタ"], [345, "ローズ"], [360, "レッド"],
  ];
  const name = hueNames.find(([max]) => h <= max)?.[1] ?? "レッド";
  if (l < 35) return `ダーク${name}`;
  if (s > 75) return `ビビッド${name}`;
  return name;
}

function rnd(min: number, max: number) { return Math.floor(Math.random()*(max-min+1))+min; }

export function generatePalette(mode: HarmonyMode, existing?: ColorInfo[]): ColorInfo[] {
  const count = 5;
  const makeColor = (h: number, s: number, l: number): ColorInfo => ({
    hex: hslToHex(h, s, l), hsl: [h, s, l], locked: false,
  });

  const baseH = rnd(0, 359);
  const baseS = rnd(55, 85);

  let colors: ColorInfo[] = [];

  switch (mode) {
    case "analogous": {
      const spread = rnd(22, 38);
      const baseL = rnd(35, 60);
      for (let i = 0; i < count; i++) {
        const h = (baseH + spread*(i-2)+360)%360;
        colors.push(makeColor(h, baseS-i*3, Math.min(Math.max(baseL+i*6, 25), 75)));
      }
      break;
    }
    case "complementary": {
      const comp = (baseH+180)%360;
      const sets = [[baseH,baseS,35],[baseH,baseS-10,55],[baseH,baseS-20,70],[comp,baseS,45],[comp,baseS-10,60]];
      colors = sets.map(([h,s,l]) => makeColor(h,s,l));
      break;
    }
    case "triadic": {
      const hues = [baseH,(baseH+120)%360,(baseH+240)%360];
      const ls = [45,65,38,70,52];
      for (let i=0;i<count;i++) colors.push(makeColor(hues[i%3], baseS, ls[i]));
      break;
    }
    case "tetradic": {
      const hues = [baseH,(baseH+90)%360,(baseH+180)%360,(baseH+270)%360];
      for (let i=0;i<count;i++) colors.push(makeColor(hues[i%4], baseS, 30+i*10));
      break;
    }
    case "monochromatic": {
      for (let i=0;i<count;i++) colors.push(makeColor(baseH, Math.max(baseS-i*8, 15), 18+i*15));
      break;
    }
    default:
      for (let i=0;i<count;i++) colors.push(makeColor(rnd(0,359),rnd(45,90),rnd(25,70)));
  }

  if (existing) existing.forEach((c,i) => { if (c.locked) colors[i]={...c}; });
  return colors;
}

export const HARMONY_LABELS: Record<HarmonyMode, string> = {
  random:"RANDOM", analogous:"ANALOGOUS", complementary:"COMPLEMENTARY",
  triadic:"TRIADIC", tetradic:"TETRADIC", monochromatic:"MONO",
};

export type SavedPalette = {
  id: string;
  colors: string[];
  savedAt: string;
};
