import { motion } from "framer-motion";
import { xpForLevel } from "@/lib/plant-stages";

type Props = { xp: number; level: number };

export function XpVine({ xp, level }: Props) {
  const need = xpForLevel(level);
  const pct = Math.min(100, Math.round((xp / need) * 100));
  return (
    <div className="w-full">
      <div className="mb-1.5 flex items-baseline justify-between">
        <span className="font-serif text-[13px] font-medium text-earth">
          Nivel {level}
        </span>
        <span className="text-[11px] text-muted-foreground">
          {xp} / {need} XP
        </span>
      </div>
      <div className="relative h-3 overflow-hidden rounded-full bg-sage/15">
        <motion.div
          className="h-full rounded-full"
          style={{
            background:
              "linear-gradient(90deg, var(--sage) 0%, var(--sage-deep) 70%, var(--honey) 100%)",
            boxShadow: "0 0 12px color-mix(in oklch, var(--sage) 40%, transparent)",
          }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>
    </div>
  );
}
