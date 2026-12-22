"use client";

import { useState } from "react";
import { DEFAULT_TEAMS, type Mode } from "../lean-quiz/match";
import { label, pill } from "./ui";

export function useTeams() {
  const [mode, setMode] = useState<Mode>("teams");
  const [teamCount, setTeamCount] = useState(2);
  const [names, setNames] = useState(DEFAULT_TEAMS.map((t) => t.name));
  const teams = DEFAULT_TEAMS.slice(0, teamCount).map((t, i) => ({ ...t, name: names[i].trim() || t.name }));
  const rename = (index: number, name: string) => setNames((all) => all.map((n, i) => (i === index ? name : n)));
  return { mode, setMode, teamCount, setTeamCount, names, rename, teams };
}

/** Setup fields: teams or just for fun, how many teams, and their names. */
export default function TeamPicker({ value }: { value: ReturnType<typeof useTeams> }) {
  const { mode, setMode, teamCount, setTeamCount, names, rename } = value;
  return (
    <>
      <span className={label}>โหมด</span>
      <div className="mb-3 flex flex-wrap gap-2">
        <button type="button" className={pill(mode === "teams")} aria-pressed={mode === "teams"} onClick={() => setMode("teams")}>🏆 แข่งทีม</button>
        <button type="button" className={pill(mode === "free")} aria-pressed={mode === "free"} onClick={() => setMode("free")}>🎉 เล่นสนุก ไม่นับคะแนน</button>
      </div>
      {mode === "teams" && (
        <div className="mb-3">
          <span className={label}>จำนวนทีม</span>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {[2, 3, 4, 5, 6].map((n) => (
              <button key={n} type="button" className={pill(teamCount === n)} aria-pressed={teamCount === n} onClick={() => setTeamCount(n)}>{n}</button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {DEFAULT_TEAMS.slice(0, teamCount).map((t, i) => (
              <input
                key={t.color}
                aria-label={`ชื่อทีมที่ ${i + 1}`}
                value={names[i]}
                onChange={(e) => rename(i, e.target.value)}
                className="rounded-xl border-2 px-2.5 py-1.5 text-[14px]"
                style={{ borderColor: t.color }}
              />
            ))}
          </div>
        </div>
      )}
    </>
  );
}
