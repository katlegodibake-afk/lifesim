"use client";
import { useEffect, useState } from "react";
import CreateArtist from "@/components/CreateArtist";
import GameDashboard from "@/components/GameDashboard";
import CareerSelect from "@/components/CareerSelect";
import { Artist } from "@/db/schema";

const ACTIVE_KEY = "riseup_artist_id";
const LIST_KEY = "riseup_artist_ids";

type Status = "checking" | "list" | "creating" | "playing";

function readIdList(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LIST_KEY);
    const ids = raw ? (JSON.parse(raw) as string[]) : [];
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
}

function writeIdList(ids: string[]) {
  localStorage.setItem(LIST_KEY, JSON.stringify(ids));
}

export default function Home() {
  const [status, setStatus] = useState<Status>("checking");
  const [artist, setArtist] = useState<Artist | null>(null);
  const [artistIds, setArtistIds] = useState<string[]>([]);

  // On mount, try to resume the last-played career; otherwise show the list (if any) or creation.
  useEffect(() => {
    const ids = readIdList();
    setArtistIds(ids);

    const activeId = localStorage.getItem(ACTIVE_KEY);
    if (!activeId) {
      setStatus(ids.length > 0 ? "list" : "creating");
      return;
    }

    (async () => {
      try {
        const res = await fetch(`/api/artist/${activeId}`);
        if (!res.ok) throw new Error("not found");
        const data = await res.json();
        setArtist(data.artist);
        setStatus("playing");
      } catch {
        localStorage.removeItem(ACTIVE_KEY);
        setStatus(ids.length > 0 ? "list" : "creating");
      }
    })();
  }, []);

  function addToList(id: string) {
    setArtistIds(prev => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      writeIdList(next);
      return next;
    });
  }

  function removeFromList(id: string) {
    setArtistIds(prev => {
      const next = prev.filter(x => x !== id);
      writeIdList(next);
      return next;
    });
    if (localStorage.getItem(ACTIVE_KEY) === id) {
      localStorage.removeItem(ACTIVE_KEY);
    }
  }

  function handleCreated(newArtist: Artist) {
    const id = String(newArtist.id);
    localStorage.setItem(ACTIVE_KEY, id);
    addToList(id);
    setArtist(newArtist);
    setStatus("playing");
  }

  function handleSelectCareer(selected: Artist) {
    localStorage.setItem(ACTIVE_KEY, String(selected.id));
    setArtist(selected);
    setStatus("playing");
  }

  function handleShowCareerList() {
    setStatus("list");
  }

  function handleBackToGame() {
    if (artist) setStatus("playing");
  }

  if (status === "checking") {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <div className="text-5xl mb-4 animate-float">🎵</div>
          <p className="text-gray-500 text-sm">Loading your career...</p>
        </div>
      </div>
    );
  }

  if (status === "list") {
    return (
      <CareerSelect
        artistIds={artistIds}
        activeArtistId={artist ? String(artist.id) : null}
        onSelect={handleSelectCareer}
        onRemove={removeFromList}
        onNewCareer={() => setStatus("creating")}
        onCancel={artist ? handleBackToGame : undefined}
      />
    );
  }

  if (status === "creating" || !artist) {
    return <CreateArtist onCreated={handleCreated} />;
  }

  return <GameDashboard initialArtist={artist} onSwitchCareer={handleShowCareerList} />;
}
