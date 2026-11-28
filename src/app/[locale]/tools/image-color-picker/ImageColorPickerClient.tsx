"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { trackEvent } from "@/lib/analytics";
import { SeasonPicker } from "@/components/SeasonPicker";
import { LOCALE_TO_REPORT_LANG, MY_SEASON_KEY, isSeasonSlug, seasonPalette, type SeasonSlug } from "@/lib/color-report";
import {
  applyGains,
  extractDominantColors,
  gainsFromNeutral,
  hexToRgb,
  rankSeasons,
  rgbToHex,
  scoreColor,
  type DominantColor,
  type Gains,
  type Rgb,
} from "@/lib/color-fit";
import { POSITIVE_REASONS, TIER_STYLE } from "@/lib/fit-style";
import { useReportMessages } from "@/lib/report-messages";

/** 画布的最长边：够精细，又不会让大图占太多内存 */
const MAX_SIDE = 1200;
/** 提取主色时缩到的最长边（几千个像素足够，保证速度） */
const SAMPLE_SIDE = 80;
/** 取色时取点周围多大范围的平均值（半径，像素）：9×9，避免单个噪点误导 */
const PICK_RADIUS = 4;
/** 放大镜：显示的原图范围（像素）和放大镜直径（CSS 像素） */
const LOUPE_SPAN = 15;
const LOUPE_SIZE = 96;
const RECENT_LIMIT = 8;

type Mode = "pick" | "calibrate";

