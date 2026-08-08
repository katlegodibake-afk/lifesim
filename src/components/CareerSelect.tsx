"use client";
import { useEffect, useState } from "react";
import { Artist } from "@/db/schema";
import { CAREER_STAGES, formatMoney, formatNumber } from "@/lib/gameEngine";

const avatarEmoji: Record<string, string> = {
  mic: "🎤", beats: "🎧", guitar: "🎸", dj: "🎛️",
  rapper: "🧢", diva: "👑", indie: "🌿", mysterious: "🎭", default: "🎵",
};

interface Props {
  artistIds: string[];
  activeArtistId?: string | null;
  onSelect: (artist: Artist) => void;
  onRemove: (id: string) => void;
  onNewCareer: () => void;
  onCancel?: () => void;
}

export default function CareerSelect({ artistIds, activeArtistId, onSelect, onRemove, onNewCareer, onCancel }: Props) {
  const [careers, setCareers] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const results = await Promise.all(
        artistIds.map(async id => {
          try {
            const res = await fetch(`/api/artist/${id}`);
            if (!res.ok) return null;
            const data = await res.json();
            return data.artist as Artist;
          } catch {
            return null;
          }
        })
      );
      if (!cancelled) {
        const found = results.filter((a): a is Artist => a !== null);
        setCareers(found);
        setLoading(false);
        // Clean up any ids that no longer resolve to a real artist.
        const validIds = new Set(found.map(a => String(a.id)));
        artistIds.filter(id => !validIds.has(id)).forEach(id => onRemove(id));
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artistIds.join(",")]);

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-80 h-80 bg-purple-600/20 rounded-full blur-3xl animate-float" />
        <div className="absolute -bottom-40 -right-40 w-80 h-80 bg-pink-600/20 rounded-full blur-3xl animate-float" style={{ animationDelay: "1.5s" }} />
      </div>

      <div className="relative z-10 w-full max-w-md">
        <div className="text-center mb-6 animate-slide-up">
          <div className="text-5xl mb-3">🎵</div>
          <h1 className="text-2xl font-black tracking-tight neon-purple mb-1">Your Careers</h1>
          <p className="text-gray-500 text-xs">Pick up where you left off, or start something new</p>
        </div>

        <div className="glass rounded-2xl p-4 space-y-3 animate-slide-up" style={{ animationDelay: "0.1s" }}>
          {loading && (
            <p className="text-center text-gray-500 text-sm py-6">Loading your careers...</p>
          )}

          {!loading && careers.length === 0 && (
            <p className="text-center text-gray-500 text-sm py-6">No saved careers on this device yet.</p>
          )}

          {!loading && careers.map(artist => {
            const stage = CAREER_STAGES.find(s => s.id === artist.careerStage) ?? CAREER_STAGES[0];
            const isActive = activeArtistId === String(artist.id);
            return (
              <div
                key={artist.id}
                className={`rounded-xl p-3 flex items-center gap-3 transition-all ${
                  isActive ? "glass-dark border border-purple-500/50" : "bg-white/5"
                }`}
              >
                <div className="text-3xl">{avatarEmoji[artist.avatarStyle] ?? "🎵"}</div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-white text-sm truncate">{artist.stageName}</div>
                  <div className="text-xs" style={{ color: stage.color }}>{stage.label} • Week {artist.week}</div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    {formatNumber(artist.fans)} fans • {formatMoney(artist.money)}
                  </div>
                </div>
                <div className="flex flex-col gap-1.5 items-end">
                  <button
                    onClick={() => onSelect(artist)}
                    className="text-xs bg-purple-600 hover:bg-purple-500 rounded-lg px-3 py-1.5 font-bold text-white whitespace-nowrap"
                  >
                    {isActive ? "Resume" : "Play"}
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Forget "${artist.stageName}" on this device? This won't delete the career from the database.`)) {
                        onRemove(String(artist.id));
                        setCareers(prev => prev.filter(a => a.id !== artist.id));
                      }
                    }}
                    className="text-[10px] text-gray-500 hover:text-red-400"
                  >
                    Forget
                  </button>
                </div>
              </div>
            );
          })}

          <button
            onClick={onNewCareer}
            className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 rounded-xl py-3 font-bold text-white transition-all active:scale-95"
          >
            🚀 Start New Career
          </button>

          {onCancel && (
            <button
              onClick={onCancel}
              className="w-full bg-white/5 hover:bg-white/10 rounded-xl py-2.5 font-medium text-gray-300 text-sm transition-all"
            >
              ← Back
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
