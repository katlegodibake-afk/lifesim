import { pgTable, serial, text, integer, boolean, timestamp, jsonb, real } from "drizzle-orm/pg-core";

export const artists = pgTable("artists", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  stageName: text("stage_name").notNull(),
  genre: text("genre").notNull(),
  avatarStyle: text("avatar_style").notNull().default("default"),

  // Stats (0-100)
  songwriting: integer("songwriting").notNull().default(10),
  vocals: integer("vocals").notNull().default(10),
  rhythm: integer("rhythm").notNull().default(10),
  marketing: integer("marketing").notNull().default(5),
  virality: integer("virality").notNull().default(5),
  charisma: integer("charisma").notNull().default(5),

  // Career
  fans: integer("fans").notNull().default(0),
  monthlyListeners: integer("monthly_listeners").notNull().default(0),
  totalStreams: integer("total_streams").notNull().default(0),
  money: real("money").notNull().default(500),
  reputation: integer("reputation").notNull().default(0),
  energy: integer("energy").notNull().default(100),
  week: integer("week").notNull().default(1),

  // Studio
  studioLevel: integer("studio_level").notNull().default(1), // 1=bedroom,2=garage,3=pro,4=hitfactory

  // Career stage
  careerStage: text("career_stage").notNull().default("underground"), // underground, indie, rising, mainstream, superstar, legend

  // Achievements (JSON array of achievement IDs)
  achievements: jsonb("achievements").notNull().default([]),

  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const songs = pgTable("songs", {
  id: serial("id").primaryKey(),
  artistId: integer("artist_id").notNull().references(() => artists.id),
  title: text("title").notNull(),
  genre: text("genre").notNull(),
  quality: integer("quality").notNull().default(50), // 0-100
  streams: integer("streams").notNull().default(0),
  weeklyStreams: integer("weekly_streams").notNull().default(0),
  peakChartPosition: integer("peak_chart_position"),
  isHit: boolean("is_hit").notNull().default(false),
  isViral: boolean("is_viral").notNull().default(false),
  certification: text("certification"), // null, silver, gold, platinum, diamond
  royaltiesEarned: real("royalties_earned").notNull().default(0),
  featuredArtist: text("featured_artist"),
  weekReleased: integer("week_released").notNull().default(1),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  artistId: integer("artist_id").notNull().references(() => artists.id),
  type: text("type").notNull(), // gig, interview, collab_offer, social_media, beef, award_nom, tour, scandal
  title: text("title").notNull(),
  description: text("description").notNull(),
  choices: jsonb("choices").notNull().default([]),
  resolved: boolean("resolved").notNull().default(false),
  outcome: text("outcome"),
  week: integer("week").notNull().default(1),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  artistId: integer("artist_id").notNull().references(() => artists.id),
  type: text("type").notNull(), // record, practice, promote, rest, collab, tour, interview
  description: text("description").notNull(),
  effect: jsonb("effect").notNull().default({}),
  week: integer("week").notNull().default(1),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Artist = typeof artists.$inferSelect;
export type Song = typeof songs.$inferSelect;
export type Event = typeof events.$inferSelect;
export type Activity = typeof activities.$inferSelect;
