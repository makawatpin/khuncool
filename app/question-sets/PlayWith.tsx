"use client";

import Link from "@/components/SiteLink";
import { LIBRARY_GAMES, gameHref, readiness, type LibraryGame } from "@/lib/library/games";
import type { LibrarySet } from "@/lib/library/types";

const GROUPS: { id: LibraryGame["group"]; title: string }[] = [
  { id: "teacher", title: "ครูถาม ครูตัดสิน" },
  { id: "auto", title: "เกมตรวจคำตอบให้" },
];

const CARD = "flex min-h-14 w-full items-center gap-3 rounded-card border px-4 py-2.5 text-left no-underline";

/** What this set can be played with, and what the other games still need. */
export default function PlayWith({ set, inApp }: { set: LibrarySet | undefined; inApp: boolean }) {
  return (
    <section aria-labelledby="play-with" className="mt-6 border-t border-border pt-5">
      <h2 id="play-with" className="m-0 text-lg font-bold text-ink">
        เล่นชุดนี้กับ
      </h2>
      {!set || set.items.length === 0 ? (
        <p className="mb-0 mt-2 text-sm text-ink-secondary">ใส่คำถามข้อแรก แล้วเลือกเกมจากตรงนี้ได้เลย</p>
      ) : (
        GROUPS.map((group) => (
          <div key={group.id} className="mt-4">
            <h3 className="m-0 text-sm font-bold text-ink-secondary">{group.title}</h3>
            <ul className="m-0 mt-2 grid list-none gap-2 p-0 sm:grid-cols-2">
              {LIBRARY_GAMES.filter((game) => game.group === group.id).map((game) => {
                const { ready, note } = readiness(game.id, set);
                const label = (
                  <>
                    <span aria-hidden="true" className="text-xl">
                      {game.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold">{game.name}</span>
                      {note && <span className="block text-[13px] text-ink-secondary">{note}</span>}
                    </span>
                  </>
                );
                return (
                  <li key={game.id}>
                    {ready ? (
                      <Link
                        href={gameHref(game.id, set.id, inApp)}
                        className={`${CARD} border-border-strong bg-white text-ink transition hover:border-primary hover:text-primary`}
                      >
                        {label}
                        <span aria-hidden="true" className="font-bold text-primary">
                          ▸
                        </span>
                      </Link>
                    ) : (
                      <button type="button" disabled className={`${CARD} cursor-not-allowed border-border bg-surface-light text-ink-secondary`}>
                        {label}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))
      )}
    </section>
  );
}
