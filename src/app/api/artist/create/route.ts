import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { artists } from "@/db/schema";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, stageName, genre, avatarStyle } = body;

    if (!name || !stageName || !genre) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const [artist] = await db.insert(artists).values({
      name,
      stageName,
      genre,
      avatarStyle: avatarStyle ?? "default",
      songwriting: 10,
      vocals: 10,
      rhythm: 10,
      marketing: 5,
      virality: 5,
      charisma: 5,
      fans: 0,
      monthlyListeners: 0,
      totalStreams: 0,
      money: 500,
      reputation: 0,
      energy: 100,
      week: 1,
      studioLevel: 1,
      careerStage: "underground",
      achievements: [],
    }).returning();

    return NextResponse.json({ artist });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to create artist" }, { status: 500 });
  }
}
