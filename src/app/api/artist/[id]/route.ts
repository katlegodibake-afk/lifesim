import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { artists, songs, events, activities } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const artistId = parseInt(id);
    if (Number.isNaN(artistId)) {
      return NextResponse.json({ error: "Invalid artist id" }, { status: 400 });
    }

    const [artist] = await db.select().from(artists).where(eq(artists.id, artistId));
    if (!artist) return NextResponse.json({ error: "Artist not found" }, { status: 404 });

    const artistSongs = await db.select().from(songs)
      .where(eq(songs.artistId, artistId))
      .orderBy(desc(songs.createdAt));

    const pendingEvents = await db.select().from(events)
      .where(eq(events.artistId, artistId))
      .orderBy(desc(events.createdAt));

    const recentActivities = await db.select().from(activities)
      .where(eq(activities.artistId, artistId))
      .orderBy(desc(activities.createdAt))
      .limit(50);

    return NextResponse.json({
      artist,
      songs: artistSongs,
      events: pendingEvents,
      activities: recentActivities,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to fetch artist" }, { status: 500 });
  }
}
