import { ClientGate } from "@/components/ClientGate";
import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Coins, Sprout, Droplet, Palette, Check, Lock } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

import { useFlorecerStore, type ShopKind } from "@/lib/store";

export const Route = createFileRoute("/tienda")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Tienda — Florecer" },
      {
        name: "description",
        content:
          "Semillas, cuidados y decoración para tu jardín. Compra con monedas ganadas jugando.",
      },
      { property: "og:title", content: "Tienda — Florecer" },
      {
        property: "og:description",
        content: "Nuevas plantas, macetas y cuidados.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <ClientGate>
      <TiendaPage />
    </ClientGate>
  ),
});

type Item = {
  id: string;
  name: string;
  price: number;
  icon: React.ComponentType<{ className?: string }>;
  hint: string;
};

const SEEDS: Item[] = [
  { id: "suculenta", name: "Suculenta", price: 0, icon: Sprout, hint: "Robusta y serena" },
  { id: "lavanda", name: "Lavanda", price: 40, icon: Sprout, hint: "Aromática y calmante" },
  { id: "girasol", name: "Girasol", price: 60, icon: Sprout, hint: "Busca la luz" },
  { id: "monstera", name: "Monstera", price: 90, icon: Sprout, hint: "Frondosa tropical" },
  { id: "bonsai", name: "Bonsái", price: 150, icon: Sprout, hint: "Paciencia y arte" },
];

const CARE: Item[] = [
  { id: "fertilizante", name: "Fertilizante", price: 30, icon: Droplet, hint: "+50% XP por 24h" },
  { id: "agua-premium", name: "Agua premium", price: 20, icon: Droplet, hint: "Recupera brillo" },
  { id: "luz", name: "Luz de crecimiento", price: 50, icon: Droplet, hint: "Etapa +1 visual" },
];

const DECOR: Item[] = [
  { id: "maceta-ceramica", name: "Maceta cerámica", price: 70, icon: Palette, hint: "Blanco marfil" },
  { id: "maceta-terra", name: "Maceta terracota", price: 45, icon: Palette, hint: "Barro cocido" },
  { id: "maceta-vidrio", name: "Maceta de vidrio", price: 100, icon: Palette, hint: "Transparente" },
];

function TiendaPage() {
  const coins = useFlorecerStore((s) => s.coins);
  const inventory = useFlorecerStore((s) => s.inventory);
  const equipped = useFlorecerStore((s) => s.equipped);
  const buyItem = useFlorecerStore((s) => s.buyItem);
  const equipItem = useFlorecerStore((s) => s.equipItem);
  const [tab, setTab] = useState<ShopKind>("seeds");

  const items = tab === "seeds" ? SEEDS : tab === "care" ? CARE : DECOR;

  function handleBuy(item: Item) {
    const result = buyItem({ id: item.id, price: item.price, kind: tab });
    if (result === "insufficient") {
      toast("Monedas insuficientes", {
        description: `Te faltan ${item.price - coins} monedas. Gana más subiendo de nivel.`,
      });
      return;
    }
    if (result === "owned") return;
    toast.success(`${item.name} comprada`, {
      description:
        tab === "care"
          ? "Guardada en tu inventario de cuidados."
          : "Ya está puesta en tu jardín.",
    });
  }

  function handleUse(item: Item) {
    if (tab === "care") {
      toast.success(`Usaste ${item.name}`, {
        description: "Tu planta lo agradece.",
      });
      return;
    }
    equipItem(tab, item.id);
    toast.success(`${item.name} en uso`, { description: "Jardín actualizado." });
  }

  return (
    <main className="px-5 pt-6">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="font-serif text-3xl font-medium text-earth">Tienda</h1>
          <p className="mt-1 text-[13px] text-earth-soft">
            Todo se compra con monedas ganadas jugando.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-honey/20 px-3 py-1.5 text-[13px] font-medium text-earth">
          <Coins className="h-4 w-4 text-honey" />
          {coins}
        </span>
      </header>

      <div className="mt-5 flex rounded-2xl bg-sage/10 p-1">
        <TabBtn active={tab === "seeds"} onClick={() => setTab("seeds")}>
          Semillas
        </TabBtn>
        <TabBtn active={tab === "care"} onClick={() => setTab("care")}>
          Cuidados
        </TabBtn>
        <TabBtn active={tab === "decor"} onClick={() => setTab("decor")}>
          Decoración
        </TabBtn>
      </div>

      <ul className="mt-5 grid grid-cols-2 gap-3">
        {items.map((item, i) => {
          const owned = inventory.includes(item.id);
          const inUse =
            (tab === "seeds" && equipped.seed === item.id) ||
            (tab === "decor" && equipped.pot === item.id);
          const affordable = coins >= item.price;

          return (
            <motion.li
              key={item.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className={`card-paper flex flex-col items-start p-4 ${
                inUse ? "ring-1 ring-sage-deep/40" : ""
              }`}
            >
              <div className="flex w-full items-start justify-between">
                <div className="grid h-14 w-14 place-items-center rounded-2xl bg-sage/15 text-sage-deep">
                  <item.icon className="h-7 w-7" />
                </div>
                {inUse && (
                  <span className="rounded-full bg-sage/20 px-2 py-0.5 text-[10px] font-medium text-sage-deep">
                    En uso
                  </span>
                )}
              </div>
              <h3 className="mt-3 font-serif text-[16px] text-earth">{item.name}</h3>
              <p className="text-[12px] text-earth-soft">{item.hint}</p>

              {owned ? (
                <button
                  onClick={() => handleUse(item)}
                  disabled={inUse}
                  className="mt-3 inline-flex items-center justify-center gap-1 self-stretch rounded-full bg-sage/20 px-3 py-2 text-[12px] font-medium text-sage-deep disabled:opacity-60"
                >
                  <Check className="h-3.5 w-3.5" />
                  {inUse ? "En uso" : tab === "care" ? "Usar" : "Usar"}
                </button>
              ) : (
                <button
                  onClick={() => handleBuy(item)}
                  disabled={!affordable}
                  className="mt-3 inline-flex items-center justify-center gap-1 self-stretch rounded-full bg-sage-deep/90 px-3 py-2 text-[12px] font-medium text-primary-foreground disabled:opacity-45"
                >
                  {affordable ? (
                    <Coins className="h-3.5 w-3.5" />
                  ) : (
                    <Lock className="h-3.5 w-3.5" />
                  )}
                  {item.price === 0 ? "Incluida" : item.price}
                </button>
              )}
            </motion.li>
          );
        })}
      </ul>

      <p className="mt-5 text-center text-[12px] text-earth-soft">
        Ganas 10 monedas cada vez que subes de nivel registrando ahorros.
      </p>
    </main>
  );
}

function TabBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 rounded-xl py-2.5 text-[13px] font-medium transition ${
        active ? "bg-paper text-earth shadow-soft" : "text-earth-soft"
      }`}
    >
      {children}
    </button>
  );
}
