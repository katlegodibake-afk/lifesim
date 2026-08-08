import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { artists, events } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getCareerStage, ACHIEVEMENTS, EventChoice } from "@/lib/gameEngine";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const artistId = parseInt(id);
    const body = await req.json();
    const { eventId, choiceIndex } = body;

    const [artist] = await db.select().from(artists).where(eq(artists.id, artistId));
    if (!artist) return NextResponse.json({ error: "Artist not found" }, { status: 404 });

    const [event] = await db.select().from(events).where(eq(events.id, eventId));
    if (!event) return NextResponse.json({ error: "Event not found" }, { status: 404 });
    if (event.resolved) return NextResponse.json({ error: "Event already resolved" }, { status: 400 });

    const choices = event.choices as EventChoice[];
    const choice = choices[choiceIndex];
    if (!choice) return NextResponse.json({ error: "Invalid choice" }, { status: 400 });

    const effect = choice.effect;

    // Apply effects
    const updates: Partial<typeof artist> = {
      updatedAt: new Date(),
    };

    const clamp = (val: number, min = 0, max = 100) => Math.min(max, Math.max(min, val));

    if (effect.money !== undefined) updates.money = Math.max(0, artist.money + effect.money);
    if (effect.fans !== undefined) updates.fans = Math.max(0, artist.fans + effect.fans);
    if (effect.reputation !== undefined) {
      const newRep = Math.max(0, artist.reputation + effect.reputation);
      updates.reputation = newRep;
      updates.careerStage = getCareerStage(newRep);
    }
    if (effect.energy !== undefined) updates.energy = clamp(artist.energy + effect.energy);
    if (effect.songwriting !== undefined) updates.songwriting = clamp(artist.songwriting + effect.songwriting, 0, 100);
    if (effect.vocals !== undefined) updates.vocals = clamp(artist.vocals + effect.vocals, 0, 100);
    if (effect.rhythm !== undefined) updates.rhythm = clamp(artist.rhythm + effect.rhythm, 0, 100);
    if (effect.marketing !== undefined) updates.marketing = clamp(artist.marketing + effect.marketing, 0, 100);
    if (effect.virality !== undefined) updates.virality = clamp(artist.virality + effect.virality, 0, 100);
    if (effect.charisma !== undefined) updates.charisma = clamp(artist.charisma + effect.charisma, 0, 100);

    // Achievements
    const currentAchievements = (artist.achievements as string[]) || [];
    const newAchievements = [...currentAchievements];
    const newFans = (updates.fans ?? artist.fans);
    const newMoney = (updates.money ?? artist.money);

    if (newFans >= 1000 && !newAchievements.includes("1k_fans")) newAchievements.push("1k_fans");
    if (newFans >= 10000 && !newAchievements.includes("10k_fans")) newAchievements.push("10k_fans");
    if (newFans >= 100000 && !newAchievements.includes("100k_fans")) newAchievements.push("100k_fans");
    if (newFans >= 1000000 && !newAchievements.includes("1m_fans")) newAchievements.push("1m_fans");
    if (newMoney >= 1000000 && !newAchievements.includes("millionaire")) newAchievements.push("millionaire");
    if ((updates.careerStage ?? artist.careerStage) === "legend" && !newAchievements.includes("legend")) newAchievements.push("legend");

    updates.achievements = newAchievements;

    const unlockedAchievements = newAchievements
      .filter(a => !currentAchievements.includes(a))
      .map(id => ACHIEVEMENTS.find(a => a.id === id))
      .filter(Boolean);

    await db.update(artists).set(updates).where(eq(artists.id, artistId));
    await db.update(events).set({
      resolved: true,
      outcome: choice.description,
    }).where(eq(events.id, eventId));

    return NextResponse.json({
      success: true,
      outcome: choice.description,
      effect,
      unlockedAchievements,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to resolve event" }, { status: 500 });
  }
}
