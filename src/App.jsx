import React, { useCallback, useRef, useState } from 'react';
import languageData from './data/languageData.json';
import FlowerScene from './components/FlowerScene';
import StatisticsPanel from './components/StatisticsPanel';
import AnimationControls from './components/AnimationControls';
import LanguageDataPanel from './components/LanguageDataPanel';
import { SCENES } from './three/CameraAnimation';

export default function App() {
  const controlsApiRef = useRef(null);

  const [isPaused, setIsPaused] = useState(false);
  const [userCameraActive, setUserCameraActive] = useState(false);
  const [animInfo, setAnimInfo] = useState({
    time: 0,
    scene: SCENES[0],
    displayedParticles: 0,
    totalParticles: 17400,
    quoteOpacity: 0
  });

  const handleTimelineReady = useCallback((api) => {
    controlsApiRef.current = api;
  }, []);

  const handleStateUpdate = useCallback((nextState) => {
    setAnimInfo((prev) => ({
      ...prev,
      ...nextState
    }));
  }, []);

  const handleTogglePause = useCallback(() => {
    setIsPaused((prev) => {
      const next = !prev;
      controlsApiRef.current?.setPaused(next);
      return next;
    });
  }, []);

  const handleReplay = useCallback(() => {
    setIsPaused(false);
    controlsApiRef.current?.replay();
  }, []);

  const handleRestartFormation = useCallback(() => {
    setIsPaused(false);
    controlsApiRef.current?.restartFormation();
  }, []);

  const handleJumpToScene = useCallback((time) => {
    controlsApiRef.current?.jumpToScene(time);
  }, []);

  const handleResumeAutoCamera = useCallback(() => {
    controlsApiRef.current?.resumeAutoCamera();
  }, []);

  return (
    <div className="app-shell">
      <main className="stage-viewport">
        <header className="minimal-topbar">
          <span className="topbar-title">Language_of_Love — React · Three.js</span>
          <span className="topbar-hint">Drag to rotate · Scroll to zoom</span>
        </header>

        <StatisticsPanel
          displayedParticles={animInfo.displayedParticles}
          totalParticles={animInfo.totalParticles}
          languageCount={languageData.length}
          currentScene={animInfo.scene}
        />

        <FlowerScene
          languages={languageData}
          isPaused={isPaused}
          userCameraActive={userCameraActive}
          onUserCameraChange={setUserCameraActive}
          onTimelineReady={handleTimelineReady}
          onStateUpdate={handleStateUpdate}
        />

        <div
          className="final-quote-overlay"
          style={{
            opacity: animInfo.quoteOpacity,
            transform: `translate(-50%, ${(1 - animInfo.quoteOpacity) * 10}px)`
          }}
          aria-hidden={animInfo.quoteOpacity < 0.05}
        >
          <p>
            Love has no language,
            <br />
            yet every language knows how to express it.
          </p>
        </div>
      </main>

      <AnimationControls
        currentTime={animInfo.time}
        currentScene={animInfo.scene}
        isPaused={isPaused}
        userCameraActive={userCameraActive}
        onTogglePause={handleTogglePause}
        onReplay={handleReplay}
        onRestartFormation={handleRestartFormation}
        onJumpToScene={handleJumpToScene}
        onResumeAutoCamera={handleResumeAutoCamera}
      />

      <LanguageDataPanel
        languages={languageData}
        currentTime={animInfo.time}
        totalParticles={animInfo.totalParticles}
      />
    </div>
  );
}
