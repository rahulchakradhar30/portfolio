"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Volume2, VolumeX } from "lucide-react";
import { usePortfolioContent } from "../PortfolioContentProvider";

const MUTE_STORAGE_KEY = "ocean_bgm_muted_v1";
const SURFACE_GAIN_DESKTOP = 0.085;
const DEEP_GAIN_DESKTOP = 0.34;
const SURFACE_GAIN_MOBILE = 0.24;
const DEEP_GAIN_MOBILE = 0.72;

function detectMobileSpeaker(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(pointer: coarse)").matches ||
    window.innerWidth < 768
  );
}

function createNoiseBuffer(
  ctx: AudioContext,
  seconds: number,
  type: "brown" | "pink"
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = sampleRate * seconds;
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);

  if (type === "brown") {
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.02 * white) / 1.02;
      data[i] = lastOut * 3.2;
    }
  } else {
    let b0 = 0,
      b1 = 0,
      b2 = 0,
      b3 = 0,
      b4 = 0,
      b5 = 0,
      b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
      b6 = white * 0.115926;
    }
  }

  // Smooth loop crossfade at edges so the loop seam is inaudible
  const fadeSamples = Math.min(Math.floor(sampleRate * 0.25), Math.floor(length / 8));
  for (let i = 0; i < fadeSamples; i++) {
    const t = i / fadeSamples;
    data[i] = data[i] * t + data[length - fadeSamples + i] * (1 - t);
  }

  return buffer;
}

function getScrollProgress(): number {
  if (typeof window === "undefined") return 0;
  const maxScroll = Math.max(
    1,
    document.documentElement.scrollHeight - window.innerHeight
  );
  return Math.max(0, Math.min(1, window.scrollY / maxScroll));
}

interface OceanEngine {
  ctx: AudioContext;
  master: GainNode;
  brownGain: GainNode;
  swellFilter: BiquadFilterNode;
  droneGain: GainNode;
  bubbleTimer: number | null;
  fishTimer: number | null;
  diverTimer: number | null;
  echoTimer: number | null;
  currentDepth: number;
  lastClickAt: number;
  applyDepth: (progress: number, isMuted: boolean) => void;
  playWaterClick: () => void;
  stop: () => void;
}

