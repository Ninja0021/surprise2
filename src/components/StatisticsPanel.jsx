import React from 'react';

export default function StatisticsPanel({
  displayedParticles,
  totalParticles,
  languageCount,
  currentScene
}) {
  const isComplete = displayedParticles >= totalParticles * 0.995;

  return (
    <aside className="stats-hud" aria-label="Animation statistics">
      <div className="stats-block">
        <div className="stats-label">Sentences</div>
        <div className="stats-value-row">
          <span className="stats-primary">
            {displayedParticles.toLocaleString()}
          </span>
          {!isComplete && (
            <span className="stats-secondary">
              / {totalParticles.toLocaleString()}
            </span>
          )}
        </div>
      </div>

      <div className="stats-block">
        <div className="stats-label">Languages</div>
        <div className="stats-value-row">
          <span className="stats-primary">{languageCount.toLocaleString()}</span>
          <span className="stats-secondary">/ {languageCount.toLocaleString()}</span>
        </div>
      </div>

      <div className="stats-stage-pill">
        <span className="stats-stage-dot" />
        <span className="stats-stage-text">
          0{currentScene.index} · {currentScene.name}
        </span>
      </div>
    </aside>
  );
}
