import { Artist, Song } from "@/db/schema";

export const GENRES = [
  "Pop", "Hip-Hop", "R&B", "Rock", "Electronic", "Afrobeats",
  "Latin", "Country", "Drill", "Jazz", "Soul", "Reggae"
];

export const CAREER_STAGES = [
  { id: "underground", label: "Underground", minReputation: 0, color: "#6b7280" },
  { id: "indie", label: "Indie Star", minReputation: 200, color: "#8b5cf6" },
  { id: "rising", label: "Rising Artist", minReputation: 600, color: "#3b82f6" },
  { id: "mainstream", label: "Mainstream", minReputation: 1500, color: "#f59e0b" },
  { id: "superstar", label: "Superstar", minReputation: 4000, color: "#ef4444" },
  { id: "legend", label: "Legend", minReputation: 10000, color: "#ec4899" },
];

export const STUDIOS = [
  { level: 1, name: "Bedroom Studio", icon: "🛏️", cost: 0, multiplier: 1.0, description: "Where legends begin" },
  { level: 2, name: "Garage Studio", icon: "🏠", cost: 2000, multiplier: 1.5, description: "Room to breathe" },
  { level: 3, name: "Professional Studio", icon: "🎙️", cost: 10000, multiplier: 2.5, description: "Industry quality" },
  { level: 4, name: "Hit Factory", icon: "🏙️", cost: 50000, multiplier: 4.0, description: "Where hits are made" },
];

export const SKILLS = [
  { key: "songwriting", label: "Songwriting", icon: "✍️", description: "Affects song quality" },
  { key: "vocals", label: "Vocals", icon: "🎤", description: "Vocal performance quality" },
  { key: "rhythm", label: "Rhythm", icon: "🥁", description: "Beat and flow mastery" },
  { key: "marketing", label: "Marketing", icon: "📢", description: "Promotion effectiveness" },
  { key: "virality", label: "Virality", icon: "🔥", description: "Chance to go viral" },
  { key: "charisma", label: "Charisma", icon: "⭐", description: "Fan connection & events" },
] as const;

export type SkillKey = typeof SKILLS[number]["key"];

export function getSkillUpgradeCost(currentLevel: number): number {
  return Math.floor(100 * Math.pow(1.4, currentLevel));
}

export function calculateSongQuality(artist: Artist): number {
  const base = (artist.songwriting * 0.4 + artist.vocals * 0.3 + artist.rhythm * 0.3);
  const studioMultiplier = STUDIOS[artist.studioLevel - 1]?.multiplier ?? 1;
  const randomFactor = 0.8 + Math.random() * 0.4;
  return Math.min(100, Math.round(base * randomFactor * (studioMultiplier * 0.3 + 0.7)));
}

export function calculateInitialStreams(quality: number, artist: Artist, hasFeat: boolean): number {
  const fansBase = Math.max(artist.fans * 0.1, 500);
  const qualityMult = quality / 100;
  const viralChance = artist.virality / 100;
  const featBonus = hasFeat ? 1.4 : 1;
  const marketingBonus = 1 + (artist.marketing / 200);
  const random = 0.6 + Math.random() * 0.8;

  let streams = fansBase * qualityMult * featBonus * marketingBonus * random;

  // Viral chance
  if (Math.random() < viralChance * 0.15) {
    streams *= 5 + Math.random() * 10;
  }

  return Math.round(streams);
}

export function getWeeklyStreamDecay(song: Song, artist: Artist): number {
  const ageInWeeks = 1;
  const decayRate = song.isViral ? 0.85 : song.isHit ? 0.92 : 0.80;
  return Math.round(song.weeklyStreams * decayRate * (1 + artist.marketing / 500));
}

export function getSongCertification(streams: number): string | null {
  if (streams >= 50_000_000) return "diamond";
  if (streams >= 10_000_000) return "platinum";
  if (streams >= 2_000_000) return "gold";
  if (streams >= 500_000) return "silver";
  return null;
}

export function calculateRoyalties(streams: number): number {
  return streams * 0.004; // $0.004 per stream
}

export function getCareerStage(reputation: number): string {
  let stage = CAREER_STAGES[0];
  for (const s of CAREER_STAGES) {
    if (reputation >= s.minReputation) stage = s;
  }
  return stage.id;
}

export function getRepGain(song: Song, artist: Artist): number {
  const base = Math.round(song.quality * 0.5 + song.streams / 1000);
  const charismaBonus = 1 + artist.charisma / 200;
  return Math.round(base * charismaBonus);
}

export type EventChoice = {
  label: string;
  emoji: string;
  effect: Partial<{
    money: number;
    fans: number;
    reputation: number;
    energy: number;
    songwriting: number;
    vocals: number;
    marketing: number;
    virality: number;
    charisma: number;
    rhythm: number;
  }>;
  description: string;
};