function buildOceanEngine(): OceanEngine {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();

  const isMobile = detectMobileSpeaker();
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, ctx.currentTime);

  // Soft compressor keeps mobile audio full & loud without clipping
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(isMobile ? -18 : -12, ctx.currentTime);
  compressor.knee.setValueAtTime(20, ctx.currentTime);
  compressor.ratio.setValueAtTime(isMobile ? 4 : 2.5, ctx.currentTime);
  compressor.attack.setValueAtTime(0.01, ctx.currentTime);
  compressor.release.setValueAtTime(0.2, ctx.currentTime);
  master.connect(compressor);
  compressor.connect(ctx.destination);

  // Layer 1: Deep underwater rumble (higher cutoff on mobile so phone speakers reproduce it)
  const brownSrc = ctx.createBufferSource();
  brownSrc.buffer = createNoiseBuffer(ctx, 6, "brown");
  brownSrc.loop = true;

  const brownFilter = ctx.createBiquadFilter();
  brownFilter.type = "lowpass";
  brownFilter.frequency.setValueAtTime(isMobile ? 320 : 145, ctx.currentTime);
  brownFilter.Q.setValueAtTime(0.7, ctx.currentTime);

  const brownGain = ctx.createGain();
  brownGain.gain.setValueAtTime(0.38, ctx.currentTime);

  brownSrc.connect(brownFilter);
  brownFilter.connect(brownGain);
  brownGain.connect(master);
  brownSrc.start();

  // Layer 2: Rolling ocean swell (pink noise + slow sweeping low-pass filter)
  const pinkBuffer = createNoiseBuffer(ctx, 7, "pink");
  const pinkSrc = ctx.createBufferSource();
  pinkSrc.buffer = pinkBuffer;
  pinkSrc.loop = true;

  const swellFilter = ctx.createBiquadFilter();
  swellFilter.type = "lowpass";
  swellFilter.frequency.setValueAtTime(410, ctx.currentTime);
  swellFilter.Q.setValueAtTime(1.05, ctx.currentTime);

  const swellGain = ctx.createGain();
  swellGain.gain.setValueAtTime(0.32, ctx.currentTime);

  const filterLfo = ctx.createOscillator();
  filterLfo.type = "sine";
  filterLfo.frequency.setValueAtTime(0.085, ctx.currentTime);
  const filterLfoAmt = ctx.createGain();
  filterLfoAmt.gain.setValueAtTime(125, ctx.currentTime);
  filterLfo.connect(filterLfoAmt);
  filterLfoAmt.connect(swellFilter.frequency);
  filterLfo.start();

  const ampLfo = ctx.createOscillator();
  ampLfo.type = "sine";
  ampLfo.frequency.setValueAtTime(0.062, ctx.currentTime);
  const ampLfoAmt = ctx.createGain();
  ampLfoAmt.gain.setValueAtTime(0.095, ctx.currentTime);
  ampLfo.connect(ampLfoAmt);
  ampLfoAmt.connect(swellGain.gain);
  ampLfo.start();

  pinkSrc.connect(swellFilter);
  swellFilter.connect(swellGain);
  swellGain.connect(master);
  pinkSrc.start();

  // Layer 3: Subtle deep harmonic drone (C2 + G2) — grows slightly richer deeper down
  const droneFilter = ctx.createBiquadFilter();
  droneFilter.type = "lowpass";
  droneFilter.frequency.setValueAtTime(200, ctx.currentTime);
  const droneGain = ctx.createGain();
  droneGain.gain.setValueAtTime(0.025, ctx.currentTime);
  droneFilter.connect(droneGain);
  droneGain.connect(master);

  const osc1 = ctx.createOscillator();
  osc1.type = "sine";
  osc1.frequency.setValueAtTime(65.41, ctx.currentTime);
  osc1.connect(droneFilter);
  osc1.start();

  const osc2 = ctx.createOscillator();
  osc2.type = "triangle";
  osc2.frequency.setValueAtTime(98.0, ctx.currentTime);
  const osc2Gain = ctx.createGain();
  osc2Gain.gain.setValueAtTime(0.45, ctx.currentTime);
  osc2.connect(osc2Gain);
  osc2Gain.connect(droneFilter);
  osc2.start();

  const droneLfo = ctx.createOscillator();
  droneLfo.type = "sine";
  droneLfo.frequency.setValueAtTime(0.05, ctx.currentTime);
  const droneLfoAmt = ctx.createGain();
  droneLfoAmt.gain.setValueAtTime(0.015, ctx.currentTime);
  droneLfo.connect(droneLfoAmt);
  droneLfoAmt.connect(droneGain.gain);
  droneLfo.start();

  let active = true;
  const engine: OceanEngine = {
    ctx,
    master,
    brownGain,
    swellFilter,
    droneGain,
    bubbleTimer: null,
    fishTimer: null,
    diverTimer: null,
    echoTimer: null,
    currentDepth: 0,
    lastClickAt: 0,
    applyDepth: (progress: number, isMuted: boolean) => {
      const p = Math.max(0, Math.min(1, progress));
      engine.currentDepth = p;
      const now = ctx.currentTime;
      const surfaceG = isMobile ? SURFACE_GAIN_MOBILE : SURFACE_GAIN_DESKTOP;
      const deepG = isMobile ? DEEP_GAIN_MOBILE : DEEP_GAIN_DESKTOP;
      const targetMaster = isMuted ? 0.0001 : surfaceG + (deepG - surfaceG) * p;
      // Mobile phone speakers need higher midrange cutoff (760Hz -> 310Hz) to stay clearly audible
      const targetFilterFreq = isMobile ? 760 - 450 * p : 420 - 265 * p;
      // Subtle rumble & drone boost with depth
      const targetBrown = isMobile ? 0.52 + 0.45 * p : 0.34 + 0.44 * p;
      const targetDrone = isMobile ? 0.055 + 0.075 * p : 0.02 + 0.045 * p;

      master.gain.setTargetAtTime(targetMaster, now, 0.24);
      swellFilter.frequency.setTargetAtTime(targetFilterFreq, now, 0.28);
      brownGain.gain.setTargetAtTime(targetBrown, now, 0.28);
      droneGain.gain.setTargetAtTime(targetDrone, now, 0.35);
    },
    playWaterClick: () => {
      if (ctx.state !== "running") return;
      const nowMs = performance.now();
      if (nowMs - engine.lastClickAt < 65) return;
      engine.lastClickAt = nowMs;

      const now = ctx.currentTime;
      // Primary crisp water droplet pop (fast rising sine pitch envelope)
      const baseFreq = 360 + Math.random() * 110;
      const peakFreq = baseFreq * (2.35 + Math.random() * 0.35);
      const dur = 0.075;

      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(peakFreq, now + dur * 0.85);

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(baseFreq * 1.9, now);
      bp.Q.setValueAtTime(1.6, now);

      const gain = ctx.createGain();
      const clickBoost = isMobile ? 1.85 : 1;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.16 * clickBoost, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);

      // Tiny softer secondary ripple overtone for liquid realism
      const ripple = ctx.createOscillator();
      ripple.type = "sine";
      ripple.frequency.setValueAtTime(baseFreq * 1.65, now + 0.018);
      ripple.frequency.exponentialRampToValueAtTime(baseFreq * 3.1, now + 0.085);

      const rg = ctx.createGain();
      rg.gain.setValueAtTime(0.0001, now + 0.018);
      rg.gain.exponentialRampToValueAtTime(0.055 * clickBoost, now + 0.03);
      rg.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

      ripple.connect(rg);
      rg.connect(ctx.destination);
      ripple.start(now + 0.018);
      ripple.stop(now + 0.1);
    },
    stop: () => {
      active = false;
      if (engine.bubbleTimer) window.clearTimeout(engine.bubbleTimer);
      if (engine.fishTimer) window.clearTimeout(engine.fishTimer);
      if (engine.diverTimer) window.clearTimeout(engine.diverTimer);
      if (engine.echoTimer) window.clearTimeout(engine.echoTimer);
      try {
        ctx.close();
      } catch {
        // ignore
      }
    },
  };

  // Layer 4: Occasional organic underwater bubble plink
  const triggerBubble = () => {
    if (!active) return;
    if (ctx.state === "running") {
      const now = ctx.currentTime;
      const startFreq = 260 + Math.random() * 180;
      const endFreq = startFreq * (1.85 + Math.random() * 0.45);
      const dur = 0.09 + Math.random() * 0.07;

      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.032, now + dur * 0.25);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
    const nextDelay = 3800 + Math.random() * 6200;
    engine.bubbleTimer = window.setTimeout(triggerBubble, nextDelay);
  };

  // Layer 5: Subtle stereo-panned fish movement whoosh gliding left<->right
  const triggerFishGlide = () => {
    if (!active) return;
    if (ctx.state === "running") {
      const now = ctx.currentTime;
      const dur = 0.42 + Math.random() * 0.26;
      const fromLeft = Math.random() > 0.5;
      const offset = Math.random() * Math.max(0.5, pinkBuffer.duration - dur - 0.5);

      const src = ctx.createBufferSource();
      src.buffer = pinkBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      const baseFreq = 280 + Math.random() * 240;
      filter.frequency.setValueAtTime(baseFreq * 0.85, now);
      filter.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + dur * 0.5);
      filter.frequency.exponentialRampToValueAtTime(baseFreq * 0.75, now + dur);
      filter.Q.setValueAtTime(2.4, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.085, now + dur * 0.42);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      const panner =
        typeof ctx.createStereoPanner === "function" ? ctx.createStereoPanner() : null;
      if (panner) {
        panner.pan.setValueAtTime(fromLeft ? -0.82 : 0.82, now);
        panner.pan.linearRampToValueAtTime(fromLeft ? 0.82 : -0.82, now + dur);
        src.connect(filter);
        filter.connect(g);
        g.connect(panner);
        panner.connect(master);
      } else {
        src.connect(filter);
        filter.connect(g);
        g.connect(master);
      }

      src.start(now, offset, dur + 0.04);
    }
    engine.fishTimer = window.setTimeout(triggerFishGlide, 5500 + Math.random() * 6500);
  };

  // Layer 6: Subtle scuba diver exhale breath + soft rising bubble cluster
  const triggerDiverExhale = () => {
    if (!active) return;
    if (ctx.state === "running" && engine.currentDepth >= 0.08) {
      const now = ctx.currentTime;
      const breathDur = 0.65 + Math.random() * 0.25;
      const offset = Math.random() * Math.max(0.5, pinkBuffer.duration - breathDur - 0.5);

      const src = ctx.createBufferSource();
      src.buffer = pinkBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(320, now);
      filter.frequency.exponentialRampToValueAtTime(185, now + breathDur);
      filter.Q.setValueAtTime(1.6, now);

      const g = ctx.createGain();
      const depthBoost = 0.7 + engine.currentDepth * 0.6;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.068 * depthBoost, now + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0001, now + breathDur);

      src.connect(filter);
      filter.connect(g);
      g.connect(master);
      src.start(now, offset, breathDur + 0.05);

      // Soft trailing bubble cluster from the regulator
      const bubbleCount = 3 + (Math.random() > 0.5 ? 1 : 0);
      for (let i = 0; i < bubbleCount; i++) {
        const t = now + 0.12 + i * (0.09 + Math.random() * 0.05);
        const bDur = 0.08 + Math.random() * 0.05;
        const f0 = 230 + Math.random() * 140 + i * 35;
        const bOsc = ctx.createOscillator();
        bOsc.type = "sine";
        bOsc.frequency.setValueAtTime(f0, t);
        bOsc.frequency.exponentialRampToValueAtTime(f0 * 1.9, t + bDur);

        const bg = ctx.createGain();
        bg.gain.setValueAtTime(0.0001, t);
        bg.gain.exponentialRampToValueAtTime(0.028 * depthBoost, t + bDur * 0.25);
        bg.gain.exponentialRampToValueAtTime(0.0001, t + bDur);

        bOsc.connect(bg);
        bg.connect(master);
        bOsc.start(t);
        bOsc.stop(t + bDur + 0.02);
      }
    }
    engine.diverTimer = window.setTimeout(triggerDiverExhale, 9500 + Math.random() * 6500);
  };

  // Layer 7: Rare distant underwater harmonic ping when deeper down
  const triggerDistantEcho = () => {
    if (!active) return;
    if (ctx.state === "running" && engine.currentDepth >= 0.28) {
      const now = ctx.currentTime;
      const freq = Math.random() > 0.5 ? 587.33 : 523.25; // D5 or C5
      const dur = 1.8;

      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.96, now + dur);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.014, now + 0.18);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    }
    engine.echoTimer = window.setTimeout(triggerDistantEcho, 18000 + Math.random() * 12000);
  };

  engine.bubbleTimer = window.setTimeout(triggerBubble, 2200);
  engine.fishTimer = window.setTimeout(triggerFishGlide, 4200);
  engine.diverTimer = window.setTimeout(triggerDiverExhale, 6800);
  engine.echoTimer = window.setTimeout(triggerDistantEcho, 12000);
  return engine;
}

