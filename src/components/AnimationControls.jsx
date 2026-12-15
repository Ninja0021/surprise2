import React from 'react';
import { SCENES, TOTAL_DURATION } from '../three/CameraAnimation';

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export default function AnimationControls({
  currentTime,
  currentScene,
  isPaused,
  userCameraActive,
  onTogglePause,
  onReplay,
  onRestartFormation,
  onJumpToScene,
  onResumeAutoCamera
}) {
  return (
    <div className="stage-controls-bar">
      <div className="stage-dots-group" role="tablist" aria-label="Animation scenes">
        {SCENES.map((scene) => {
          const isActive = currentScene.id === scene.id;
          const isPassed = currentTime >= scene.end;
          return (
            <button
              key={scene.id}
              type="button"
              onClick={() => onJumpToScene(scene.start + 0.05)}
              className={`stage-chip ${isActive ? 'is-active' : ''} ${isPassed ? 'is-passed' : ''}`}
              title={`Jump to ${scene.name}`}
            >
              <span className="stage-chip-dot" />
              <span>{scene.shortLabel}</span>
            </button>
          );
        })}
      </div>

      <div className="controls-actions">
        {userCameraActive && (
          <button
            type="button"
            className="ctrl-btn ctrl-btn-accent"
            onClick={onResumeAutoCamera}
            title="Return to cinematic camera path"
          >
            Auto Orbit
          </button>
        )}

        <button
          type="button"
          className="ctrl-btn"
          onClick={onTogglePause}
          aria-label={isPaused ? 'Resume animation' : 'Pause animation'}
        >
          {isPaused ? 'Resume' : 'Pause'}
        </button>

        <button
          type="button"
          className="ctrl-btn"
          onClick={onReplay}
          title="Replay full animation"
        >
          Replay
        </button>

        <button
          type="button"
          className="ctrl-btn"
          onClick={onRestartFormation}
          title="Restart complete flower formation"
        >
          Restart Formation
        </button>

        <span className="stage-timer">
          {formatClock(currentTime)} / {formatClock(TOTAL_DURATION)}
        </span>
      </div>
    </div>
  );
}
