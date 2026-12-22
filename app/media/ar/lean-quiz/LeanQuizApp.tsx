"use client";

import { useCallback, useEffect, useState } from "react";
import { useStage } from "../../_stage/useStage";
import "../../_stage/stage.css";
import { useCamera } from "../_camera/useCamera";
import { usePose } from "../_camera/usePose";
import CameraCheck from "../_camera/CameraCheck";
import SetupPanel, { type LeanSource } from "./SetupPanel";
import PlayStage from "./PlayStage";
import Summary from "./Summary";
import { buildLeanQuestions } from "./questions";
import { pauseQuestion, startMatch, type LeanConfig, type MatchState } from "./match";
import styles from "./LeanQuiz.module.css";

type Screen = "setup" | "camera" | "play";

/** `setsHref`: where the setup's "edit sets" links go (the teacher app passes its own route). */
export default function LeanQuizApp({ setsHref = "/sets" }: { setsHref?: string }) {
  const [screen, setScreen] = useState<Screen>("setup");
  const [config, setConfig] = useState<LeanConfig | null>(null);
  const [source, setSource] = useState<LeanSource | null>(null);
  const [match, setMatchState] = useState<MatchState | null>(null);
  const [skipCamera, setSkipCamera] = useState(false);
  /** The teacher played with the camera before; reopen it after setup. */
  const [wantCamera, setWantCamera] = useState(false);
  const { isFull, stageProps, toggle } = useStage<HTMLDivElement>();
  const { video, attachVideo, status: cameraStatus, start: startCamera, stop: stopCamera } = useCamera();
  const cameraReady = cameraStatus === "ready" && !skipCamera;
  const pose = usePose(video, cameraReady && screen !== "setup");
  const cameraOn = cameraReady && !pose.error;

  // Back from setup: reopen the camera the teacher was already using.
  useEffect(() => {
    if (screen === "camera" && wantCamera && cameraStatus === "idle") void startCamera();
  }, [screen, wantCamera, cameraStatus, startCamera]);

  const setMatch = useCallback((update: (s: MatchState) => MatchState) => {
    setMatchState((s) => (s ? update(s) : s));
  }, []);

  const start = (cfg: LeanConfig, src: LeanSource) => {
    setConfig(cfg);
    setSource(src);
    setMatchState(startMatch(cfg.mode, cfg.questions, cfg.teams));
    setScreen(cameraOn || skipCamera ? "play" : "camera");
  };

  const replay = () => {
    if (!config || !source) return;
    const questions = buildLeanQuestions(source.items, source.count, Math.random);
    const next = { ...config, questions };
    setConfig(next);
    setMatchState(startMatch(next.mode, next.questions, next.teams));
  };

  // The camera is off while the teacher edits questions.
  const backToSetup = () => {
    stopCamera();
    setScreen("setup");
  };

  const toCamera = () => {
    setMatch(pauseQuestion);
    setSkipCamera(false);
    setScreen("camera");
  };

  const inMatch = config && match && match.phase !== "done";

  return (
    <div className="grid gap-3">
      <div hidden={screen !== "setup"}>
        <SetupPanel onStart={start} setsHref={setsHref} />
      </div>

      {screen !== "setup" && (
        <div {...stageProps} className="kc-stage">
          <div className={`kc-stage-body ${styles.shell}`}>
            <video ref={attachVideo} className={styles.video} data-on={cameraOn} playsInline muted aria-hidden="true" />
            {screen === "camera" && (
              <CameraCheck
                status={cameraStatus}
                poseReady={pose.ready}
                poseError={pose.error}
                store={pose.store}
                onStart={startCamera}
                onReady={() => {
                  setWantCamera(true);
                  setScreen("play");
                }}
                onSkip={() => {
                  setSkipCamera(true);
                  setWantCamera(false);
                  stopCamera();
                  setScreen("play");
                }}
              />
            )}
            {/* Stays mounted behind the camera check, so a paused question resumes instead of replaying. */}
            {inMatch && (
              <PlayStage
                config={config}
                match={match}
                setMatch={setMatch}
                store={pose.store}
                cameraOn={cameraOn}
                poseFailed={cameraReady && Boolean(pose.error)}
                active={screen === "play"}
              />
            )}
            {screen === "play" && match?.phase === "done" && (
              <Summary match={match} onReplay={replay} onChangeSet={backToSetup} />
            )}
            <div className={styles.corner}>
              <button type="button" className={styles.cornerBtn} onClick={backToSetup}>⚙️ ตั้งค่า</button>
              {screen === "play" && !cameraOn && (
                <button
                  type="button"
                  className={styles.cornerBtn}
                  onClick={toCamera}
                >
                  📷 ใช้กล้อง
                </button>
              )}
              <button type="button" className={styles.cornerBtn} onClick={toggle}>{isFull ? "ออกจากเต็มจอ" : "⛶ เต็มจอ"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
