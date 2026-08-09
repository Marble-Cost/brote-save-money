import { motion, AnimatePresence } from "framer-motion";
import { Sparkles } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { stageForLevel } from "@/lib/plant-stages";

type Props = {
  goalName: string | null;
  amount: number;
  onClose: () => void;
};

/** Momento "wow": pantalla completa cuando una meta florece. */
export function BloomCelebration({ goalName, amount, onClose }: Props) {
  const stage = stageForLevel(25);
  return (
    <AnimatePresence>
      {goalName && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] grid place-items-center px-6"
          style={{
            background:
              "radial-gradient(circle at 50% 40%, color-mix(in oklch, var(--honey) 45%, var(--cream)) 0%, var(--cream) 70%)",
          }}
          onClick={onClose}
        >
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
            {Array.from({ length: 18 }).map((_, i) => (
              <motion.span
                key={i}
                className="absolute block rounded-full"
                style={{
                  left: `${5 + i * 5.2}%`,
                  bottom: "-5%",
                  width: 5 + (i % 4) * 3,
                  height: 5 + (i % 4) * 3,
                  background:
                    i % 2
                      ? "color-mix(in oklch, var(--honey) 85%, white)"
                      : "color-mix(in oklch, var(--sage) 70%, white)",
                }}
                initial={{ y: 0, opacity: 0 }}
                animate={{ y: -700, opacity: [0, 1, 0] }}
                transition={{ duration: 3 + (i % 5) * 0.4, repeat: Infinity, delay: i * 0.15 }}
              />
            ))}
          </div>

          <motion.div
            initial={{ scale: 0.8, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 text-center"
          >
            <img src={stage.image} alt="" className="mx-auto h-52 w-52 object-contain" />
            <span className="inline-flex items-center gap-1.5 rounded-full bg-paper/80 px-3 py-1 text-xs font-medium uppercase tracking-wider text-honey">
              <Sparkles className="h-3.5 w-3.5" /> Meta florecida
            </span>
            <h2 className="mt-3 font-serif text-3xl text-earth">{goalName}</h2>
            <p className="mt-1.5 text-[15px] text-earth-soft">
              Reuniste {formatCurrency(amount)}. Esta flor ya vive en tu Jardín de logros.
            </p>
            <button
              onClick={onClose}
              className="mt-6 rounded-full bg-sage-deep px-6 py-3 text-[15px] font-medium text-primary-foreground shadow-soft"
            >
              Seguir cuidando el jardín
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
