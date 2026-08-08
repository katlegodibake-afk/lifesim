import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { artists, songs, events } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  generateRandomEvent,
  getCareerStage,
  calculateRoyalties,
  getSongCertification,
  ACHIEVEMENTS,
} from "@/lib/gameEngine";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const artistId = parseInt(id);

    const [artist] = await db.select().from(artists).where(eq(artists.id, artistId));
    if (!artist) return NextResponse.json({ error: "Artist not found" }, { status: 404 });

    // Advance week
    const newWeek = artist.week + 1;

    // Passive energy recovery
    const energyRecovery = 15;
    const newEnergy = Math.min(100, artist.energy + energyRecovery);

    // Decay & update all active songs
    const artistSongs = await db.select().from(songs).where(eq(songs.artistId, artistId));

    let totalWeeklyRoyalties = 0;
    let totalNewStreams = 0;

    for (const song of artistSongs) {
      const ageWeeks = newWeek - song.weekReleased;
      if (ageWeeks <= 0) continue;

      const decayRate = song.isViral ? 0.82 : song.isHit ? 0.88 : 0.75;
      const newWeeklyStreams = Math.max(10, Math.round(song.weeklyStreams * decayRate));
      const newTotalStreams = song.streams + newWeeklyStreams;
      const newCert = getSongCertification(newTotalStreams);
      const weekRoyalties = calculateRoyalties(newWeeklyStreams);
      totalWeeklyRoyalties += weekRoyalties;
      totalNewStreams += newWeeklyStreams;

      await db.update(songs).set({
        streams: newTotalStreams,
        weeklyStreams: newWeeklyStreams,
        certification: newCert,
        royaltiesEarned: song.royaltiesEarned + weekRoyalties,
      }).where(eq(songs.id, song.id));
    }

    // Passive fan growth from monthly listeners
    const passiveFanGrowth = Math.round(artist.monthlyListeners * 0.005);
    const newFans = artist.fans + passiveFanGrowth;
    const newMoney = artist.money + totalWeeklyRoyalties;
    const newMonthlyListeners = Math.max(0, artist.monthlyListeners - Math.round(artist.monthlyListeners * 0.05));

    // Achievements check
    const currentAchievements = (artist.achievements as string[]) || [];
    const newAchievements = [...currentAchievements];
    if (newFans >= 1000 && !newAchievements.includes("1k_fans")) newAchievements.push("1k_fans");
    if (newFans >= 10000 && !newAchievements.includes("10k_fans")) newAchievements.push("10k_fans");
    if (newFans >= 100000 && !newAchievements.includes("100k_fans")) newAchievements.push("100k_fans");
    if (newFans >= 1000000 && !newAchievements.includes("1m_fans")) newAchievements.push("1m_fans");
    if (newMoney >= 1000000 && !newAchievements.includes("millionaire")) newAchievements.push("millionaire");

    const unlockedAchievements = newAchievements
      .filter(a => !currentAchievements.includes(a))
      .map(id => ACHIEVEMENTS.find(a => a.id === id))
      .filter(Boolean);

    const updatedArtist = {
      ...artist,
      fans: newFans,
      monthlyListeners: newMonthlyListeners,
      totalStreams: artist.totalStreams + totalNewStreams,
      money: newMoney,
      energy: newEnergy,
      week: newWeek,
      achievements: newAchievements,
    };

    // Generate random event
    const randomEvent = generateRandomEvent(updatedArtist, newWeek);
    let createdEvent = null;

    if (randomEvent) {
      [createdEvent] = await db.insert(events).values({
        artistId,
        type: randomEvent.type,
        title: randomEvent.title,
        description: randomEvent.description,
        choices: randomEvent.choices,
        resolved: false,
        week: newWeek,
      }).returning();
    }

    await db.update(artists).set({
      fans: newFans,
      monthlyListeners: newMonthlyListeners,
      totalStreams: artist.totalStreams + totalNewStreams,
      money: newMoney,
      energy: newEnergy,
      week: newWeek,
      achievements: newAchievements,
      updatedAt: new Date(),
    }).where(eq(artists.id, artistId));

    return NextResponse.json({
      newWeek,
      weeklyRoyalties: totalWeeklyRoyalties,
      passiveFanGrowth,
      newStreams: totalNewStreams,
      energyRecovered: energyRecovery,
      event: createdEvent,
      unlockedAchievements,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to advance week" }, { status: 500 });
  }
}
