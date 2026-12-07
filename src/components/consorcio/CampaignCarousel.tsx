import { useEffect, useRef, useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Trophy, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import closer1 from "@/assets/campanha/closer1.asset.json";
import closer2 from "@/assets/campanha/closer2.asset.json";
import sdr1 from "@/assets/campanha/sdr1.asset.json";
import sdr2 from "@/assets/campanha/sdr2.asset.json";

interface Person { name?: string; url: string }

const FALLBACK_CLOSERS: Person[] = [
  { name: "André Duarte", url: closer1.url },
  { name: "Closer", url: closer2.url },
];
const FALLBACK_SDRS: Person[] = [
  { name: "SDR", url: sdr1.url },
  { name: "SDR", url: sdr2.url },
];

// Duração total ~20s por bloco. Cada foto ~2s.
const PHOTO_MS = 2000;
const BLOCK_MS = 20000;
// Sem campanha ativa: aviso curto e fecha sozinho (não ocupa o Modo TV).
const EMPTY_MS = 6000;

interface Props {
  onClose: () => void;
}

export function CampaignCarousel({ onClose }: Props) {
  const [phase, setPhase] = useState<"closer" | "sdr">("closer");
  const [idx, setIdx] = useState(0);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  const { data, isLoading } = useQuery({
    queryKey: ["campaign-carousel"],
    queryFn: async () => {
      const { data: c } = await supabase
        .from("campaigns")
        .select("*")
        .eq("active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!c) return null;
      const { data: parts } = await supabase
        .from("campaign_participants")
        .select("*")
        .eq("campaign_id", c.id)
        .order("sort_order");
      const withUrls = await Promise.all(
        (parts ?? []).map(async (p: any) => {
          if (!p.photo_path) return { ...p, _url: "" };
          const { data: signed } = await supabase.storage
            .from("campaign-photos")
            .createSignedUrl(p.photo_path, 60 * 60 * 6);
          return { ...p, _url: signed?.signedUrl || "" };
        })
      );
      return { campaign: c, participants: withUrls };
    },
  });

  const { closers, sdrs, closerPrize, sdrPrize, closerQ, sdrQ } = useMemo(() => {
    if (!data?.campaign) {
      return { closers: [] as Person[], sdrs: [] as Person[], closerPrize: "", sdrPrize: "", closerQ: "", sdrQ: "" };
    }
    const toPerson = (p: any): Person => ({
      name: p.name,
      url: p._url || "",
    });
    const cl = data.participants.filter((p: any) => p.role === "closer").map(toPerson).filter((p: Person) => p.url);
    const sd = data.participants.filter((p: any) => p.role === "sdr").map(toPerson).filter((p: Person) => p.url);
    return {
      closers: cl.length ? cl : FALLBACK_CLOSERS,
      sdrs: sd.length ? sd : FALLBACK_SDRS,
      closerPrize: data.campaign.closer_prize || "R$ 5.000,00",
      sdrPrize: data.campaign.sdr_prize || "R$ 3.000,00",
      closerQ: data.campaign.closer_question || "Quem vai levar",
      sdrQ: data.campaign.sdr_question || "Quem vai levar",
    };
  }, [data]);

  const semCampanha = !isLoading && !data?.campaign;
  const list = phase === "closer" ? closers : sdrs;
  const prize = phase === "closer" ? closerPrize : sdrPrize;
  const role = phase === "closer" ? "Closer" : "SDR";
  const question = phase === "closer" ? closerQ : sdrQ;

  // ciclo de fotos
  useEffect(() => {
    if (!list.length) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % list.length), PHOTO_MS);
    return () => clearInterval(t);
  }, [list.length]);

  // sem campanha ativa: fecha sozinho depois de um aviso curto
  useEffect(() => {
    if (!semCampanha) return;
    const t = setTimeout(() => onCloseRef.current?.(), EMPTY_MS);
    return () => clearTimeout(t);
  }, [semCampanha]);

  // troca fase closer -> sdr
  useEffect(() => {
    const t = setTimeout(() => {
      setIdx(0);
      setPhase("sdr");
    }, BLOCK_MS);
    return () => clearTimeout(t);
  }, []);

  // encerra após bloco de SDR
  useEffect(() => {
    if (phase !== "sdr") return;
    const t = setTimeout(() => onCloseRef.current?.(), BLOCK_MS);
    return () => clearTimeout(t);
  }, [phase]);

  if (semCampanha) {
    return (
      <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center gap-3 bg-[#050505]/95 px-6 text-center backdrop-blur-xl animate-fade-in">
        <Trophy className="h-12 w-12 text-[#bfff00]" />
        <h1 className="text-3xl font-black tracking-tight text-white md:text-4xl">Nenhuma campanha ativa</h1>
        <p className="max-w-md text-white/70">Quando uma campanha for cadastrada em "Gerenciar Campanha", ela aparece aqui.</p>
        <button onClick={onClose} className="mt-4 text-sm text-white/60 underline hover:text-white">fechar</button>
      </div>
    );
  }

  const person = list[idx % Math.max(1, list.length)];
  if (!person) return null;

  return (
    <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center overflow-hidden bg-[#050505]/95 backdrop-blur-xl animate-fade-in">
      {/* glow bg */}
      <div className="absolute inset-0 opacity-60 pointer-events-none">
        <div className="absolute -top-40 -left-40 w-[700px] h-[700px] rounded-full bg-[#bfff00] blur-[200px] animate-pulse" />
        <div className="absolute -bottom-40 -right-40 w-[700px] h-[700px] rounded-full bg-fuchsia-600 blur-[220px] animate-pulse" style={{ animationDelay: "1s" }} />
      </div>

      {/* Header campanha */}
      <div className="relative z-10 text-center mb-6 px-8">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#bfff00]/20 border border-[#bfff00]/40 mb-4">
          <Sparkles className="w-4 h-4 text-[#bfff00]" />
          <span className="text-[#bfff00] font-bold tracking-widest uppercase text-xs">
            Campanha do Mês
          </span>
          <Sparkles className="w-4 h-4 text-[#bfff00]" />
        </div>
        <h1 className="text-4xl md:text-5xl font-black tracking-tight text-white leading-tight">
          {question}
        </h1>
        <div className="mt-3 text-5xl md:text-6xl font-black text-[#bfff00] drop-shadow-[0_0_40px_rgba(191,255,0,0.6)]">
          {prize}
        </div>
        <div className="mt-2 text-lg md:text-xl text-white/70 font-semibold">
          para o melhor <span className="text-[#bfff00]">{role}</span> do mês?
        </div>
      </div>

      {/* Carrossel de foto */}
      <div className="relative z-10 flex items-center justify-center">
        <div className="relative">
          <div className="absolute -inset-4 rounded-full bg-gradient-to-r from-[#bfff00] via-emerald-400 to-fuchsia-500 blur-2xl opacity-70 animate-pulse" />
          <div
            key={`${phase}-${idx}`}
            className="relative w-[260px] h-[260px] md:w-[320px] md:h-[320px] rounded-full overflow-hidden border-[5px] border-[#bfff00] shadow-[0_0_60px_rgba(191,255,0,0.6)] animate-scale-in"
          >
            <img
              src={person.url}
              alt={person.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="absolute -top-3 -right-3 bg-[#bfff00] text-black rounded-full p-3 shadow-2xl animate-pulse">
            <Trophy className="w-7 h-7" />
          </div>
        </div>
      </div>

      {/* dots */}
      <div className="relative z-10 mt-8 flex gap-3">
        {list.map((_, i) => (
          <div
            key={i}
            className={`h-2 rounded-full transition-all ${
              i === idx ? "w-10 bg-[#bfff00]" : "w-2 bg-white/30"
            }`}
          />
        ))}
      </div>

      <button
        onClick={onClose}
        className="absolute bottom-8 right-8 z-20 text-white/50 hover:text-white text-sm underline"
      >
        fechar
      </button>
    </div>
  );
}