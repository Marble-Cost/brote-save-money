import stage1 from "@/assets/plant-stage-1-seed.png";
import stage2 from "@/assets/plant-stage-2-sprout.png";
import stage4 from "@/assets/plant-stage-4-young.png";
import stage5 from "@/assets/plant-stage-5-mature.png";
import stage7 from "@/assets/plant-stage-7-bloom.png";

export type StageInfo = {
  level: number;
  name: string;
  image: string;
  description: string;
};

/**
 * 7 evolution stages. We currently ship illustrations for 5 of them
 * (seed, sprout, young, mature, bloom) and reuse the closest neighbor
 * for the two in-between stages until dedicated art lands.
 */
export const STAGES: StageInfo[] = [
  { level: 1,  name: "Semilla",         image: stage1, description: "Una nueva vida comienza." },
  { level: 3,  name: "Brote",           image: stage2, description: "Los primeros dos hojas asoman." },
  { level: 6,  name: "Plántula",        image: stage2, description: "El tallo se define." },
  { level: 10, name: "Planta joven",    image: stage4, description: "Hojas que responden al tacto." },
  { level: 15, name: "Planta madura",   image: stage5, description: "El primer capullo aparece." },
  { level: 20, name: "Capullo abierto", image: stage5, description: "La flor está a punto." },
  { level: 25, name: "Flor completa",   image: stage7, description: "¡Meta cumplida!" },
];

export function stageForLevel(level: number): StageInfo {
  let current = STAGES[0]!;
  for (const s of STAGES) {
    if (level >= s.level) current = s;
    else break;
  }
  return current;
}

/** XP required to complete a given level (curve tuned so lvl 25 ~= large goal). */
export function xpForLevel(level: number): number {
  return Math.floor(50 * Math.pow(level, 1.4));
}

/** XP awarded for a savings amount toward a goal. */
export function xpForSavings(amount: number): number {
  return Math.max(3, Math.floor(amount / 10_000) * 5);
}
