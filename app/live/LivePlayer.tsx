"use client";

import { useEffect, useSyncExternalStore } from "react";
import { KcSfx } from "@/lib/kcSfx";
import AnswerPad from "./AnswerPad";
import FinalCard from "./FinalCard";
import BoardDone from "./BoardDone";
import JoinForm from "./JoinForm";
import MatchBoard from "./MatchBoard";
import RevealCard from "./RevealCard";
import WaitingRoom from "./WaitingRoom";
import styles from "./Live.module.css";
import { joinError, screenFor } from "./playerModel";
import { usePlayerRoom } from "./usePlayerRoom";

const never = () => () => {};

/** The whole of /live. `code` is whatever the link carried; anything but 6 digits is ignored. */
export default function LivePlayer({ code = "" }: { code?: string }) {
  useEffect(() => {
    KcSfx.setEffectsOnly(true);
    return () => KcSfx.setEffectsOnly(false);
  }, []);
  // Who this phone was is in its own storage, which the server cannot see.
  const inBrowser = useSyncExternalStore(never, () => true, () => false);
  return <main className={styles.page}>{inBrowser ? <Room code={/^\d{6}$/.test(code) ? code : ""} /> : <Loading />}</main>;
}

function Loading() {
  return (
    <p className={styles.lead} role="status">
      กำลังเข้าห้อง…
    </p>
  );
}

function Room({ code }: { code: string }) {
  const room = usePlayerRoom(code);
  const { view } = room;
  const screen = screenFor(view, room.failure);

  const join = async (typed: string, name: string) => {
    const problem = await room.join(typed, name);
    // So a reload comes back to this room, whichever way the student got in.
    if (problem === null) window.history.replaceState(null, "", `/live/${typed}`);
    return problem;
  };

  let body;
  if (screen === "closed" || screen === "removed") {
    body = (
      <div className={styles.card} role="status">
        <h1 className={styles.title}>{screen === "closed" ? "ห้องปิดแล้ว" : "ออกจากห้องแล้ว"}</h1>
        <p className={styles.lead}>{screen === "closed" ? joinError("closed") : "ครูเอาเครื่องนี้ออกจากห้อง ถามครูถ้ายังอยากเล่น"}</p>
        <button type="button" className={styles.button} onClick={room.leave}>
          ใส่รหัสห้องใหม่
        </button>
      </div>
    );
  } else if (room.loading) body = <Loading />;
  else if (screen === "join") body = <JoinForm initialCode={code} onJoin={join} />;
  else if (view?.question && (screen === "question" || screen === "sent")) {
    body = <AnswerPad key={`${view.playNo}:${view.question.index}`} view={view} offset={room.offset} onAnswer={room.answer} />;
  } else if (view && screen === "reveal") body = <RevealCard view={view} />;
  else if (view && screen === "matching") body = <MatchBoard key={view.playNo} view={view} offset={room.offset} onMatch={room.match} />;
  else if (view && screen === "board-done") body = <BoardDone view={view} />;
  else if (view && screen === "finished") body = <FinalCard view={view} name={room.name} />;
  else body = <WaitingRoom name={room.name} />;

  return (
    <>
      {room.failure && screen !== "closed" && screen !== "removed" && (
        <p className={styles.offline} role="status">
          สัญญาณหลุด กำลังต่อใหม่…
        </p>
      )}
      {body}
    </>
  );
}