export function ImageColorPickerClient({ locale }: { locale: string }) {
  const t = useTranslations("imageColorPicker");
  const scan = useTranslations("scan");
  const reportLang = LOCALE_TO_REPORT_LANG[locale] ?? "en";
  const messages = useReportMessages(reportLang);

  const [season, setSeason] = useState<SeasonSlug | null>(null);
  const [picking, setPicking] = useState(false);
  const [ready, setReady] = useState(false);

  const [hasImage, setHasImage] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [palette, setPalette] = useState<DominantColor[]>([]);
  const [mode, setMode] = useState<Mode>("pick");
  const [gains, setGains] = useState<Gains | null>(null);
  const [calibrateNotice, setCalibrateNotice] = useState(false);
  // 选中的颜色用「原始像素值」保存，白平衡增益在显示和评分时才套用，这样随时校正 / 重置都不用重新取色
  const [selected, setSelected] = useState<Rgb | null>(null);
  const [recent, setRecent] = useState<Rgb[]>([]);
  const [copied, setCopied] = useState(false);
  const [loupe, setLoupe] = useState<{ x: number; y: number } | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loupeCanvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const activeRef = useRef(false);
  const selectedRef = useRef<Rgb | null>(null);
  const loadedRef = useRef(false);

  // 季型来源：链接参数 > 浏览器里记住的上一次报告结果；都没有就先不选，用户可以随时点「选择」
  useEffect(() => {
    let found: SeasonSlug | null = null;
    try {
      const fromUrl = new URLSearchParams(window.location.search).get("season");
      if (isSeasonSlug(fromUrl)) found = fromUrl;
      else {
        const stored = localStorage.getItem(MY_SEASON_KEY);
        if (isSeasonSlug(stored)) found = stored;
      }
    } catch {
      /* 隐私模式读不到 localStorage 时让用户手选 */
    }
    // localStorage 只能在水合之后读，所以必须在 effect 里设置
    /* eslint-disable react-hooks/set-state-in-effect */
    setSeason(found);
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const chooseSeason = useCallback((slug: SeasonSlug) => {
    setSeason(slug);
    setPicking(false);
    try {
      localStorage.setItem(MY_SEASON_KEY, slug);
    } catch {
      /* ignore */
    }
    trackEvent("color_picker_season_selected", { season: slug });
  }, []);

  // ---- 载入图片：只在浏览器里解码和读像素，不上传 ----
  const loadFile = useCallback((file: File | undefined | null) => {
    if (!file || !file.type.startsWith("image/")) {
      if (file) setLoadError(true);
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d", { willReadFrequently: true });
      if (!canvas || !ctx || !img.naturalWidth || !img.naturalHeight) {
        setLoadError(true);
        return;
      }
      const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const small = document.createElement("canvas");
      const k = Math.min(1, SAMPLE_SIDE / Math.max(canvas.width, canvas.height));
      small.width = Math.max(1, Math.round(canvas.width * k));
      small.height = Math.max(1, Math.round(canvas.height * k));
      const sctx = small.getContext("2d", { willReadFrequently: true });
      if (!sctx) {
        setLoadError(true);
        return;
      }
      sctx.drawImage(canvas, 0, 0, small.width, small.height);
      const dominant = extractDominantColors(sctx.getImageData(0, 0, small.width, small.height).data, 6);

      setPalette(dominant);
      setSelected(dominant[0] ? (hexToRgb(dominant[0].hex) ?? null) : null);
      selectedRef.current = null;
      setRecent([]);
      setGains(null);
      setMode("pick");
      setLoadError(false);
      setHasImage(true);
      loadedRef.current = true;
      trackEvent("color_picker_image_loaded", { has_season: Boolean(season) });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setLoadError(true);
    };
    img.src = url;
  }, [season]);

  // 粘贴图片（Ctrl/⌘+V）
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const item = Array.from(event.clipboardData?.items ?? []).find((i) => i.type.startsWith("image/"));
      const file = item?.getAsFile();
      if (file) loadFile(file);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [loadFile]);

  // ---- 在照片上取色 ----
  const locate = useCallback((event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const px = Math.min(Math.max(event.clientX - rect.left, 0), rect.width);
    const py = Math.min(Math.max(event.clientY - rect.top, 0), rect.height);
    return {
      px,
      py,
      x: Math.min(canvas.width - 1, Math.floor((px / rect.width) * canvas.width)),
      y: Math.min(canvas.height - 1, Math.floor((py / rect.height) * canvas.height)),
    };
  }, []);

  const sampleAt = useCallback((x: number, y: number): Rgb | null => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    if (!canvas || !ctx) return null;
    const sx = Math.max(0, x - PICK_RADIUS);
    const sy = Math.max(0, y - PICK_RADIUS);
    const sw = Math.min(canvas.width, x + PICK_RADIUS + 1) - sx;
    const sh = Math.min(canvas.height, y + PICK_RADIUS + 1) - sy;
    if (sw <= 0 || sh <= 0) return null;
    const data = ctx.getImageData(sx, sy, sw, sh).data;
    let r = 0;
    let g = 0;
    let b = 0;
    const n = data.length / 4;
    for (let i = 0; i < data.length; i += 4) {
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
    }
    return [r / n, g / n, b / n];
  }, []);

  const paintLoupe = useCallback((x: number, y: number) => {
    const canvas = canvasRef.current;
    const lens = loupeCanvasRef.current;
    const lctx = lens?.getContext("2d");
    if (!canvas || !lens || !lctx) return;
    lctx.imageSmoothingEnabled = false;
    lctx.fillStyle = "#fff";
    lctx.fillRect(0, 0, lens.width, lens.height);
    const half = Math.floor(LOUPE_SPAN / 2);
    lctx.drawImage(canvas, x - half, y - half, LOUPE_SPAN, LOUPE_SPAN, 0, 0, lens.width, lens.height);
  }, []);

  const updateAt = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>, commit: boolean) => {
      const spot = locate(event);
      if (!spot) return;
      setLoupe({ x: spot.px, y: spot.py });
      paintLoupe(spot.x, spot.y);
      if (commit) {
        const rgb = sampleAt(spot.x, spot.y);
        if (rgb) {
          selectedRef.current = rgb;
          setSelected(rgb);
        }
      }
    },
    [locate, paintLoupe, sampleAt],
  );

  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!hasImage) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    if (mode === "calibrate") {
      const spot = locate(event);
      const rgb = spot ? sampleAt(spot.x, spot.y) : null;
      const found = rgb ? gainsFromNeutral(rgb) : null;
      if (found) {
        setGains(found);
        setMode("pick");
        setCalibrateNotice(false);
        trackEvent("color_picker_calibrated");
      } else {
        setCalibrateNotice(true);
      }
      return;
    }
    activeRef.current = true;
    updateAt(event, true);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!hasImage || mode !== "pick") return;
    // 鼠标悬停时也显示放大镜；手指 / 按下时才取色
    if (activeRef.current) updateAt(event, true);
    else if (event.pointerType === "mouse") updateAt(event, false);
  };

  const endPick = () => {
    const was = activeRef.current;
    activeRef.current = false;
    setLoupe(null);
    const rgb = selectedRef.current;
    if (was && rgb) {
      const hex = rgbToHex(rgb);
      setRecent((prev) => [rgb, ...prev.filter((c) => rgbToHex(c) !== hex)].slice(0, RECENT_LIMIT));
      trackEvent("color_picker_color_picked", { has_season: Boolean(season), calibrated: Boolean(gains) });
    }
  };

  const pickFromList = (rgb: Rgb) => {
    selectedRef.current = null;
    setSelected(rgb);
  };

  const final = useMemo(() => (selected ? applyGains(selected, gains) : null), [selected, gains]);
  const finalHex = final ? rgbToHex(final) : null;
  const fit = useMemo(() => (season && finalHex ? scoreColor(season, finalHex) : null), [season, finalHex]);
  const leaning = useMemo(() => (!season && finalHex ? rankSeasons(finalHex).slice(0, 3) : []), [season, finalHex]);

  const copyHex = async () => {
    if (!finalHex) return;
    try {
      await navigator.clipboard.writeText(finalHex);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* 剪贴板不可用就算了 */
    }
  };

  const seasonNames = messages?.seasons;
  const seasonName = (slug: SeasonSlug) => seasonNames?.[slug]?.name ?? seasonPalette(slug)?.name ?? slug;
  const colorName = (group: "best" | "neutral", index: number) =>
    seasonNames?.[season ?? ""]?.[`${group === "best" ? "bc" : "nc"}${index}`] ??
    (season ? seasonPalette(season)?.[group === "best" ? "bestColors" : "neutrals"][index]?.name : "") ??
    "";

  const familyNames = {
    spring: messages?.ui.family_spring ?? "Spring",
    summer: messages?.ui.family_summer ?? "Summer",
    autumn: messages?.ui.family_autumn ?? "Autumn",
    winter: messages?.ui.family_winter ?? "Winter",
  };

  // 放大镜在容器里的位置：默认在手指 / 光标上方，靠近顶部时翻到下方
  const loupeStyle = loupe
    ? {
        left: loupe.x - LOUPE_SIZE / 2,
        top: loupe.y - LOUPE_SIZE - 28 < 0 ? loupe.y + 28 : loupe.y - LOUPE_SIZE - 28,
      }
    : undefined;

  const score = fit ? Math.max(0, Math.min(100, fit.score)) : 0;
  const tierStyle = fit ? TIER_STYLE[fit.tier] : null;

  return (
    <section className="report-root py-10 sm:py-16">
      <div className="mx-auto max-w-5xl px-4">
        <p className="rp-label text-center">Belle AI</p>
        <h1 className="report-serif mx-auto mt-2 max-w-3xl text-center text-3xl font-semibold leading-tight text-foreground sm:text-4xl">
          {t("title")}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-center text-sm leading-relaxed text-muted-foreground">{t("subtitle")}</p>
        <div className="rp-rule mx-auto mt-6 max-w-xs" />

        {/* 季型 */}
        {ready && (
          <div className="mx-auto mt-8 max-w-xl">
            {picking ? (
              <SeasonPicker
                title={scan("seasonPick")}
                names={seasonNames}
                familyNames={familyNames}
                selected={season}
                onPick={chooseSeason}
                unknownText={scan("seasonUnknown")}
                unknownCta={scan("seasonUnknownCta")}
              />
            ) : (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3">
                <div className="min-w-0">
                  <p className="rp-label">{scan("seasonLabel")}</p>
                  <p className="report-serif mt-0.5 truncate text-lg font-semibold">
                    {season ? seasonName(season) : t("seasonNotSet")}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {season && (
                    <div className="hidden gap-1 sm:flex" aria-hidden>
                      {(seasonPalette(season)?.bestColors ?? []).slice(0, 5).map((c) => (
                        <span key={c.hex} className="h-5 w-5 rounded-full border border-black/10" style={{ backgroundColor: c.hex }} />
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setPicking(true)}
                    className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:border-primary hover:text-primary"
                  >
                    {season ? scan("changeSeason") : t("seasonChoose")}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 没有图片：上传区 */}
        {!hasImage && (
          <div
            className={`mx-auto mt-6 max-w-xl rounded-2xl border-2 border-dashed bg-card p-8 text-center transition ${
              dragOver ? "border-primary bg-primary/5" : "border-border"
            }`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              loadFile(e.dataTransfer.files?.[0]);
            }}
          >
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
            >
              <ImageIcon />
              {t("upload")}
            </button>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{t("dropHint")}</p>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t("privacy")}</p>
            {loadError && (
              <p className="mt-4 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs leading-relaxed text-rose-900" role="alert">
                {t("errUnreadable")}
              </p>
            )}
          </div>
        )}

        {/* 照片 + 结果 */}
        <div className={hasImage ? "mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]" : "hidden"}>
          <div className="min-w-0">
            <div className="overflow-hidden rounded-2xl border border-border bg-card">
              <div className="flex gap-2 border-b border-border p-2" role="tablist">
                {(["pick", "calibrate"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={mode === m}
                    onClick={() => {
                      setMode(m);
                      setCalibrateNotice(false);
                    }}
                    className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                      mode === m ? "bg-primary text-white" : "text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {m === "pick" ? t("modePick") : t("modeCalibrate")}
                  </button>
                ))}
              </div>

              <div className="relative flex justify-center bg-muted/60 p-2 sm:p-3">
                <div className="relative inline-block max-w-full">
                  <canvas
                    ref={canvasRef}
                    role="img"
                    aria-label={t("tapHint")}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={endPick}
                    onPointerCancel={endPick}
                    onPointerLeave={() => {
                      if (!activeRef.current) setLoupe(null);
                    }}
                    className="block h-auto max-h-[70vh] w-auto max-w-full cursor-crosshair rounded-lg"
                    style={{ touchAction: "none" }}
                  />
                  <div
                    className="pointer-events-none absolute z-10 overflow-hidden rounded-full border-[3px] border-white shadow-lg ring-1 ring-black/20"
                    style={{ width: LOUPE_SIZE, height: LOUPE_SIZE, display: loupe ? "block" : "none", ...loupeStyle }}
                    aria-hidden
                  >
                    <canvas ref={loupeCanvasRef} width={LOUPE_SIZE} height={LOUPE_SIZE} className="h-full w-full" />
                    <span className="absolute left-1/2 top-1/2 h-[14px] w-[14px] -translate-x-1/2 -translate-y-1/2 border border-black/70 shadow-[0_0_0_1px_rgba(255,255,255,0.9)]" />
                  </div>
                </div>
              </div>

              <div className="space-y-2 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
                <p>{mode === "calibrate" ? t("calibrateHint") : t("tapHint")}</p>
                {calibrateNotice && <p className="text-rose-700">{t("calibrateTooDark")}</p>}
                {gains && (
                  <p className="flex flex-wrap items-center gap-2 text-emerald-800">
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-medium">{t("calibrated")}</span>
                    <button
                      type="button"
                      onClick={() => setGains(null)}
                      className="underline underline-offset-2 hover:text-foreground"
                    >
                      {t("calibrateReset")}
                    </button>
                  </p>
                )}
              </div>
            </div>

            <div className="mt-3 text-center">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="rounded-full border border-border px-4 py-2 text-xs font-medium text-muted-foreground transition hover:border-primary hover:text-primary"
              >
                {t("newPhoto")}
              </button>
              {loadError && (
                <p className="mt-3 text-xs text-rose-700" role="alert">
                  {t("errUnreadable")}
                </p>
              )}
            </div>
          </div>

          <div className="min-w-0 space-y-5">
            {/* 选中的颜色 */}
            {final && finalHex && (
              <div className={`overflow-hidden rounded-2xl border bg-card ${tierStyle?.ring ?? "border-border"}`}>
                <div className="flex items-center gap-4 p-4">
                  <span className="h-16 w-16 shrink-0 rounded-xl border border-black/10" style={{ backgroundColor: finalHex }} />
                  <div className="min-w-0 flex-1">
                    <p className="rp-label">{t("pickedTitle")}</p>
                    <p className="report-serif mt-0.5 text-xl font-semibold tabular-nums">{finalHex}</p>
                    <p className="text-xs tabular-nums text-muted-foreground">
                      RGB {Math.round(final[0])}, {Math.round(final[1])}, {Math.round(final[2])}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={copyHex}
                    className="shrink-0 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:border-primary hover:text-primary"
                  >
                    {copied ? t("copied") : t("copyHex")}
                  </button>
                </div>

                {fit && tierStyle && season ? (
                  <>
                    <div className="rp-rule" />
                    <div className="space-y-4 p-4">
                      <div>
                        <span className={`inline-block rounded-full border px-3 py-1 text-xs font-semibold ${tierStyle.chip}`}>
                          {scan(`tier_${fit.tier}`)}
                        </span>
                        <p className="mt-2 text-sm leading-relaxed text-foreground/80">{scan(`tierDesc_${fit.tier}`)}</p>
                        <div className="mt-3 flex items-center gap-3">
                          <div
                            className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
                            role="meter"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={score}
                            aria-label={scan("score")}
                          >
                            <div className={`h-full rounded-full ${tierStyle.bar}`} style={{ width: `${score}%` }} />
                          </div>
                          <span className="report-serif text-lg font-semibold tabular-nums">{score}</span>
                        </div>
                      </div>

                      {fit.reasons.length > 0 && (
                        <div>
                          <p className="rp-label">{scan("whyTitle")}</p>
                          <ul className="mt-2.5 space-y-2">
                            {fit.reasons.map((code) => {
                              const positive = POSITIVE_REASONS.has(code);
                              if (!scan.has(`reason_${code}`)) return null;
                              return (
                                <li key={code} className="flex items-start gap-2 text-sm leading-relaxed text-foreground/85">
                                  <span
                                    className={`mt-1 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white ${positive ? "bg-emerald-500" : "bg-rose-400"}`}
                                    aria-hidden
                                  >
                                    {positive ? "✓" : "!"}
                                  </span>
                                  {scan(`reason_${code}`)}
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      )}

                      <div>
                        <p className="rp-label">{t("nearestLabel")}</p>
                        <div className="mt-2 flex items-center gap-2.5">
                          <span className="h-7 w-7 shrink-0 rounded-full border border-black/10" style={{ backgroundColor: fit.nearest.hex }} />
                          <span className="text-sm text-foreground/85">
                            {colorName(fit.nearest.group, fit.nearest.index)}
                            <span className="ml-1.5 text-xs tabular-nums text-muted-foreground">{fit.nearest.hex}</span>
                          </span>
                        </div>
                      </div>

                      {fit.alternatives.length > 0 && (
                        <div>
                          <p className="rp-label">{scan("altTitle")}</p>
                          <ul className="mt-2.5 grid grid-cols-5 gap-2">
                            {fit.alternatives.map((alt) => (
                              <li key={`${alt.index}-${alt.hex}`} className="text-center">
                                <span
                                  className="mx-auto block aspect-square w-full max-w-[3.5rem] rounded-full border border-black/10"
                                  style={{ backgroundColor: alt.hex }}
                                />
                                <span className="mt-1.5 block text-[11px] leading-tight text-muted-foreground">
                                  {colorName("best", alt.index)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="rp-rule" />
                    <div className="space-y-3 p-4">
                      <p className="report-serif text-base font-semibold">{t("noSeasonTitle")}</p>
                      <p className="text-sm leading-relaxed text-foreground/80">{t("noSeasonDesc")}</p>
                      <ul className="space-y-2">
                        {leaning.map((item) => (
                          <li key={item.season} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background px-3 py-2">
                            <span className="flex min-w-0 items-center gap-2">
                              <span className="flex gap-0.5" aria-hidden>
                                {(seasonPalette(item.season)?.bestColors ?? []).slice(0, 4).map((c) => (
                                  <span key={c.hex} className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ backgroundColor: c.hex }} />
                                ))}
                              </span>
                              <span className="truncate text-sm font-medium">{seasonName(item.season)}</span>
                            </span>
                            <span className="report-serif text-base font-semibold tabular-nums">{item.score}</span>
                          </li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        onClick={() => setPicking(true)}
                        className="rounded-full border border-primary/40 px-4 py-2 text-xs font-semibold text-primary transition hover:bg-primary/5"
                      >
                        {t("seasonChoose")}
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* 这张照片里的主色 */}
            {palette.length > 0 && (
              <div className="rounded-2xl border border-border bg-card p-4">
                <p className="rp-label">{t("paletteTitle")}</p>
                <ul className="mt-3 grid grid-cols-3 gap-2.5">
                  {palette.map((color) => {
                    const rgb = hexToRgb(color.hex);
                    if (!rgb) return null;
                    const shown = rgbToHex(applyGains(rgb, gains));
                    const tier = season ? scoreColor(season, shown).tier : null;
                    const active = finalHex === shown;
                    return (
                      <li key={color.hex}>
                        <button
                          type="button"
                          onClick={() => pickFromList(rgb)}
                          aria-pressed={active}
                          className={`w-full rounded-xl border p-1.5 text-left transition ${
                            active ? "border-primary ring-2 ring-primary/30" : "border-border hover:border-primary/50"
                          }`}
                        >
                          <span className="relative block h-12 w-full rounded-lg border border-black/10" style={{ backgroundColor: shown }}>
                            {tier && (
                              <span
                                className={`absolute right-1 top-1 h-2.5 w-2.5 rounded-full ring-2 ring-white ${TIER_STYLE[tier].bar}`}
                                aria-hidden
                              />
                            )}
                          </span>
                          <span className="mt-1.5 block text-[11px] font-medium tabular-nums">{shown}</span>
                          <span className="block text-[10px] text-muted-foreground">{Math.max(1, Math.round(color.share * 100))}%</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* 最近取过的颜色 */}
            {recent.length > 0 && (
              <div className="rounded-2xl border border-border bg-card p-4">
                <p className="rp-label">{t("recentTitle")}</p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {recent.map((rgb) => {
                    const shown = rgbToHex(applyGains(rgb, gains));
                    return (
                      <li key={rgbToHex(rgb)}>
                        <button
                          type="button"
                          onClick={() => pickFromList(rgb)}
                          aria-label={shown}
                          title={shown}
                          className="h-9 w-9 rounded-full border border-black/10 transition hover:scale-105"
                          style={{ backgroundColor: shown }}
                        />
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* 引导：还没有季型 → 做分析；已经有 → 扫实物 */}
        <div className="mx-auto mt-10 max-w-xl rounded-2xl border border-gold/50 bg-card p-6 text-center">
          <h2 className="report-serif text-xl font-semibold">{t("ctaTitle")}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">{t("ctaDesc")}</p>
          <Link
            href="/try?type=color_analysis"
            onClick={() => trackEvent("color_picker_cta_click", { has_season: Boolean(season) })}
            className="mt-5 inline-block rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            {t("ctaButton")}
          </Link>
          <p className="mt-4 text-xs">
            <Link
              href={season ? `/scan?season=${season}` : "/scan"}
              onClick={() => trackEvent("color_picker_scan_click", { has_season: Boolean(season) })}
              className="font-semibold text-primary underline-offset-2 hover:underline"
            >
              {t("scanCta")}
            </Link>
          </p>
        </div>

        <div className="mt-8 space-y-1.5 text-center text-xs leading-relaxed text-muted-foreground">
          <p>{t("disclaimer")}</p>
          <p>{t("privacy")}</p>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            loadFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
    </section>
  );
}

function ImageIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="m21 16-5-5-8 8" />
    </svg>
  );
}
