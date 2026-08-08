import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { artists, songs, activities } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  calculateSongQuality,
  calculateInitialStreams,
  getSongCertification,
  calculateRoyalties,
  getCareerStage,
  getRepGain,
  generateSongTitle,
  ACHIEVEMENTS,
} from "@/lib/gameEngine";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const artistId = parseInt(id);
    const body = await req.json();
    const { title, genre, featuredArtist } = body;

    const [artist] = await db.select().from(artists).where(eq(artists.id, artistId));
    if (!artist) return NextResponse.json({ error: "Artist not found" }, { status: 404 });

    if (artist.energy < 20) {
      return NextResponse.json({ error: "Not enough energy! Rest first." }, { status: 400 });
    }

    const songTitle = title || generateSongTitle();
    const hasFeat = !!featuredArtist;
    const quality = calculateSongQuality(artist);
    const initialStreams = calculateInitialStreams(quality, artist, hasFeat);
    const isHit = quality >= 70 && initialStreams > 5000;
    const isViral = initialStreams > 50000 || Math.random() < (artist.virality / 1000);
    const certification = getSongCertification(initialStreams);
    const royalties = calculateRoyalties(initialStreams);

    const [newSong] = await db.insert(songs).values({
      artistId,
      title: songTitle,
      genre: genre || artist.genre,
      quality,
      streams: initialStreams,
      weeklyStreams: Math.round(initialStreams * 0.3),
      peakChartPosition: isHit ? Math.floor(Math.random() * 50) + 1 : null,
      isHit,
      isViral,
      certification,
      royaltiesEarned: royalties,
      featuredArtist: featuredArtist || null,
      weekReleased: artist.week,
    }).returning();

    const repGain = getRepGain(newSong, artist);
    const newReputation = artist.reputation + repGain;
    const newCareerStage = getCareerStage(newReputation);
    const newFans = artist.fans + Math.round(initialStreams * 0.08);
    const newMonthlyListeners = artist.monthlyListeners + Math.round(initialStreams * 0.2);
    const newTotalStreams = artist.totalStreams + initialStreams;
    const newMoney = artist.money + royalties;
    const newEnergy = Math.max(0, artist.energy - 30);

    // Check achievements
    const currentAchievements = (artist.achievements as string[]) || [];
    const newAchievements = [...currentAchievements];

    if (!newAchievements.includes("first_song")) newAchievements.push("first_song");
    if (isViral && !newAchievements.includes("viral_hit")) newAchievements.push("viral_hit");
    if (certification === "silver" && !newAchievements.includes("silver_cert")) newAchievements.push("silver_cert");
    if (certification === "gold" && !newAchievements.includes("gold_cert")) newAchievements.push("gold_cert");
    if (certification === "platinum" && !newAchievements.includes("platinum_cert")) newAchievements.push("platinum_cert");
    if (certification === "diamond" && !newAchievements.includes("diamond_cert")) newAchievements.push("diamond_cert");
    if (newFans >= 1000 && !newAchievements.includes("1k_fans")) newAchievements.push("1k_fans");
    if (newFans >= 10000 && !newAchievements.includes("10k_fans")) newAchievements.push("10k_fans");
    if (newFans >= 100000 && !newAchievements.includes("100k_fans")) newAchievements.push("100k_fans");
    if (newFans >= 1000000 && !newAchievements.includes("1m_fans")) newAchievements.push("1m_fans");
    if (newMoney >= 1000000 && !newAchievements.includes("millionaire")) newAchievements.push("millionaire");
    if (newCareerStage === "legend" && !newAchievements.includes("legend")) newAchievements.push("legend");

    const unlockedAchievements = newAchievements
      .filter(a => !currentAchievements.includes(a))
      .map(id => ACHIEVEMENTS.find(a => a.id === id))
      .filter(Boolean);

    await db.update(artists).set({
      fans: newFans,
      monthlyListeners: newMonthlyListeners,
      totalStreams: newTotalStreams,
      money: newMoney,
      reputation: newReputation,
      careerStage: newCareerStage,
      energy: newEnergy,
      achievements: newAchievements,
      updatedAt: new Date(),
    }).where(eq(artists.id, artistId));

    await db.insert(activities).values({
      artistId,
      type: "record",
      description: `Released "${songTitle}" — ${isViral ? "🔥 VIRAL!" : isHit ? "💥 Hit track!" : "decent release"}`,
      effect: { streams: initialStreams, royalties, repGain, fansGained: Math.round(initialStreams * 0.08) },
      week: artist.week,
    });

    return NextResponse.json({
      song: newSong,
      repGain,
      royalties,
      isViral,
      isHit,
      fansGained: Math.round(initialStreams * 0.08),
      unlockedAchievements,
      newCareerStage,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to record song" }, { status: 500 });
  }
}
