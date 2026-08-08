import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { artists, activities } from "@/db/schema";
import { eq } from "drizzle-orm";
import { SkillKey } from "@/lib/gameEngine";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const artistId = parseInt(id);
    const body = await req.json();
    const { activity } = body as { activity: "practice" | "promote" | "rest" | "hustle" };

    const [artist] = await db.select().from(artists).where(eq(artists.id, artistId));
    if (!artist) return NextResponse.json({ error: "Artist not found" }, { status: 404 });

    type UpdateMap = {
      energy?: number;
      fans?: number;
      monthlyListeners?: number;
      reputation?: number;
      money?: number;
      songwriting?: number;
      vocals?: number;
      rhythm?: number;
      marketing?: number;
      virality?: number;
      charisma?: number;
      updatedAt?: Date;
    };

    let updates: UpdateMap = { updatedAt: new Date() };
    let description = "";
    let effect: Record<string, number> = {};

    if (activity === "practice") {
      if (artist.energy < 15) return NextResponse.json({ error: "Too tired to practice. Rest first!" }, { status: 400 });
      // Random skill boost
      const skills: SkillKey[] = ["songwriting", "vocals", "rhythm"];
      const skill = skills[Math.floor(Math.random() * skills.length)];
      const gain = 1;
      updates = {
        [skill]: Math.min(100, (artist[skill] as number) + gain),
        energy: Math.max(0, artist.energy - 15),
        updatedAt: new Date(),
      };
      description = `Practiced ${skill} — improved by +${gain}`;
      effect = { [skill]: gain, energy: -15 };
    } else if (activity === "promote") {
      if (artist.energy < 10) return NextResponse.json({ error: "Too tired to promote. Rest first!" }, { status: 400 });
      const fanGain = Math.round(50 + artist.marketing * 5 + Math.random() * 100);
      const repGain = Math.round(5 + artist.charisma * 0.5);
      updates = {
        fans: artist.fans + fanGain,
        monthlyListeners: artist.monthlyListeners + fanGain * 2,
        reputation: artist.reputation + repGain,
        energy: Math.max(0, artist.energy - 10),
        updatedAt: new Date(),
      };
      description = `Promoted on social media — gained ${fanGain} fans`;
      effect = { fans: fanGain, reputation: repGain, energy: -10 };
    } else if (activity === "rest") {
      const energyGain = 30;
      updates = {
        energy: Math.min(100, artist.energy + energyGain),
        updatedAt: new Date(),
      };
      description = "Rested and recharged";
      effect = { energy: energyGain };
    } else if (activity === "hustle") {
      if (artist.energy < 20) return NextResponse.json({ error: "Too tired to hustle. Rest first!" }, { status: 400 });
      const moneyGain = Math.round(50 + Math.random() * 200);
      updates = {
        money: artist.money + moneyGain,
        energy: Math.max(0, artist.energy - 20),
        marketing: Math.min(100, artist.marketing + 1),
        updatedAt: new Date(),
      };
      description = `Hustled gigs and deals — earned $${moneyGain}`;
      effect = { money: moneyGain, energy: -20, marketing: 1 };
    }

    await db.update(artists).set(updates).where(eq(artists.id, artistId));
    await db.insert(activities).values({
      artistId,
      type: activity,
      description,
      effect,
      week: artist.week,
    });

    return NextResponse.json({ success: true, description, effect });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to perform activity" }, { status: 500 });
  }
}
