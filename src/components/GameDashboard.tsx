"use client";
import { useState, useEffect, useCallback } from "react";
import { Artist, Song, Event, Activity } from "@/db/schema";
import {
  CAREER_STAGES,
  STUDIOS,
  SKILLS,
  ACHIEVEMENTS,
  getSkillUpgradeCost,
  formatNumber,
  formatMoney,
  GENRES,
} from "@/lib/gameEngine";

interface GameData {
  artist: Artist;
  songs: Song[];
  events: Event[];
  activities: Activity[];
}

type Tab = "home" | "studio" | "skills" | "songs" | "achievements" | "history";

interface ToastMsg {
  id: number;
  text: string;
  emoji: string;
  type: "success" | "error" | "special";
}

let toastId = 0;

interface Props {
  initialArtist: Artist;
  onSwitchCareer?: () => void;
}

export default function GameDashboard({ initialArtist, onSwitchCareer }: Props) {
  const [data, setData] = useState<GameData>({ artist: initialArtist, songs: [], events: [], activities: [] });
  const [tab, setTab] = useState<Tab>("home");
  const [loading, setLoading] = useState(false);
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const [activeEvent, setActiveEvent] = useState<Event | null>(null);
  const [showWeekSummary, setShowWeekSummary] = useState(false);
  const [weekSummary, setWeekSummary] = useState<Record<string, unknown> | null>(null);
  const [recordModal, setRecordModal] = useState(false);
  const [songTitle, setSongTitle] = useState("");
  const [songGenre, setSongGenre] = useState("");
  const [featuredArtist, setFeaturedArtist] = useState("");

  const artist = data.artist;

  const addToast = useCallback((text: string, emoji: string, type: ToastMsg["type"] = "success") => {
    const id = ++toastId;
    setToasts(prev => [...prev, { id, text, emoji, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  }, []);

  const fetchData = useCallback(async () => {
    const res = await fetch(`/api/artist/${artist.id}`);
    if (res.ok) {
      const d = await res.json();
      setData(d);
      // Check for unresolved events
      const pending = (d.events as Event[]).find((e: Event) => !e.resolved);
      if (pending && !activeEvent) setActiveEvent(pending);
    }
  }, [artist.id, activeEvent]);

  useEffect(() => {
    fetchData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const careerStage = CAREER_STAGES.find(s => s.id === artist.careerStage) ?? CAREER_STAGES[0];
  const nextStage = CAREER_STAGES.find(s => s.minReputation > artist.reputation);
  const studioInfo = STUDIOS[artist.studioLevel - 1];
  const nextStudio = STUDIOS[artist.studioLevel];

  const repProgress = nextStage
    ? Math.min(100, ((artist.reputation - (careerStage.minReputation)) / (nextStage.minReputation - careerStage.minReputation)) * 100)
    : 100;

  async function handleAdvanceWeek() {
    setLoading(true);
    try {
      const res = await fetch(`/api/artist/${artist.id}/advance-week`, { method: "POST" });
      const d = await res.json();
      if (!res.ok) { addToast(d.error, "❌", "error"); return; }

      setWeekSummary(d);
      setShowWeekSummary(true);

      if (d.event) setActiveEvent(d.event);
      if (d.unlockedAchievements?.length > 0) {
        for (const ach of d.unlockedAchievements) {
          setTimeout(() => addToast(`Achievement Unlocked: ${ach.label}`, ach.emoji, "special"), 500);
        }
      }
      await fetchData();
    } finally {
      setLoading(false);
    }
  }

  async function handleActivity(activity: string) {
    setLoading(true);
    try {
      const res = await fetch(`/api/artist/${artist.id}/practice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activity }),
      });
      const d = await res.json();
      if (!res.ok) { addToast(d.error, "❌", "error"); return; }
      addToast(d.description, activity === "rest" ? "😴" : activity === "promote" ? "📱" : activity === "hustle" ? "💼" : "🎓");
      await fetchData();
    } finally {
      setLoading(false);
    }
  }

  async function handleRecord() {
    setLoading(true);
    try {
      const res = await fetch(`/api/artist/${artist.id}/record`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: songTitle || undefined,
          genre: songGenre || artist.genre,
          featuredArtist: featuredArtist || undefined,
        }),
      });
      const d = await res.json();
      if (!res.ok) { addToast(d.error, "❌", "error"); return; }

      const { song, isViral, isHit, fansGained, unlockedAchievements } = d;
      setRecordModal(false);
      setSongTitle(""); setSongGenre(""); setFeaturedArtist("");

      if (isViral) addToast(`"${song.title}" went VIRAL! 🔥`, "🚀", "special");
      else if (isHit) addToast(`"${song.title}" is a HIT!`, "💥", "success");
      else addToast(`"${song.title}" released! +${formatNumber(fansGained)} fans`, "🎵");

      if (unlockedAchievements?.length > 0) {
        for (const ach of unlockedAchievements) {
          setTimeout(() => addToast(`Achievement: ${ach.label}`, ach.emoji, "special"), 700);
        }
      }
      setTab("songs");
      await fetchData();
    } finally {
      setLoading(false);
    }
  }

  async function handleUpgradeSkill(skill: string) {
    setLoading(true);
    try {
      const res = await fetch(`/api/artist/${artist.id}/upgrade-skill`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skill }),
      });
      const d = await res.json();
      if (!res.ok) { addToast(d.error, "❌", "error"); return; }
      addToast(`${skill} upgraded to level ${d.newLevel}!`, "⬆️");
      await fetchData();
    } finally {
      setLoading(false);
    }
  }

  async function handleUpgradeStudio() {
    setLoading(true);
    try {
      const res = await fetch(`/api/artist/${artist.id}/upgrade-studio`, { method: "POST" });
      const d = await res.json();
      if (!res.ok) { addToast(d.error, "❌", "error"); return; }
      addToast(`Studio upgraded to ${d.newStudio.name}!`, "🎙️", "special");
      if (d.unlockedAchievements?.length > 0) {
        for (const ach of d.unlockedAchievements) {
          setTimeout(() => addToast(`Achievement: ${ach.label}`, ach.emoji, "special"), 500);
        }
      }
      await fetchData();
    } finally {
      setLoading(false);
    }
  }

  async function handleResolveEvent(choiceIndex: number) {
    if (!activeEvent) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/artist/${artist.id}/resolve-event`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: activeEvent.id, choiceIndex }),
      });
      const d = await res.json();
      if (!res.ok) { addToast(d.error, "❌", "error"); return; }
      addToast(d.outcome, "✅");
      setActiveEvent(null);
      if (d.unlockedAchievements?.length > 0) {
        for (const ach of d.unlockedAchievements) {
          setTimeout(() => addToast(`Achievement: ${ach.label}`, ach.emoji, "special"), 500);
        }
      }
      await fetchData();
    } finally {
      setLoading(false);
    }
  }

  const avatarEmoji: Record<string, string> = {
    mic: "🎤", beats: "🎧", guitar: "🎸", dj: "🎛️",
    rapper: "🧢", diva: "👑", indie: "🌿", mysterious: "🎭", default: "🎵",
  };
  const certEmoji: Record<string, string> = {
    silver: "🥈", gold: "🥇", platinum: "💿", diamond: "💎",
  };
  const activityEmoji: Record<string, string> = {
    record: "🎙️", practice: "🎓", promote: "📱", rest: "😴", hustle: "💼",
  };

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col max-w-md mx-auto relative">
      {/* Toast notifications */}
      <div className="fixed top-4 right-4 left-4 z-50 flex flex-col gap-2 pointer-events-none max-w-md mx-auto">
        {toasts.map(t => (
          <div
            key={t.id}
            className={`animate-bounce-in rounded-xl px-4 py-3 flex items-center gap-3 shadow-xl ${
              t.type === "special" ? "bg-gradient-to-r from-purple-600 to-pink-600 border border-purple-400" :
              t.type === "error" ? "bg-red-900/90 border border-red-500" :
              "bg-gray-800/95 border border-white/20"
            }`}
          >
            <span className="text-xl">{t.emoji}</span>
            <span className="text-sm font-medium text-white">{t.text}</span>
          </div>
        ))}
      </div>

      {/* Event Modal */}
      {activeEvent && (
        <div className="fixed inset-0 z-40 flex items-end justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="glass rounded-2xl p-5 w-full max-w-md animate-slide-up">
            <div className="text-3xl mb-2 text-center">{
              { gig: "🎸", social_media: "📱", collab: "🤝", interview: "🎙️",
                award: "🏆", scandal: "🔥", deal: "📄", tour: "✈️" }[activeEvent.type] ?? "⚡"
            }</div>
            <h3 className="text-lg font-bold text-white text-center mb-1">{activeEvent.title}</h3>
            <p className="text-gray-300 text-sm text-center mb-4">{activeEvent.description}</p>
            <div className="space-y-2">
              {(activeEvent.choices as Array<{ label: string; emoji: string; description: string }>).map((choice, i) => (
                <button
                  key={i}
                  onClick={() => handleResolveEvent(i)}
                  disabled={loading}
                  className="w-full glass-dark hover:bg-white/10 rounded-xl px-4 py-3 text-left transition-all active:scale-95 disabled:opacity-50"
                >
                  <div className="flex items-center gap-2 font-semibold text-white">
                    <span>{choice.emoji}</span>
                    <span>{choice.label}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Week Summary Modal */}
      {showWeekSummary && weekSummary && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="glass rounded-2xl p-5 w-full max-w-md animate-bounce-in">
            <div className="text-3xl text-center mb-2">📅</div>
            <h3 className="text-lg font-bold text-white text-center mb-3">Week {(weekSummary.newWeek as number) - 1} Recap</h3>
            <div className="space-y-2 mb-4">
              <div className="flex justify-between items-center glass-dark rounded-lg px-3 py-2">
                <span className="text-gray-400 text-sm">💰 Royalties</span>
                <span className="text-green-400 font-bold">{formatMoney(weekSummary.weeklyRoyalties as number)}</span>
              </div>
              <div className="flex justify-between items-center glass-dark rounded-lg px-3 py-2">
                <span className="text-gray-400 text-sm">👥 New Fans</span>
                <span className="text-purple-400 font-bold">+{formatNumber(weekSummary.passiveFanGrowth as number)}</span>
              </div>
              <div className="flex justify-between items-center glass-dark rounded-lg px-3 py-2">
                <span className="text-gray-400 text-sm">🎵 New Streams</span>
                <span className="text-blue-400 font-bold">+{formatNumber(weekSummary.newStreams as number)}</span>
              </div>
              <div className="flex justify-between items-center glass-dark rounded-lg px-3 py-2">
                <span className="text-gray-400 text-sm">⚡ Energy</span>
                <span className="text-yellow-400 font-bold">+{weekSummary.energyRecovered as number}</span>
              </div>
            </div>
            <button
              onClick={() => setShowWeekSummary(false)}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl py-3 font-bold text-white"
            >
              Let&apos;s Go! 🚀
            </button>
          </div>
        </div>
      )}

      {/* Record Modal */}
      {recordModal && (
        <div className="fixed inset-0 z-40 flex items-end justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="glass rounded-2xl p-5 w-full max-w-md animate-slide-up">
            <h3 className="text-xl font-bold text-white mb-4">🎵 New Track</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-gray-400 uppercase tracking-wider mb-1 block">Song Title (optional)</label>
                <input
                  type="text"
                  value={songTitle}
                  onChange={e => setSongTitle(e.target.value)}
                  placeholder="Leave blank for auto-generated"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-purple-500 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-gray-400 uppercase tracking-wider mb-1 block">Genre</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {GENRES.slice(0, 9).map(g => (
                    <button
                      key={g}
                      onClick={() => setSongGenre(g)}
                      className={`py-1.5 px-2 rounded-lg text-xs font-medium transition-all ${
                        (songGenre || artist.genre) === g
                          ? "bg-purple-600 text-white"
                          : "bg-white/5 text-gray-400 hover:bg-white/10"
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs text-gray-400 uppercase tracking-wider mb-1 block">Featured Artist (optional)</label>
                <input
                  type="text"
                  value={featuredArtist}
                  onChange={e => setFeaturedArtist(e.target.value)}
                  placeholder="e.g. DJ Nova"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-purple-500 text-sm"
                />
              </div>

              <div className="glass-dark rounded-xl px-3 py-2">
                <p className="text-xs text-gray-400">Energy cost: <span className="text-yellow-400">-30 ⚡</span></p>
                <p className="text-xs text-gray-400">Your energy: <span className={artist.energy >= 30 ? "text-green-400" : "text-red-400"}>{artist.energy}⚡</span></p>
              </div>

              <div className="flex gap-3">
                <button onClick={() => setRecordModal(false)} className="flex-1 bg-white/5 rounded-xl py-3 font-bold text-gray-300">Cancel</button>
                <button
                  onClick={handleRecord}
                  disabled={loading || artist.energy < 20}
                  className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl py-3 font-bold text-white disabled:opacity-50"
                >
                  {loading ? "Recording..." : "🎙️ Drop It!"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="glass-dark sticky top-0 z-30 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="text-3xl animate-float">{avatarEmoji[artist.avatarStyle] ?? "🎵"}</div>
            <div>
              <div className="font-black text-white text-sm">{artist.stageName}</div>
              <div className="text-xs font-medium" style={{ color: careerStage.color }}>{careerStage.label}</div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <div className="text-green-400 font-bold text-sm">{formatMoney(artist.money)}</div>
            <div className="flex items-center gap-2">
              <div className="text-gray-400 text-xs">Week {artist.week}</div>
              {onSwitchCareer && (
                <button
                  onClick={onSwitchCareer}
                  title="Switch career"
                  className="text-gray-500 hover:text-gray-300 text-xs"
                >
                  ⋯
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Stats bar */}
        <div className="grid grid-cols-3 gap-2 mt-3 text-center">
          <div className="glass rounded-lg py-1.5">
            <div className="text-xs text-gray-500">Fans</div>
            <div className="text-purple-400 font-bold text-sm">{formatNumber(artist.fans)}</div>
          </div>
          <div className="glass rounded-lg py-1.5">
            <div className="text-xs text-gray-500">Streams</div>
            <div className="text-blue-400 font-bold text-sm">{formatNumber(artist.totalStreams)}</div>
          </div>
          <div className="glass rounded-lg py-1.5">
            <div className="text-xs text-gray-500">Energy</div>
            <div className={`font-bold text-sm ${artist.energy > 60 ? "text-green-400" : artist.energy > 30 ? "text-yellow-400" : "text-red-400"}`}>
              {artist.energy}⚡
            </div>
          </div>
        </div>

        {/* Rep progress */}
        <div className="mt-2">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>Rep: {formatNumber(artist.reputation)}</span>
            {nextStage && <span>→ {nextStage.label} @ {formatNumber(nextStage.minReputation)}</span>}
          </div>
          <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${repProgress}%`,
                background: `linear-gradient(90deg, ${careerStage.color}, ${nextStage?.color ?? careerStage.color})`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto pb-24">

        {/* HOME TAB */}
        {tab === "home" && (
          <div className="p-4 space-y-4 animate-slide-up">
            {/* Advance week */}
            <button
              onClick={handleAdvanceWeek}
              disabled={loading}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 rounded-2xl py-4 font-black text-white text-lg transition-all active:scale-95 disabled:opacity-50 animate-pulse-glow"
            >
              {loading ? "⏳ Processing..." : "⏭️ Advance to Next Week"}
            </button>

            {/* Actions */}
            <h3 className="text-xs text-gray-500 uppercase tracking-wider font-bold">This Week&apos;s Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setRecordModal(true)}
                className="glass hover:bg-white/10 rounded-xl p-4 text-left transition-all active:scale-95"
              >
                <div className="text-2xl mb-2">🎙️</div>
                <div className="font-bold text-white text-sm">Record Song</div>
                <div className="text-xs text-gray-400">-30 ⚡</div>
              </button>
              <button
                onClick={() => handleActivity("practice")}
                disabled={loading}
                className="glass hover:bg-white/10 rounded-xl p-4 text-left transition-all active:scale-95 disabled:opacity-50"
              >
                <div className="text-2xl mb-2">🎓</div>
                <div className="font-bold text-white text-sm">Practice</div>
                <div className="text-xs text-gray-400">Boost a skill • -15⚡</div>
              </button>
              <button
                onClick={() => handleActivity("promote")}
                disabled={loading}
                className="glass hover:bg-white/10 rounded-xl p-4 text-left transition-all active:scale-95 disabled:opacity-50"
              >
                <div className="text-2xl mb-2">📱</div>
                <div className="font-bold text-white text-sm">Promote</div>
                <div className="text-xs text-gray-400">Grow fans • -10⚡</div>
              </button>
              <button
                onClick={() => handleActivity("hustle")}
                disabled={loading}
                className="glass hover:bg-white/10 rounded-xl p-4 text-left transition-all active:scale-95 disabled:opacity-50"
              >
                <div className="text-2xl mb-2">💼</div>
                <div className="font-bold text-white text-sm">Hustle</div>
                <div className="text-xs text-gray-400">Earn cash • -20⚡</div>
              </button>
            </div>
            <button
              onClick={() => handleActivity("rest")}
              disabled={loading}
              className="w-full glass hover:bg-white/10 rounded-xl py-3 font-bold text-gray-300 text-sm transition-all active:scale-95 disabled:opacity-50"
            >
              😴 Rest & Recharge (+30⚡)
            </button>

            {/* Career info */}
            <button
              onClick={() => setTab("studio")}
              className="w-full glass hover:bg-white/10 rounded-xl p-4 text-left transition-all active:scale-95"
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg">{studioInfo?.icon}</span>
                <div className="flex-1">
                  <div className="font-bold text-white text-sm">{studioInfo?.name}</div>
                  <div className="text-xs text-gray-400">{studioInfo?.description} • {studioInfo?.multiplier}x multiplier</div>
                </div>
                <span className="text-gray-500 text-sm">→</span>
              </div>
              {nextStudio ? (
                <div className="text-xs text-purple-400 mt-1">
                  Upgrade to {nextStudio.name} for {formatMoney(nextStudio.cost)}
                </div>
              ) : (
                <div className="text-xs text-yellow-400 font-bold mt-1">🏆 Max Studio Level!</div>
              )}
            </button>

            {/* Monthly listeners */}
            <div className="glass-dark rounded-xl p-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-400">📊 Monthly Listeners</span>
                <span className="text-white font-bold">{formatNumber(artist.monthlyListeners)}</span>
              </div>
              <div className="flex justify-between items-center mt-1">
                <span className="text-sm text-gray-400">🎵 Genre</span>
                <span className="text-purple-400 font-medium text-sm">{artist.genre}</span>
              </div>
            </div>
          </div>
        )}

        {/* STUDIO TAB */}
        {tab === "studio" && (
          <div className="p-4 space-y-4 animate-slide-up">
            <h3 className="text-xs text-gray-500 uppercase tracking-wider font-bold">🎛️ Your Studio</h3>
            <p className="text-xs text-gray-500">A better studio multiplies the quality of every song you record.</p>
            <div className="space-y-3">
              {STUDIOS.map(studio => {
                const isCurrent = studio.level === artist.studioLevel;
                const isUnlocked = studio.level <= artist.studioLevel;
                const isNext = studio.level === artist.studioLevel + 1;
                const canAfford = artist.money >= studio.cost;
                return (
                  <div
                    key={studio.level}
                    className={`rounded-xl p-4 transition-all ${
                      isCurrent
                        ? "glass border border-purple-500/50"
                        : isUnlocked
                        ? "glass-dark opacity-70"
                        : "bg-white/3"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{studio.icon}</span>
                        <div>
                          <div className="font-bold text-white text-sm flex items-center gap-2">
                            {studio.name}
                            {isCurrent && (
                              <span className="text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/30 rounded px-1.5 py-0.5">
                                CURRENT
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-gray-400">{studio.description}</div>
                        </div>
                      </div>
                      <div className="text-right text-xs text-gray-400">{studio.multiplier}x</div>
                    </div>
                    {isNext && (
                      <button
                        onClick={handleUpgradeStudio}
                        disabled={loading || !canAfford}
                        className="w-full mt-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 rounded-xl py-2 text-sm font-bold text-white transition-all active:scale-95 disabled:opacity-40"
                      >
                        Upgrade — {formatMoney(studio.cost)}
                      </button>
                    )}
                    {!isUnlocked && !isNext && (
                      <div className="mt-2 text-xs text-gray-500 text-center">🔒 Reach level {studio.level - 1} first</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SKILLS TAB */}
        {tab === "skills" && (
          <div className="p-4 space-y-4 animate-slide-up">
            <h3 className="text-xs text-gray-500 uppercase tracking-wider font-bold">🎯 Skill Development</h3>
            <p className="text-xs text-gray-500">Upgrade skills to improve your music quality and career performance.</p>
            {SKILLS.map(skill => {
              const level = artist[skill.key] as number;
              const cost = getSkillUpgradeCost(level);
              const canAfford = artist.money >= cost;
              const isMax = level >= 100;
              return (
                <div key={skill.key} className="glass rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{skill.icon}</span>
                      <div>
                        <div className="font-bold text-white text-sm">{skill.label}</div>
                        <div className="text-xs text-gray-500">{skill.description}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-black text-white">{level}</div>
                      <div className="text-xs text-gray-500">/ 100</div>
                    </div>
                  </div>
                  <div className="h-2 bg-white/10 rounded-full overflow-hidden mb-3">
                    <div
                      className="h-full rounded-full transition-all duration-500 bg-gradient-to-r from-purple-500 to-pink-500"
                      style={{ width: `${level}%` }}
                    />
                  </div>
                  {isMax ? (
                    <div className="text-center text-xs text-yellow-400 font-bold">✨ MAXED OUT!</div>
                  ) : (
                    <button
                      onClick={() => handleUpgradeSkill(skill.key)}
                      disabled={loading || !canAfford}
                      className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 rounded-xl py-2 text-sm font-bold text-white transition-all active:scale-95 disabled:opacity-40"
                    >
                      Upgrade +1 — {formatMoney(cost)}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* SONGS TAB */}
        {tab === "songs" && (
          <div className="p-4 space-y-3 animate-slide-up">
            <div className="flex justify-between items-center">
              <h3 className="text-xs text-gray-500 uppercase tracking-wider font-bold">🎵 Discography ({data.songs.length})</h3>
              <button
                onClick={() => setRecordModal(true)}
                className="text-xs bg-purple-600 hover:bg-purple-500 rounded-lg px-3 py-1.5 font-bold text-white"
              >
                + New Track
              </button>
            </div>
            {data.songs.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-5xl mb-4">🎵</div>
                <p className="text-gray-500">No songs yet. Hit the studio!</p>
                <button
                  onClick={() => setRecordModal(true)}
                  className="mt-4 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl px-6 py-2.5 text-sm font-bold text-white"
                >
                  Record First Track
                </button>
              </div>
            ) : (
              data.songs.map((song) => (
                <div key={song.id} className="glass rounded-xl p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white text-sm">{song.title}</span>
                        {song.isViral && <span className="text-xs bg-red-500/20 text-red-400 border border-red-500/30 rounded px-1.5 py-0.5">🔥 VIRAL</span>}
                        {song.isHit && !song.isViral && <span className="text-xs bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 rounded px-1.5 py-0.5">💥 HIT</span>}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5">{song.genre}{song.featuredArtist ? ` ft. ${song.featuredArtist}` : ""}</div>
                    </div>
                    <div className="text-right">
                      {song.certification && (
                        <div className="text-lg">{certEmoji[song.certification]}</div>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="glass-dark rounded-lg py-1.5">
                      <div className="text-xs text-gray-500">Streams</div>
                      <div className="text-blue-400 text-sm font-bold">{formatNumber(song.streams)}</div>
                    </div>
                    <div className="glass-dark rounded-lg py-1.5">
                      <div className="text-xs text-gray-500">Weekly</div>
                      <div className="text-purple-400 text-sm font-bold">{formatNumber(song.weeklyStreams)}</div>
                    </div>
                    <div className="glass-dark rounded-lg py-1.5">
                      <div className="text-xs text-gray-500">Quality</div>
                      <div className={`text-sm font-bold ${song.quality >= 80 ? "text-green-400" : song.quality >= 60 ? "text-yellow-400" : "text-gray-400"}`}>
                        {song.quality}/100
                      </div>
                    </div>
                  </div>
                  {song.peakChartPosition && (
                    <div className="mt-2 text-xs text-gray-400 text-center">📈 Peaked at #{ song.peakChartPosition} on charts</div>
                  )}
                  <div className="mt-2 text-xs text-gray-400 text-center">💰 {formatMoney(song.royaltiesEarned)} earned</div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ACHIEVEMENTS TAB */}
        {tab === "achievements" && (
          <div className="p-4 space-y-3 animate-slide-up">
            <h3 className="text-xs text-gray-500 uppercase tracking-wider font-bold">🏆 Achievements</h3>
            <p className="text-xs text-gray-500">{((artist.achievements as string[]) || []).length}/{ACHIEVEMENTS.length} unlocked</p>
            <div className="grid grid-cols-1 gap-2">
              {ACHIEVEMENTS.map(ach => {
                const unlocked = ((artist.achievements as string[]) || []).includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`rounded-xl p-3 flex items-center gap-3 transition-all ${
                      unlocked ? "glass border border-yellow-500/30" : "bg-white/3 opacity-40"
                    }`}
                  >
                    <div className={`text-2xl ${unlocked ? "" : "grayscale"}`}>{ach.emoji}</div>
                    <div>
                      <div className={`font-bold text-sm ${unlocked ? "text-white" : "text-gray-600"}`}>{ach.label}</div>
                      <div className="text-xs text-gray-500">{ach.description}</div>
                    </div>
                    {unlocked && <div className="ml-auto text-yellow-400 text-sm">✓</div>}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* HISTORY TAB */}
        {tab === "history" && (
          <div className="p-4 space-y-3 animate-slide-up">
            <h3 className="text-xs text-gray-500 uppercase tracking-wider font-bold">📜 Activity Log</h3>
            {data.activities.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-5xl mb-4">📜</div>
                <p className="text-gray-500">Nothing to show yet. Get to work!</p>
              </div>
            ) : (
              data.activities.map(act => (
                <div key={act.id} className="glass rounded-xl p-3 flex items-start gap-3">
                  <div className="text-xl">{activityEmoji[act.type] ?? "⚡"}</div>
                  <div className="flex-1">
                    <div className="text-sm text-white">{act.description}</div>
                    <div className="text-xs text-gray-500 mt-0.5">Week {act.week}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto glass-dark border-t border-white/10 px-2 py-2 z-30">
        <div className="grid grid-cols-6 gap-1">
          {[
            { id: "home", emoji: "🏠", label: "Home" },
            { id: "studio", emoji: "🎛️", label: "Studio" },
            { id: "skills", emoji: "📈", label: "Skills" },
            { id: "songs", emoji: "🎵", label: "Songs" },
            { id: "achievements", emoji: "🏆", label: "Wins" },
            { id: "history", emoji: "📜", label: "Log" },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as Tab)}
              className={`flex flex-col items-center gap-0.5 py-2 px-1 rounded-xl transition-all ${
                tab === t.id
                  ? "bg-purple-600/30 border border-purple-500/50"
                  : "hover:bg-white/5"
              }`}
            >
              <span className="text-xl">{t.emoji}</span>
              <span className={`text-[10px] font-medium ${tab === t.id ? "text-purple-400" : "text-gray-500"}`}>
                {t.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
