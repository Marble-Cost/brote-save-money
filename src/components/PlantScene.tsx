import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { stageForLevel } from "@/lib/plant-stages";

type Props = {
  level: number;
  /** Trigger a gentle "breath" animation (e.g. after saving). */
  pulseKey?: number | string;
  weather?: "sunny" | "calm" | "cloudy" | "dry";
};

export function PlantScene({ level, pulseKey, weather = "calm" }: Props) {
  const stage = stageForLevel(level);
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    if (pulseKey === undefined) return;
    setPulse((p) => p + 1);
  }, [pulseKey]);

  // "Sedienta": sin registros por varios días → la planta se ve apagada.
  const thirsty = weather === "dry";

  return (
    <div
      className="relative mx-auto flex aspect-square w-full max-w-[380px] items-end justify-center transition-all duration-700"
      style={
        thirsty
          ? { filter: "saturate(0.55) brightness(0.95)", opacity: 0.9 }
          : undefined
      }
    >
      {/* Ambient sun rays for sunny weather */}
      {weather === "sunny" && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 breathe"
          style={{
            background:
              "radial-gradient(circle at 30% 20%, color-mix(in oklch, var(--honey) 40%, transparent) 0%, transparent 55%)",
          }}
        />
      )}
      {weather === "cloudy" && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at 50% 30%, color-mix(in oklch, var(--sage) 18%, transparent) 0%, transparent 60%)",
          }}
        />
      )}

      {/* Ground shadow */}
      <div
        aria-hidden
        className="absolute bottom-[6%] left-1/2 h-6 w-[62%] -translate-x-1/2 rounded-[50%] blur-xl"
        style={{
          background:
            "radial-gradient(ellipse, color-mix(in oklch, var(--earth) 45%, transparent) 0%, transparent 70%)",
        }}
      />

      {/* Floating light motes */}
      <Motes />

      {/* Plant illustration with idle sway + pulse */}
      <AnimatePresence mode="wait">
        <motion.div
          key={stage.level}
          className="relative z-10 h-full w-full"
          initial={{ opacity: 0, scale: 0.9, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -8 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <motion.img
            src={stage.image}
            alt={stage.name}
            className="sway-slow h-full w-full object-contain drop-shadow-[0_20px_25px_rgba(122,92,72,0.18)]"
            width={1024}
            height={1024}
            animate={
              pulse
                ? { scale: [1, 1.035, 1] }
                : { scale: 1 }
            }
            transition={{ duration: 0.7, ease: "easeInOut" }}
            key={`pulse-${pulse}`}
          />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Motes() {
  const motes = Array.from({ length: 6 });
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {motes.map((_, i) => (
        <span
          key={i}
          className="mote absolute block rounded-full"
          style={{
            left: `${15 + i * 12}%`,
            bottom: `${18 + (i % 3) * 8}%`,
            width: 6 - (i % 3),
            height: 6 - (i % 3),
            background:
              i % 2
                ? "color-mix(in oklch, var(--honey) 80%, white)"
                : "color-mix(in oklch, var(--sage) 60%, white)",
            animationDelay: `${i * 0.8}s`,
            ["--tx" as string]: `${(i % 2 ? 1 : -1) * (8 + i * 3)}px`,
          }}
        />
      ))}
    </div>
  );
}