export type GameEvent = {
  type: string;
  title: string;
  description: string;
  emoji: string;
  choices: EventChoice[];
};

export function generateRandomEvent(artist: Artist, week: number): GameEvent | null {
  // Probability of an event this week
  if (Math.random() > 0.55) return null;

  const stage = getCareerStage(artist.reputation);

  const allEvents: GameEvent[] = [
    // Gigs
    {
      type: "gig",
      emoji: "🎸",
      title: "Local Venue Wants You!",
      description: `${artist.stageName}, The Underground Club wants you to perform this Friday. Small crowd but great exposure.`,
      choices: [
        {
          label: "Perform",
          emoji: "🎤",
          effect: { money: 200 + artist.charisma * 3, fans: 50 + artist.charisma * 2, energy: -20, reputation: 15 },
          description: "You rocked the crowd! Gained fans and cash."
        },
        {
          label: "Skip It",
          emoji: "😴",
          effect: { energy: 10, reputation: -5 },
          description: "You needed the rest. Reputation took a small hit."
        }
      ]
    },
    {
      type: "gig",
      emoji: "🎪",
      title: "Festival Spot Available",
      description: `A local music festival needs a last-minute act. This could get you in front of thousands!`,
      choices: [
        {
          label: "Accept & Perform",
          emoji: "🎶",
          effect: { money: 800, fans: 300 + artist.charisma * 5, energy: -30, reputation: 30, charisma: 1 },
          description: "You killed it! The crowd went wild."
        },
        {
          label: "Decline — Not Ready",
          emoji: "🙅",
          effect: { energy: 5, songwriting: 1 },
          description: "You used the time to write more songs."
        }
      ]
    },
    // Social media
    {
      type: "social_media",
      emoji: "📱",
      title: "Viral Challenge Trend",
      description: "A dance challenge using one of your songs is trending. Do you lean in?",
      choices: [
        {
          label: "Go All In",
          emoji: "🚀",
          effect: { fans: 500 + artist.virality * 10, virality: 2, reputation: 20, energy: -10 },
          description: "You went viral! Streams are through the roof."
        },
        {
          label: "Stay Low-Key",
          emoji: "🤫",
          effect: { reputation: 5, charisma: 1 },
          description: "You maintained your mystique."
        }
      ]
    },
    {
      type: "social_media",
      emoji: "🎥",
      title: "Music Video Opportunity",
      description: "A director wants to shoot a low-budget video for your latest track.",
      choices: [
        {
          label: "Film It",
          emoji: "🎬",
          effect: { money: -500, fans: 400, virality: 2, reputation: 25 },
          description: "The video got great traction online!"
        },
        {
          label: "Skip It",
          emoji: "💰",
          effect: { money: 0, energy: 5 },
          description: "You saved the cash for studio time."
        }
      ]
    },
    // Collabs
    {
      type: "collab",
      emoji: "🤝",
      title: "Collab Request",
      description: `Another artist wants to feature on your next track. This could open new audiences.`,
      choices: [
        {
          label: "Accept Collab",
          emoji: "✅",
          effect: { fans: 600, reputation: 35, songwriting: 1, energy: -15 },
          description: "The collab dropped and both fanbases loved it!"
        },
        {
          label: "Go Solo",
          emoji: "🎯",
          effect: { reputation: 10, energy: -5 },
          description: "You kept your artistic vision pure."
        }
      ]
    },
    // Interviews
    {
      type: "interview",
      emoji: "🎙️",
      title: "Podcast Interview Invite",
      description: "A popular music podcast wants to sit down with you for an interview.",
      choices: [
        {
          label: "Do the Interview",
          emoji: "📻",
          effect: { fans: 250, charisma: 2, marketing: 1, reputation: 20, energy: -10 },
          description: "The episode got great reviews!"
        },
        {
          label: "Politely Decline",
          emoji: "✉️",
          effect: { energy: 5 },
          description: "You focused on your music."
        }
      ]
    },
    // Awards
    {
      type: "award",
      emoji: "🏆",
      title: "Award Nomination!",
      description: `You've been nominated for Best New Artist at the city music awards!`,
      choices: [
        {
          label: "Attend & Campaign",
          emoji: "🌟",
          effect: { money: -200, fans: 800, reputation: 60, charisma: 2, energy: -20 },
          description: "You attended and the exposure was massive!"
        },
        {
          label: "Skip the Ceremony",
          emoji: "🏠",
          effect: { reputation: 10 },
          description: "You sent a statement. Still got some buzz."
        }
      ]
    },
    // Scandal
    {
      type: "scandal",
      emoji: "🔥",
      title: "Paparazzi Drama",
      description: "Photos of you at a wild party leaked online. How do you handle it?",
      choices: [
        {
          label: "Own It",
          emoji: "😎",
          effect: { fans: 200, reputation: -10, virality: 3 },
          description: "Your bad-boy/bad-girl image boosted streams... somewhat."
        },
        {
          label: "Public Apology",
          emoji: "🙏",
          effect: { reputation: 10, charisma: 1, fans: 50 },
          description: "Fans appreciated your honesty."
        }
      ]
    },
    // Record deal
    ...(stage !== "underground" ? [{
      type: "deal",
      emoji: "📄",
      title: "Record Label Interest",
      description: "A mid-size label is offering you a recording deal with an advance. But they'll take 30% of royalties.",
      choices: [
        {
          label: "Sign the Deal",
          emoji: "✍️",
          effect: { money: 5000, fans: 1000, marketing: 3, reputation: 50 },
          description: "You signed! Big money and bigger reach."
        },
        {
          label: "Stay Independent",
          emoji: "🦅",
          effect: { reputation: 20, virality: 2 },
          description: "You kept full control. The fans love your indie spirit."
        }
      ]
    }] : []),
    // Tour
    ...(["mainstream", "superstar", "legend"].includes(stage) ? [{
      type: "tour",
      emoji: "🚌",
      title: "World Tour Offer",
      description: "A promoter wants to book you on a 12-city world tour. It's exhausting but the exposure is unreal.",
      choices: [
        {
          label: "Go on Tour",
          emoji: "✈️",
          effect: { money: 20000, fans: 5000, reputation: 150, energy: -50, charisma: 3 },
          description: "The tour was a massive success! 50,000 fans total."
        },
        {
          label: "Focus on Studio",
          emoji: "🎛️",
          effect: { songwriting: 3, vocals: 2, energy: -5 },
          description: "You're working on your magnum opus."
        }
      ]
    }] : []),
  ];

  return allEvents[Math.floor(Math.random() * allEvents.length)];
}

