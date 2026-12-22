"use client";

import { useCallback, useState } from "react";
import { useStage } from "../../_stage/useStage";
import "../../_stage/stage.css";
import { useCamera } from "../_camera/useCamera";
import { usePose } from "../_camera/usePose";
import CameraCheck from "../_camera/CameraCheck";
import SetupPanel, { type LeanSource } from "./SetupPanel";
import PlayStage from "./PlayStage";
import Summary from "./Summary";
import { buildLeanQuestions } from "./questions";
import { startMatch, type LeanConfig, type MatchState } from "./match";
import styles from "./LeanQuiz.module.css";

type Screen = "setup" | "camera" | "play";

export default function LeanQuizApp() {
  const [screen, setScreen] = useState<Screen>("setup");
  const [config, setConfig] = useState<LeanConfig | null>(null);
  const [source, setSource] = useState<LeanSource | null>(null);
  const [match, setMatchState] = useState<MatchState | null>(null);
  const [skipCamera, setSkipCamera] = useState(false);
  const { isFull, stageProps, toggle } = useStage<HTMLDivElement>();
  const { video, attachVideo, status: cameraStatus, start: startCamera, stop: stopCamera } = useCamera();
  const cameraOn = cameraStatus === "ready" && !skipCamera;
  const pose = usePose(video, cameraOn && screen !== "setup");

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

  const backToSetup = () => setScreen("setup");

  return (
    <div className="grid gap-3">
      <div hidden={screen !== "setup"}>
        <SetupPanel onStart={start} />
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
                landmarks={pose.landmarks}
                onStart={startCamera}
                onReady={() => setScreen("play")}
                onSkip={() => {
                  setSkipCamera(true);
                  stopCamera();
                  setScreen("play");
                }}
              />
            )}
            {screen === "play" && config && match && match.phase !== "done" && (
              <PlayStage config={config} match={match} setMatch={setMatch} landmarks={pose.landmarks} cameraOn={cameraOn} />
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
                  onClick={() => {
                    setSkipCamera(false);
                    setScreen("camera");
                  }}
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
