"use client";
import { useState } from "react";
import { Artist } from "@/db/schema";
import { GENRES } from "@/lib/gameEngine";

const AVATAR_STYLES = [
  { id: "mic", emoji: "🎤", label: "The Vocalist" },
  { id: "beats", emoji: "🎧", label: "The Producer" },
  { id: "guitar", emoji: "🎸", label: "The Rockstar" },
  { id: "dj", emoji: "🎛️", label: "The DJ" },
  { id: "rapper", emoji: "🧢", label: "The Rapper" },
  { id: "diva", emoji: "👑", label: "The Diva" },
  { id: "indie", emoji: "🌿", label: "The Indie Artist" },
  { id: "mysterious", emoji: "🎭", label: "The Mysterious One" },
];

interface Props {
  onCreated: (artist: Artist) => void;
}

export default function CreateArtist({ onCreated }: Props) {
  const [name, setName] = useState("");
  const [stageName, setStageName] = useState("");
  const [genre, setGenre] = useState(GENRES[0]);
  const [avatarStyle, setAvatarStyle] = useState(AVATAR_STYLES[0].id);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState(1);

  const selectedAvatar = AVATAR_STYLES.find(a => a.id === avatarStyle) ?? AVATAR_STYLES[0];

  async function handleCreate() {
    if (!name.trim() || !stageName.trim()) {
      setError("Please fill in all fields");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/artist/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, stageName, genre, avatarStyle }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onCreated(data.artist);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-80 h-80 bg-purple-600/20 rounded-full blur-3xl animate-float" />
        <div className="absolute -bottom-40 -right-40 w-80 h-80 bg-pink-600/20 rounded-full blur-3xl animate-float" style={{ animationDelay: "1.5s" }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8 animate-slide-up">
          <div className="text-6xl mb-4 animate-float">🎵</div>
          <h1 className="text-4xl font-black tracking-tight neon-purple mb-2">RISEUP</h1>
          <p className="text-gray-400 text-sm">Music Artist Simulator</p>
          <p className="text-gray-500 text-xs mt-1">From bedroom beats to global stardom</p>
        </div>

        <div className="glass rounded-2xl p-6 animate-slide-up" style={{ animationDelay: "0.1s" }}>
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-white mb-4">👤 Who Are You?</h2>

              <div>
                <label className="text-xs text-gray-400 uppercase tracking-wider mb-1 block">Real Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g. Marcus Johnson"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-purple-500 transition-colors"
                />
              </div>

              <div>
                <label className="text-xs text-gray-400 uppercase tracking-wider mb-1 block">Stage Name</label>
                <input
                  type="text"
                  value={stageName}
                  onChange={e => setStageName(e.target.value)}
                  placeholder="e.g. MARC X"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-purple-500 transition-colors"
                />
              </div>

              <button
                onClick={() => {
                  if (!name.trim() || !stageName.trim()) { setError("Fill in your name and stage name!"); return; }
                  setError("");
                  setStep(2);
                }}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 rounded-xl py-3 font-bold text-white transition-all active:scale-95"
              >
                Next →
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-white mb-4">🎵 Your Vibe?</h2>
              <label className="text-xs text-gray-400 uppercase tracking-wider mb-2 block">Choose Your Genre</label>
              <div className="grid grid-cols-3 gap-2">
                {GENRES.map(g => (
                  <button
                    key={g}
                    onClick={() => setGenre(g)}
                    className={`py-2 px-3 rounded-xl text-sm font-medium transition-all active:scale-95 ${
                      genre === g
                        ? "bg-purple-600 text-white border border-purple-400"
                        : "bg-white/5 text-gray-300 border border-white/10 hover:border-purple-500"
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setStep(1)} className="flex-1 bg-white/5 hover:bg-white/10 rounded-xl py-3 font-bold text-gray-300 transition-all">← Back</button>
                <button onClick={() => setStep(3)} className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl py-3 font-bold text-white transition-all active:scale-95">Next →</button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-white mb-4">🎭 Your Persona?</h2>
              <div className="grid grid-cols-4 gap-2">
                {AVATAR_STYLES.map(a => (
                  <button
                    key={a.id}
                    onClick={() => setAvatarStyle(a.id)}
                    className={`flex flex-col items-center gap-1 py-3 px-2 rounded-xl transition-all active:scale-95 ${
                      avatarStyle === a.id
                        ? "bg-purple-600/40 border-2 border-purple-400"
                        : "bg-white/5 border border-white/10 hover:border-purple-500"
                    }`}
                  >
                    <span className="text-2xl">{a.emoji}</span>
                    <span className="text-[10px] text-gray-300 text-center leading-tight">{a.label}</span>
                  </button>
                ))}
              </div>

              {/* Preview Card */}
              <div className="glass-dark rounded-xl p-4 text-center">
                <div className="text-4xl mb-2">{selectedAvatar.emoji}</div>
                <div className="font-bold text-white">{stageName || "Your Stage Name"}</div>
                <div className="text-sm text-gray-400">{genre} • {selectedAvatar.label}</div>
                <div className="text-xs text-gray-500 mt-1">Starting as an Underground artist...</div>
              </div>

              {error && <p className="text-red-400 text-sm text-center">{error}</p>}

              <div className="flex gap-3">
                <button onClick={() => setStep(2)} className="flex-1 bg-white/5 hover:bg-white/10 rounded-xl py-3 font-bold text-gray-300 transition-all">← Back</button>
                <button
                  onClick={handleCreate}
                  disabled={loading}
                  className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 rounded-xl py-3 font-bold text-white transition-all active:scale-95 disabled:opacity-50"
                >
                  {loading ? "Creating..." : "🚀 Start Career!"}
                </button>
              </div>
            </div>
          )}

          {error && step !== 3 && <p className="text-red-400 text-sm text-center mt-2">{error}</p>}
        </div>

        {/* Steps indicator */}
        <div className="flex justify-center gap-2 mt-6">
          {[1, 2, 3].map(s => (
            <div key={s} className={`h-1 rounded-full transition-all ${s === step ? "w-8 bg-purple-500" : s < step ? "w-4 bg-purple-800" : "w-4 bg-gray-700"}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
