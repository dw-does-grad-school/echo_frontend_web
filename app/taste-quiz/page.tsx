// app/taste-test/page.tsx
"use client";

import { useEffect, useState } from "react";
import type { Artwork, QuizAnswer } from "../types/artwork";

type QuizState = "loading" | "in-progress" | "submitting" | "done" | "error";

export default function TasteTestPage() {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [answers, setAnswers] = useState<Record<string, QuizAnswer["rating"]>>(
    {}
  );
  const [state, setState] = useState<QuizState>("loading");
  const [baselineVector, setBaselineVector] = useState<number[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadArtworks = async () => {
      try {
        const res = await fetch("/api/taste/artworks");
        if (!res.ok) throw new Error("Failed to fetch artworks");
        const data: { artworks: Artwork[] } = await res.json();
        setArtworks(data.artworks);
        setState("in-progress");
      } catch (err: any) {
        console.error(err);
        setError("Could not load quiz. Please try again.");
        setState("error");
      }
    };

    loadArtworks();
  }, []);

  const handleRate = (artworkId: string, rating: -1 | 0 | 1) => {
    setAnswers((prev) => ({ ...prev, [artworkId]: rating }));
  };

  const allAnswered =
    artworks.length > 0 &&
    artworks.every((a) => answers[a.id] !== undefined && answers[a.id] !== null);

  const handleSubmit = async () => {
    if (!allAnswered) return;
    setState("submitting");
    setError(null);

    const payload = {
      answers: artworks.map((a) => ({
        artworkId: a.id,
        rating: answers[a.id],
      })),
    };

    try {
      const res = await fetch("/api/taste/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Submit failed");

      const data: { baselineVector: number[] } = await res.json();
      setBaselineVector(data.baselineVector);
      setState("done");
    } catch (err: any) {
      console.error(err);
      setError("Could not save your taste profile. Please try again.");
      setState("error");
    }
  };

  if (state === "loading") {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-foreground">Loading your taste quiz…</p>
      </main>
    );
  }

  if (state === "error") {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-red-500">{error}</p>
        <button
          className="px-4 py-2 rounded-full border text-sm"
          onClick={() => location.reload()}
        >
          Retry
        </button>
      </main>
    );
  }

  return (
    <main className="min-h-screen max-w-3xl mx-auto py-10 px-4 space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold heading-font">
          Build your Echo taste profile
        </h1>
        <p className="text-sm text-foreground/70">
          You&apos;ll see 20 artworks. For each one, choose whether you like it,
          feel neutral, or dislike it. This sets your baseline profile.
        </p>
      </header>

      <section className="space-y-6">
        {artworks.map((artwork, index) => {
          const rating = answers[artwork.id];
          return (
            <div
              key={artwork.id}
              className="rounded-2xl border bg-background/60 p-4 flex flex-col gap-4"
            >
              <div className="flex gap-4">
                <div className="w-40 h-40 bg-neutral-100 overflow-hidden rounded-xl flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={artwork.imageUrl}
                    alt={artwork.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex flex-col justify-between flex-1">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-foreground/60 mb-1">
                      {index + 1} / {artworks.length}
                    </p>
                    <h2 className="text-lg font-medium">{artwork.title}</h2>
                    <p className="text-sm text-foreground/70">
                      {artwork.artist} • {artwork.style}
                    </p>
                  </div>

                  <div className="flex gap-2 mt-4">
                    <RatingButton
                      label="Dislike"
                      active={rating === -1}
                      onClick={() => handleRate(artwork.id, -1)}
                    />
                    <RatingButton
                      label="Neutral"
                      active={rating === 0}
                      onClick={() => handleRate(artwork.id, 0)}
                    />
                    <RatingButton
                      label="Like"
                      active={rating === 1}
                      onClick={() => handleRate(artwork.id, 1)}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      <footer className="flex items-center justify-between pt-4 border-t border-dashed">
        <p className="text-xs text-foreground/60">
          {Object.keys(answers).length} / {artworks.length} rated
        </p>
        <button
          className="px-5 py-2 rounded-full text-sm font-medium border disabled:opacity-40"
          disabled={!allAnswered || state === "submitting"}
          onClick={handleSubmit}
        >
          {state === "submitting"
            ? "Saving your taste profile…"
            : "Finish & Save"}
        </button>
      </footer>

      {state === "done" && baselineVector && (
        <div className="mt-4 text-xs text-foreground/60">
          {/* For now we just confirm it exists; later we store/use it */}
          Baseline taste vector computed ({baselineVector.length} dims).
        </div>
      )}
    </main>
  );
}

function RatingButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "px-3 py-1.5 rounded-full text-xs font-medium border",
        active ? "bg-foreground text-background" : "bg-background",
      ].join(" ")}
    >
      {label}
    </button>
  );
}