export default function PopOceanAudio() {
  const pathname = usePathname() || "";
  const { content } = usePortfolioContent();
  const engineRef = useRef<OceanEngine | null>(null);
  const mutedRef = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [depthPct, setDepthPct] = useState(0);

  const adminAudioEnabled = content?.themeConfig?.oceanAudioEnabled !== false;
  const isHiddenRoute =
    !adminAudioEnabled || pathname.startsWith("/admin") || pathname.startsWith("/reply");

  // Immediately stop & dispose audio if Admin mutes Ocean Audio
  useEffect(() => {
    if (!adminAudioEnabled && engineRef.current) {
      engineRef.current.stop();
      engineRef.current = null;
      queueMicrotask(() => setPlaying(false));
    }
  }, [adminAudioEnabled]);

  const ensureAndStart = useCallback(async () => {
    if (isHiddenRoute || mutedRef.current) return false;
    if (!engineRef.current) {
      engineRef.current = buildOceanEngine();
    }
    const engine = engineRef.current;
    if (engine.ctx.state === "suspended") {
      await engine.ctx.resume().catch(() => {});
    }
    if (engine.ctx.state === "running") {
      const progress = getScrollProgress();
      engine.applyDepth(progress, false);
      setDepthPct(Math.round(progress * 100));
      setPlaying(true);
      return true;
    }
    return false;
  }, [isHiddenRoute]);

  const muteAudio = useCallback(() => {
    mutedRef.current = true;
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, "1");
    } catch {
      // ignore
    }
    const engine = engineRef.current;
    if (engine) {
      engine.applyDepth(getScrollProgress(), true);
      window.setTimeout(() => {
        if (mutedRef.current && engineRef.current?.ctx.state === "running") {
          engineRef.current.ctx.suspend().catch(() => {});
        }
      }, 450);
    }
    setPlaying(false);
  }, []);

  const unmuteAudio = useCallback(async () => {
    mutedRef.current = false;
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, "0");
    } catch {
      // ignore
    }
    await ensureAndStart();
    engineRef.current?.playWaterClick();
  }, [ensureAndStart]);

  const toggle = () => {
    if (playing) muteAudio();
    else unmuteAudio();
  };

  // Resurface bubble-rush SFX trigger from PopOutroFooter Back-to-Top button
  useEffect(() => {
    if (isHiddenRoute) return;
    const onResurface = () => {
      if (mutedRef.current || !engineRef.current || engineRef.current.ctx.state !== "running") return;
      engineRef.current.playWaterClick();
      window.setTimeout(() => engineRef.current?.playWaterClick(), 140);
      window.setTimeout(() => engineRef.current?.playWaterClick(), 290);
    };
    window.addEventListener("ocean-resurface-sfx", onResurface);
    return () => window.removeEventListener("ocean-resurface-sfx", onResurface);
  }, [isHiddenRoute]);

  // Attempt immediate autoplay on mount + first-gesture unlock if browser blocks autoplay
  useEffect(() => {
    if (isHiddenRoute) return;
    let userMuted = false;
    try {
      userMuted = localStorage.getItem(MUTE_STORAGE_KEY) === "1";
    } catch {
      userMuted = false;
    }
    mutedRef.current = userMuted;
    if (userMuted) return;

    // 1. Try forcing audio right away on load
    queueMicrotask(() => {
      void ensureAndStart();
    });

    // 2. If browser suspended autoplay, unlock on the very first user gesture anywhere
    const unlockOnGesture = () => {
      if (mutedRef.current) return;
      ensureAndStart().then((started) => {
        if (started) {
          cleanup();
        }
      });
    };

    const events = ["pointerdown", "touchstart", "keydown", "wheel", "click"] as const;
    events.forEach((ev) => window.addEventListener(ev, unlockOnGesture, { passive: true }));

    const cleanup = () => {
      events.forEach((ev) => window.removeEventListener(ev, unlockOnGesture));
    };

    return cleanup;
  }, [isHiddenRoute, ensureAndStart]);

  // Smooth depth-reactive volume & filter tied to scroll position
  useEffect(() => {
    if (isHiddenRoute) return;
    let rafId = 0;

    const updateDepth = () => {
      rafId = 0;
      const progress = getScrollProgress();
      setDepthPct(Math.round(progress * 100));
      if (engineRef.current && !mutedRef.current && engineRef.current.ctx.state === "running") {
        engineRef.current.applyDepth(progress, false);
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateDepth);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    updateDepth();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [isHiddenRoute]);

  // Global water droplet click sound on any interactive button/link
  useEffect(() => {
    if (isHiddenRoute) return;
    const onPointerDown = (e: PointerEvent) => {
      if (mutedRef.current) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const interactive = target.closest(
        'button, a, [role="button"], input[type="submit"], input[type="button"], summary'
      );
      if (!interactive) return;
      // Skip our own toggle button since toggle() plays it cleanly
      if (interactive.getAttribute("data-ocean-audio-toggle") === "true") return;

      if (!engineRef.current) {
        ensureAndStart().then((started) => {
          if (started) engineRef.current?.playWaterClick();
        });
        return;
      }
      if (engineRef.current.ctx.state === "suspended") {
        engineRef.current.ctx
          .resume()
          .then(() => {
            if (!mutedRef.current) {
              engineRef.current?.applyDepth(getScrollProgress(), false);
              setPlaying(true);
              engineRef.current?.playWaterClick();
            }
          })
          .catch(() => {});
        return;
      }
      engineRef.current.playWaterClick();
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [isHiddenRoute, ensureAndStart]);

  // Pause smoothly when tab goes hidden; resume when returning
  useEffect(() => {
    const onVis = () => {
      const engine = engineRef.current;
      if (!engine) return;
      if (document.hidden && engine.ctx.state === "running") {
        engine.ctx.suspend().catch(() => {});
      } else if (!document.hidden && !mutedRef.current && playing && engine.ctx.state === "suspended") {
        engine.ctx.resume().catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [playing]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (engineRef.current) {
        engineRef.current.stop();
        engineRef.current = null;
      }
    };
  }, []);

  if (isHiddenRoute) return null;

  return (
    <button
      type="button"
      data-ocean-audio-toggle="true"
      onClick={toggle}
      aria-label={playing ? "Mute ocean ambience" : "Play ocean ambience"}
      aria-pressed={playing}
      title={playing ? `Ocean Audio On · Depth ${depthPct}% (click to mute)` : "Play Ocean Audio"}
      style={{ top: "max(16px, env(safe-area-inset-top))" }}
      className={`fixed right-14 sm:right-16 lg:right-20 z-50 flex h-8 w-8 items-center justify-center bg-transparent border-0 p-0 transition-transform active:scale-90 cursor-pointer select-none ${
        playing ? "text-[#2457FF]" : "text-[#101010]"
      }`}
    >
      {playing ? (
        <Volume2 className="h-[21px] w-[21px]" strokeWidth={2.6} />
      ) : (
        <VolumeX className="h-[21px] w-[21px]" strokeWidth={2.6} />
      )}
    </button>
  );
}