export const SONG_TITLE_WORDS = {
  adj: ["Midnight", "Golden", "Electric", "Neon", "Silent", "Burning", "Lost", "Broken", "Shining", "Dark", "Wild", "Faded", "Real", "Digital", "Endless"],
  noun: ["Dreams", "Fire", "Love", "Waves", "Lights", "Rain", "Stars", "Nights", "Soul", "Heart", "Memories", "Streets", "City", "World", "Mind"],
  verb: ["Running", "Falling", "Rising", "Chasing", "Breaking", "Healing", "Flying", "Drowning", "Dancing", "Glowing"],
};

export function generateSongTitle(): string {
  const r = Math.random();
  const { adj, noun, verb } = SONG_TITLE_WORDS;
  if (r < 0.33) {
    return `${adj[Math.floor(Math.random() * adj.length)]} ${noun[Math.floor(Math.random() * noun.length)]}`;
  } else if (r < 0.66) {
    return `${verb[Math.floor(Math.random() * verb.length)]} in the ${noun[Math.floor(Math.random() * noun.length)]}`;
  } else {
    return `${adj[Math.floor(Math.random() * adj.length)]} ${verb[Math.floor(Math.random() * verb.length)]}`;
  }
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000_000) return (n / 1_000_000_000).toFixed(1) + "B";
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return n.toLocaleString();
}

export function formatMoney(n: number): string {
  if (n >= 1_000_000) return "$" + (n / 1_000_000).toFixed(2) + "M";
  if (n >= 1_000) return "$" + (n / 1_000).toFixed(1) + "K";
  return "$" + n.toFixed(0);
}

export const ACHIEVEMENTS = [
  { id: "first_song", label: "First Track", emoji: "🎵", description: "Release your first song" },
  { id: "1k_fans", label: "1K Fanbase", emoji: "👥", description: "Reach 1,000 fans" },
  { id: "10k_fans", label: "10K Fanbase", emoji: "🔥", description: "Reach 10,000 fans" },
  { id: "100k_fans", label: "100K Fanbase", emoji: "⭐", description: "Reach 100,000 fans" },
  { id: "1m_fans", label: "1M Fanbase", emoji: "👑", description: "Reach 1,000,000 fans" },
  { id: "silver_cert", label: "Silver Record", emoji: "🥈", description: "Get a silver certification" },
  { id: "gold_cert", label: "Gold Record", emoji: "🥇", description: "Get a gold certification" },
  { id: "platinum_cert", label: "Platinum Record", emoji: "💿", description: "Go platinum" },
  { id: "diamond_cert", label: "Diamond Record", emoji: "💎", description: "Go diamond" },
  { id: "viral_hit", label: "Viral Hit", emoji: "📱", description: "Go viral" },
  { id: "hit_factory", label: "Hit Factory", emoji: "🏙️", description: "Upgrade to Hit Factory" },
  { id: "legend", label: "Living Legend", emoji: "🏆", description: "Reach Legend career stage" },
  { id: "millionaire", label: "Millionaire", emoji: "💰", description: "Earn $1,000,000" },
];
