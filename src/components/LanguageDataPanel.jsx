import React, { useEffect, useMemo, useRef, useState } from 'react';

const PETAL_CODE_SNIPPET = [
  '// Golden-angle phyllotaxis across 7 concentric petal tiers',
  'const GOLDEN_ANGLE = 2.3999632;',
  'export function evaluatePetalSurface(layer, u, v) {',
  '  const widthProfile = Math.sin(Math.PI * Math.pow(v, 0.68)) * (0.58 + 0.50 * v);',
  '  const marginFrill = Math.pow(v, 2.4) * (0.11 * Math.sin(7.0 * u));',
  '  const cupDepth = (1.0 - u * u) * 0.24 * Math.sin(Math.PI * v);',
  '  return { widthProfile, marginFrill, cupDepth };',
  '}'
];

const SHADER_CODE_SNIPPET = [
  '// Optical circular depth-of-field bokeh in word fragment shader',
  'float distFromFocus = abs((-vViewPos.z) - uFocusDist);',
  'float coc = clamp((distFromFocus - uFocusBand) / uFocusFalloff, 0.0, 1.0) * uDofStrength;',
  'vec2 clamped = clamp(uv, vUvRect.xy + pad, vUvRect.xy + vUvRect.zw - pad);',
  'float alphaSample = sampleBokehDisc(clamped, coc);',
  'gl_FragColor = vec4(vColor, alphaSample * vAlpha * (1.0 - coc * 0.42));'
];

export default function LanguageDataPanel({ languages, currentTime, totalParticles }) {
  const [activeTab, setActiveTab] = useState('json');
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [filterQuery, setFilterQuery] = useState('');
  const listRef = useRef(null);

  const filteredLanguages = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return languages;
    return languages.filter(
      (item) =>
        item.lang.toLowerCase().includes(q) ||
        item.script.toLowerCase().includes(q) ||
        item.classification.toLowerCase().includes(q) ||
        item.text.toLowerCase().includes(q)
    );
  }, [languages, filterQuery]);

  // Gently auto-scroll through language entries during cinematic playback when not searching
  useEffect(() => {
    if (isCollapsed || activeTab !== 'json' || filterQuery.trim()) return;
    const el = listRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 0) return;
    const progress = Math.min(1, currentTime / 26.8);
    el.scrollTop = progress * Math.min(maxScroll, 2200);
  }, [currentTime, isCollapsed, activeTab, filterQuery]);

  const scriptsCount = useMemo(
    () => new Set(languages.map((l) => l.script)).size,
    [languages]
  );

  return (
    <section
      className={`dev-panel ${isCollapsed ? 'is-collapsed' : ''}`}
      aria-label="Multilingual dataset inspector"
    >
      <div className="dev-panel-tabs">
        <div className="dev-tabs-left">
          <button
            type="button"
            className={`dev-tab ${activeTab === 'json' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveTab('json');
              if (isCollapsed) setIsCollapsed(false);
            }}
          >
            languageData.json
          </button>
          <button
            type="button"
            className={`dev-tab ${activeTab === 'petals' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveTab('petals');
              if (isCollapsed) setIsCollapsed(false);
            }}
          >
            petalCoordinates.js
          </button>
          <button
            type="button"
            className={`dev-tab ${activeTab === 'shaders' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveTab('shaders');
              if (isCollapsed) setIsCollapsed(false);
            }}
          >
            wordShaders.js
          </button>
        </div>

        <div className="dev-tabs-right">
          {!isCollapsed && activeTab === 'json' && (
            <input
              type="search"
              className="dev-search-input"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder={`Search ${languages.length} languages...`}
              aria-label="Search multilingual dataset"
            />
          )}
          <button
            type="button"
            className="dev-collapse-btn"
            onClick={() => setIsCollapsed((c) => !c)}
          >
            {isCollapsed ? 'Expand Data' : 'Minimize'}
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <>
          <div className="dev-code-body" ref={listRef}>
            {activeTab === 'json' && (
              <div className="dev-code-lines">
                <div className="dev-line">
                  <span className="dev-ln">1</span>
                  <span className="dev-bracket">[</span>
                </div>
                {filteredLanguages.map((item, idx) => (
                  <div className="dev-line" key={`${item.code}-${item.lang}`}>
                    <span className="dev-ln">{idx + 2}</span>
                    <span className="dev-code-text">
                      {'  { '}
                      <span className="tok-key">"lang"</span>
                      {': '}
                      <span className="tok-str">"{item.lang}"</span>
                      {', '}
                      <span className="tok-key">"script"</span>
                      {': '}
                      <span className="tok-str">"{item.script}"</span>
                      {', '}
                      <span className="tok-key">"classification"</span>
                      {': '}
                      <span className="tok-cls">"{item.classification}"</span>
                      {', '}
                      <span className="tok-key">"text"</span>
                      {': '}
                      <span className="tok-val">"{item.text}"</span>
                      {' }'}
                      {idx < filteredLanguages.length - 1 ? ',' : ''}
                    </span>
                  </div>
                ))}
                <div className="dev-line">
                  <span className="dev-ln">{filteredLanguages.length + 2}</span>
                  <span className="dev-bracket">]</span>
                  <span className="tok-comment">
                    {' '}
                    // {languages.length} languages + {totalParticles.toLocaleString()} particles = one flower
                  </span>
                </div>
              </div>
            )}

            {activeTab === 'petals' && (
              <div className="dev-code-lines">
                {PETAL_CODE_SNIPPET.map((line, i) => (
                  <div className="dev-line" key={i}>
                    <span className="dev-ln">{i + 1}</span>
                    <span className={line.startsWith('//') ? 'tok-comment' : 'dev-code-text'}>
                      {line}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'shaders' && (
              <div className="dev-code-lines">
                {SHADER_CODE_SNIPPET.map((line, i) => (
                  <div className="dev-line" key={i}>
                    <span className="dev-ln">{i + 1}</span>
                    <span className={line.startsWith('//') ? 'tok-comment' : 'dev-code-text'}>
                      {line}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="dev-panel-footer">
            <span>
              <span className="footer-live-dot" /> Live · JSON · UTF-8
            </span>
            <span>
              {languages.length} verified languages · {scriptsCount} Unicode scripts ·{' '}
              {totalParticles.toLocaleString()} particles
            </span>
          </div>
        </>
      )}
    </section>
  );
}
