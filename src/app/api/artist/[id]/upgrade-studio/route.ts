import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { artists } from "@/db/schema";
import { eq } from "drizzle-orm";
import { STUDIOS, ACHIEVEMENTS } from "@/lib/gameEngine";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const artistId = parseInt(id);

    const [artist] = await db.select().from(artists).where(eq(artists.id, artistId));
    if (!artist) return NextResponse.json({ error: "Artist not found" }, { status: 404 });

    const nextLevel = artist.studioLevel + 1;
    const nextStudio = STUDIOS.find(s => s.level === nextLevel);

    if (!nextStudio) {
      return NextResponse.json({ error: "Already at max studio level!" }, { status: 400 });
    }

    if (artist.money < nextStudio.cost) {
      return NextResponse.json({ error: `Need $${nextStudio.cost.toLocaleString()} for ${nextStudio.name}` }, { status: 400 });
    }

    const currentAchievements = (artist.achievements as string[]) || [];
    const newAchievements = [...currentAchievements];
    if (nextLevel === 4 && !newAchievements.includes("hit_factory")) {
      newAchievements.push("hit_factory");
    }

    const unlockedAchievements = newAchievements
      .filter(a => !currentAchievements.includes(a))
      .map(id => ACHIEVEMENTS.find(a => a.id === id))
      .filter(Boolean);

    await db.update(artists).set({
      studioLevel: nextLevel,
      money: artist.money - nextStudio.cost,
      achievements: newAchievements,
      updatedAt: new Date(),
    }).where(eq(artists.id, artistId));

    return NextResponse.json({ success: true, newStudio: nextStudio, unlockedAchievements });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to upgrade studio" }, { status: 500 });
  }
}
