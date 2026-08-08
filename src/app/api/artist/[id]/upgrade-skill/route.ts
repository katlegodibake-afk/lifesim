import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { artists } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSkillUpgradeCost, SkillKey } from "@/lib/gameEngine";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const artistId = parseInt(id);
    const body = await req.json();
    const { skill } = body as { skill: SkillKey };

    const [artist] = await db.select().from(artists).where(eq(artists.id, artistId));
    if (!artist) return NextResponse.json({ error: "Artist not found" }, { status: 404 });

    const validSkills: SkillKey[] = ["songwriting", "vocals", "rhythm", "marketing", "virality", "charisma"];
    if (!validSkills.includes(skill)) {
      return NextResponse.json({ error: "Invalid skill" }, { status: 400 });
    }

    const currentLevel = artist[skill] as number;
    if (currentLevel >= 100) {
      return NextResponse.json({ error: "Skill already maxed!" }, { status: 400 });
    }

    const cost = getSkillUpgradeCost(currentLevel);
    if (artist.money < cost) {
      return NextResponse.json({ error: `Need ${cost} coins. You have $${artist.money.toFixed(0)}` }, { status: 400 });
    }

    await db.update(artists).set({
      [skill]: currentLevel + 1,
      money: artist.money - cost,
      updatedAt: new Date(),
    }).where(eq(artists.id, artistId));

    return NextResponse.json({ success: true, newLevel: currentLevel + 1, cost });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to upgrade skill" }, { status: 500 });
  }
}
