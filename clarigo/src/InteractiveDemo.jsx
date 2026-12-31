import { useState } from "react";
import "./InteractiveDemo.css";

const API_BASE =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function postData(endpoint, body) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `Request failed: ${response.status}`);
  }

  return data;
}

function getVoiceRecognition() {
  return window.SpeechRecognition || window.webkitSpeechRecognition;
}

function InteractiveDemo({ onBack, onQuestProgress }) {
  const [idea, setIdea] = useState("");
  const [started, setStarted] = useState(false);
  const [loading, setLoading] = useState(false);

  const [analysis, setAnalysis] = useState(null);
  const [answers, setAnswers] = useState({});
  const [brief, setBrief] = useState("");
  const [websitePreview, setWebsitePreview] = useState(null);

  const [activeTab, setActiveTab] = useState("overview");
  const [device, setDevice] = useState("desktop");
  const [message, setMessage] = useState("");
  const [listening, setListening] = useState(false);

  const [awarded, setAwarded] = useState({
    scope: false,
    unclear: false,
    missing: false,
    reviewed: false,
  });

  const confirmed = analysis?.confirmed || [];
  const unclear = analysis?.unclear || [];
  const missing = analysis?.missing || [];
  const questions = analysis?.questions || [];

  const clarityScore = Number(analysis?.clarityScore || 0);
  const originalProject = analysis?.originalRequest || idea;

  const showMessage = (text) => setMessage(text);

  // VOICE INPUT
  const startVoiceInput = (onTranscript) => {
    const Recognition = getVoiceRecognition();

    if (!Recognition) {
      showMessage("Voice input is not supported in this browser.");
      return;
    }

    const recognition = new Recognition();

    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setListening(true);
      showMessage("Listening... Speak now 🎙️");
    };

    recognition.onresult = (event) => {
      onTranscript(event.results[0][0].transcript);
      showMessage("Voice input added!");
    };

    recognition.onerror = () => {
      showMessage("Voice input could not be captured. Try again.");
      setListening(false);
    };

    recognition.onend = () => setListening(false);

    recognition.start();
  };

  // ANALYZE PROJECT
  const startDemo = async () => {
    if (!idea.trim()) {
      showMessage("Please enter your project idea first.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const result = await postData("/analyze", {
        request: idea.trim(),
      });

      setAnalysis(result);
      setAnswers({});
      setBrief("");
      setWebsitePreview(null);
      setStarted(true);
      setActiveTab("overview");

      if (!awarded.scope) {
        onQuestProgress?.("scope");
        setAwarded((previous) => ({
          ...previous,
          scope: true,
        }));
      }

      if (result.unclear?.length && !awarded.unclear) {
        onQuestProgress?.("unclear");
        setAwarded((previous) => ({
          ...previous,
          unclear: true,
        }));
      }

      showMessage(
        result.source === "ai"
          ? "AI analysis completed successfully! 🚀"
          : "Analysis completed using rules-based fallback."
      );
    } catch (error) {
      showMessage(error.message || "Could not analyze your request.");
    } finally {
      setLoading(false);
    }
  };

  // SAVE CLIENT ANSWERS
  const saveAnswers = async () => {
    if (!analysis) return;

    const answeredCount = questions.filter(
      (question) => answers[question.id]?.trim()
    ).length;

    if (!answeredCount) {
      showMessage("Please answer at least one question.");
      return;
    }

    setLoading(true);

    try {
      const result = await postData("/answers", {
        analysis,
        answers,
      });

      setAnalysis(result);
      setBrief("");
      setWebsitePreview(null);

      if (!awarded.missing) {
        onQuestProgress?.("missing");
        setAwarded((previous) => ({
          ...previous,
          missing: true,
        }));
      }

      showMessage("Your answers have been processed! 🎯");
    } catch (error) {
      showMessage(error.message || "Could not save your answers.");
    } finally {
      setLoading(false);
    }
  };

  // GENERATE PROJECT BRIEF
  const generateProjectBrief = async () => {
    if (!analysis) return;

    setLoading(true);

    try {
      const result = await postData("/brief", analysis);

      if (!result.brief?.text) {
        throw new Error("No brief was returned by the backend.");
      }

      setBrief(result.brief.text);
      setActiveTab("brief");
      showMessage("Your final project brief is ready! 📜");
    } catch (error) {
      showMessage(error.message || "Could not generate the brief.");
    } finally {
      setLoading(false);
    }
  };

  // GENERATE AI WEBSITE PREVIEW
  const generatePreview = async () => {
    if (!analysis) return;

    setLoading(true);
    setMessage("");

    try {
      const result = await postData("/generate-preview", {
        analysis,
      });

      if (!result.preview) {
        throw new Error("The AI did not return a website preview.");
      }

      setWebsitePreview(result.preview);
      showMessage("Your AI-generated website concept is ready! ✨");
    } catch (error) {
      showMessage(error.message || "Could not generate the website preview.");
    } finally {
      setLoading(false);
    }
  };

  // COPY BRIEF
  const copyBrief = async () => {
    if (!brief.trim()) {
      showMessage("Generate your brief first.");
      return;
    }

    try {
      await navigator.clipboard.writeText(brief);
      showMessage("Brief copied successfully! 📋");

      if (!awarded.reviewed) {
        onQuestProgress?.("reviewed");
        setAwarded((previous) => ({
          ...previous,
          reviewed: true,
        }));
      }
    } catch {
      showMessage("Copy failed. Please copy the text manually.");
    }
  };

  const updateAnswer = (id, value) => {
    setAnswers((previous) => ({
      ...previous,
      [id]: value,
    }));
  };

  // Open preview and generate it when it does not exist yet.
  const openPreview = () => {
    setActiveTab("preview");

    if (!websitePreview && !loading) {
      generatePreview();
    }
  };

  return (
    <div className="interactive-demo-page">
      <header className="demo-topbar">
        <button className="back-dashboard" onClick={onBack}>
          ← Back to Dashboard
        </button>

        <div className="demo-brand">
          <span>✦</span> CLARIGO
        </div>

        <div className="demo-status">
          <span className="demo-status-dot"></span>
          INTERACTIVE PROJECT LAB
        </div>
      </header>

      <main className="demo-main">
        <section className="demo-heading">
          <p className="eyebrow">YOUR PROJECT STARTS HERE</p>

          <h1>
            Turn Your Idea Into A <span>Clear Plan</span>
          </h1>

          <p>
            Transform vague project requests into clear,
            structured requirements.
          </p>
        </section>

        {!started ? (
          <section className="demo-start-card">
            <div className="demo-card-heading">
              <span>🚀</span>
              <div>
                <h2>Start Your Project Quest</h2>
                <p>Describe the project you want to build.</p>
              </div>
            </div>

            <label htmlFor="project-idea">
              YOUR PROJECT IDEA
            </label>

            <textarea
              id="project-idea"
              value={idea}
              onChange={(event) => setIdea(event.target.value)}
              placeholder="Describe any application, website, platform or project you want to build..."
              rows={6}
              maxLength={5000}
            />

            <p className="demo-character-count">
              {idea.length}/5000 characters
            </p>

            <button
              className="demo-voice-btn"
              disabled={loading}
              onClick={() =>
                startVoiceInput((transcript) =>
                  setIdea((previous) =>
                    previous
                      ? `${previous} ${transcript}`
                      : transcript
                  )
                )
              }
            >
              🎙️ {listening ? "Listening..." : "Speak Your Idea"}
            </button>

            <button
              className="demo-primary-btn"
              onClick={startDemo}
              disabled={loading}
            >
              {loading
                ? "ANALYZING..."
                : "ANALYZE PROJECT REQUIREMENTS →"}
            </button>
          </section>
        ) : (
          <>
            <section className="demo-workspace-heading">
              <div>
                <p className="eyebrow">PROJECT WORKSPACE</p>
                <h2>Your Project Control Centre</h2>
                <p>Review, clarify and preview your project.</p>
              </div>

              <span className="demo-live-tag">
                ● PROJECT ACTIVE
              </span>
            </section>

            <section className="demo-stats-row">
              <div className="demo-stat-card">
                <span>🎯</span>
                <div>
                  <strong>{clarityScore}%</strong>
                  <small>CLARITY SCORE</small>
                </div>
              </div>

              <div className="demo-stat-card">
                <span>✅</span>
                <div>
                  <strong>{confirmed.length}</strong>
                  <small>CONFIRMED</small>
                </div>
              </div>

              <div className="demo-stat-card">
                <span>⚠️</span>
                <div>
                  <strong>{unclear.length + missing.length}</strong>
                  <small>OPEN DECISIONS</small>
                </div>
              </div>

              <div className="demo-stat-card">
                <span>❓</span>
                <div>
                  <strong>{questions.length}</strong>
                  <small>QUESTIONS</small>
                </div>
              </div>
            </section>

            <div className="demo-source-label">
              ANALYSIS MODE:
              <strong>
                {analysis?.source === "ai"
                  ? " AI POWERED"
                  : " RULES-BASED FALLBACK"}
              </strong>
            </div>

            <nav className="demo-section-tabs">
              <button
                className={activeTab === "overview" ? "active" : ""}
                onClick={() => setActiveTab("overview")}
              >
                📋 Overview
              </button>

              <button
                className={activeTab === "questions" ? "active" : ""}
                onClick={() => setActiveTab("questions")}
              >
                ❓ Questions ({questions.length})
              </button>

              <button
                className={activeTab === "brief" ? "active" : ""}
                onClick={() => setActiveTab("brief")}
              >
                📜 Final Brief
              </button>

              <button
                className={activeTab === "preview" ? "active" : ""}
                onClick={openPreview}
              >
                🖥️ AI Website Preview
              </button>
            </nav>

            {/* OVERVIEW */}
            {activeTab === "overview" && (
              <div className="demo-workspace">
                <section className="demo-editor">
                  <div className="demo-card-heading">
                    <span>🧠</span>
                    <div>
                      <h2>Original Project Request</h2>
                      <p>Submitted project description.</p>
                    </div>
                  </div>

                  <div className="demo-idea-display">
                    {originalProject}
                  </div>

                  <div className="demo-requirement-groups">
                    <div className="demo-requirement-group confirmed-group">
                      <h3>✅ Confirmed Requirements</h3>

                      {confirmed.length ? (
                        confirmed.map((item, index) => (
                          <div className="demo-analysis-item" key={index}>
                            <strong>{item.topic}</strong>
                            <p>{item.text}</p>
                            {item.evidence && (
                              <small>
                                Evidence: "{item.evidence}"
                              </small>
                            )}
                          </div>
                        ))
                      ) : (
                        <p>No confirmed requirements yet.</p>
                      )}
                    </div>

                    <div className="demo-requirement-group unclear-group">
                      <h3>⚠️ Unclear Requirements</h3>

                      {unclear.length ? (
                        unclear.map((item, index) => (
                          <div className="demo-analysis-item" key={index}>
                            <strong>{item.topic}</strong>
                            <p>{item.text}</p>
                            {item.evidence && (
                              <small>
                                Original wording: "{item.evidence}"
                              </small>
                            )}
                          </div>
                        ))
                      ) : (
                        <p>No unclear requirements detected.</p>
                      )}
                    </div>

                    <div className="demo-requirement-group assumed-group">
                      <h3>🔍 Missing Decisions</h3>

                      {missing.length ? (
                        missing.map((item, index) => (
                          <div className="demo-analysis-item" key={index}>
                            <strong>{item.topic}</strong>
                            <p>{item.text}</p>
                          </div>
                        ))
                      ) : (
                        <p>No missing decisions detected.</p>
                      )}
                    </div>
                  </div>
                </section>

                <section className="demo-preview-panel">
                  <div className="demo-card-heading">
                    <span>📊</span>
                    <div>
                      <h2>Analysis Summary</h2>
                      <p>Current project status.</p>
                    </div>
                  </div>

                  <div className="demo-clarity-panel">
                    <div className="demo-clarity-heading">
                      <span>PROJECT CLARITY</span>
                      <strong>{clarityScore}%</strong>
                    </div>

                    <div className="demo-clarity-track">
                      <div
                        className="demo-clarity-fill"
                        style={{
                          width: `${Math.min(100, Math.max(0, clarityScore))}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="demo-summary-list">
                    <div>
                      <span>Confirmed requirements</span>
                      <strong>{confirmed.length}</strong>
                    </div>
                    <div>
                      <span>Unclear requirements</span>
                      <strong>{unclear.length}</strong>
                    </div>
                    <div>
                      <span>Missing decisions</span>
                      <strong>{missing.length}</strong>
                    </div>
                    <div>
                      <span>Questions</span>
                      <strong>{questions.length}</strong>
                    </div>
                  </div>

                  <h3 className="demo-subheading">EXPECTATION GAPS</h3>

                  {(analysis?.expectationGaps || []).length ? (
                    analysis.expectationGaps.map((gap, index) => (
                      <div className="demo-gap-card" key={index}>
                        <strong>{gap.term}</strong>
                        <p>{gap.risk}</p>
                        <small>{gap.ask}</small>
                      </div>
                    ))
                  ) : (
                    <p className="demo-muted">
                      No expectation gaps identified.
                    </p>
                  )}

                  <button
                    className="demo-generate-brief-btn"
                    onClick={generateProjectBrief}
                    disabled={loading}
                  >
                    📜 GENERATE FINAL BRIEF
                  </button>
                </section>
              </div>
            )}

            {/* QUESTIONS */}
            {activeTab === "questions" && (
              <section className="demo-new-section">
                <div className="demo-card-heading">
                  <span>❓</span>
                  <div>
                    <h2>Client Clarification Centre</h2>
                    <p>Resolve the missing project details.</p>
                  </div>
                </div>

                {!questions.length ? (
                  <div className="demo-empty-brief">
                    <h3>No questions available!</h3>
                    <p>There are currently no generated questions.</p>
                  </div>
                ) : (
                  questions.map((question, index) => (
                    <div className="demo-question" key={question.id}>
                      <div className="demo-question-top">
                        <h3>
                          {index + 1}. {question.question}
                        </h3>

                        <span
                          className={
                            question.priority === "High"
                              ? "priority-high"
                              : "priority-medium"
                          }
                        >
                          {question.priority} priority
                        </span>
                      </div>

                      <textarea
                        rows={3}
                        value={answers[question.id] || ""}
                        onChange={(event) =>
                          updateAnswer(question.id, event.target.value)
                        }
                        placeholder="Enter the client's answer..."
                      />

                      <button
                        className="demo-voice-btn"
                        onClick={() =>
                          startVoiceInput((transcript) =>
                            updateAnswer(
                              question.id,
                              `${answers[question.id] || ""}${
                                answers[question.id] ? " " : ""
                              }${transcript}`
                            )
                          )
                        }
                      >
                        🎙️ Speak Answer
                      </button>
                    </div>
                  ))
                )}

                {!!questions.length && (
                  <button
                    className="demo-save-answers-btn"
                    onClick={saveAnswers}
                    disabled={loading}
                  >
                    {loading
                      ? "PROCESSING..."
                      : "💾 SUBMIT CLIENT ANSWERS"}
                  </button>
                )}
              </section>
            )}

            {/* FINAL BRIEF */}
            {activeTab === "brief" && (
              <section className="demo-new-section">
                <div className="demo-card-heading">
                  <span>📜</span>
                  <div>
                    <h2>Final Project Brief</h2>
                    <p>Your editable project document.</p>
                  </div>
                </div>

                {!brief ? (
                  <div className="demo-empty-brief">
                    <h3>Your brief is waiting!</h3>
                    <p>Generate your project brief from the analysis.</p>

                    <button
                      className="demo-generate-brief-btn"
                      onClick={generateProjectBrief}
                      disabled={loading}
                    >
                      ✨ GENERATE PROJECT BRIEF
                    </button>
                  </div>
                ) : (
                  <>
                    <textarea
                      className="demo-brief-editor"
                      value={brief}
                      onChange={(event) => setBrief(event.target.value)}
                      spellCheck="false"
                    />

                    <button
                      className="demo-copy-brief-btn"
                      onClick={copyBrief}
                    >
                      📋 COPY FINAL BRIEF
                    </button>
                  </>
                )}
              </section>
            )}

            {/* AI-GENERATED WEBSITE PREVIEW */}
            {activeTab === "preview" && (
              <section className="demo-new-section">
                <div className="demo-card-heading">
                  <span>🖥️</span>
                  <div>
                    <h2>AI Website Preview</h2>
                    <p>
                      A website concept generated from your project analysis.
                    </p>
                  </div>
                </div>

                <div className="demo-device-controls">
                  <button
                    className={device === "desktop" ? "active" : ""}
                    onClick={() => setDevice("desktop")}
                  >
                    🖥️ Desktop
                  </button>

                  <button
                    className={device === "mobile" ? "active" : ""}
                    onClick={() => setDevice("mobile")}
                  >
                    📱 Mobile
                  </button>
                </div>

                {!websitePreview ? (
                  <div className="demo-empty-brief">
                    <h3>Your website concept is waiting!</h3>
                    <p>
                      Ask ClariGO's AI to design a website concept using
                      your analyzed project requirements.
                    </p>

                    <button
                      className="demo-generate-brief-btn"
                      onClick={generatePreview}
                      disabled={loading}
                    >
                      ✨ GENERATE AI WEBSITE
                    </button>
                  </div>
                ) : (
                  <>
                    <div
                      className={`site-preview ${device}`}
                      style={{
                        "--site-primary": websitePreview.theme.primary,
                        "--site-secondary": websitePreview.theme.secondary,
                        "--site-accent": websitePreview.theme.accent,
                        "--site-background": websitePreview.theme.background,
                        "--site-text": websitePreview.theme.text,
                      }}
                    >
                      <header className="site-nav">
                        <div className="site-brand">
                          <span>✦</span> {websitePreview.projectName}
                        </div>

                        <nav>
                          {websitePreview.navigation.map((label, index) => (
                            <a
                              href={
                                index === 0
                                  ? "#site-home"
                                  : `#site-section-${index - 1}`
                              }
                              key={`${label}-${index}`}
                            >
                              {label}
                            </a>
                          ))}
                        </nav>

                        <a className="site-nav-cta" href="#site-cta">
                          {websitePreview.hero.primaryButton}
                        </a>
                      </header>

                      <section className="site-hero" id="site-home">
                        <div className="site-hero-content">
                          <span className="site-eyebrow">
                            {websitePreview.hero.eyebrow}
                          </span>

                          <h1>{websitePreview.hero.title}</h1>

                          <p>{websitePreview.hero.description}</p>

                          <a className="site-main-cta" href="#site-cta">
                            {websitePreview.hero.primaryButton} →
                          </a>

                          {websitePreview.hero.secondaryButton && (
                            <a
                              className="site-secondary-cta"
                              href="#site-sections"
                            >
                              {websitePreview.hero.secondaryButton}
                            </a>
                          )}

                          <div className="site-hero-note">
                            {websitePreview.tagline}
                          </div>
                        </div>

                        <div className="site-hero-visual">
                          <div className="site-visual-card">
                            <span>✦</span>
                            <h3>{websitePreview.projectName}</h3>
                            <p>{websitePreview.tagline}</p>
                            <div className="site-visual-line"></div>
                            <div className="site-visual-line short"></div>
                            <div className="site-visual-button">
                              {websitePreview.hero.primaryButton}
                            </div>
                          </div>
                        </div>
                      </section>

                      <div id="site-sections">
                        {websitePreview.sections.map((section, index) => (
                          <section
                            className={
                              index % 2 === 0
                                ? "site-features"
                                : "site-about"
                            }
                            id={`site-section-${index}`}
                            key={`${section.title}-${index}`}
                          >
                            <span className="site-section-label">
                              {section.title}
                            </span>

                            <h2>{section.title}</h2>

                            <p className="site-section-description">
                              {section.description}
                            </p>

                            {!!section.items.length && (
                              <div className="site-feature-grid">
                                {section.items.map((item, itemIndex) => (
                                  <article
                                    className="site-feature-card"
                                    key={`${item.title}-${itemIndex}`}
                                  >
                                    <div className="site-feature-icon">
                                      ✦
                                    </div>

                                    <span>
                                      {String(itemIndex + 1).padStart(2, "0")}
                                    </span>

                                    <h3>{item.title}</h3>
                                    <p>{item.description}</p>
                                  </article>
                                ))}
                              </div>
                            )}
                          </section>
                        ))}
                      </div>

                      <section className="site-bottom-cta" id="site-cta">
                        <span>{websitePreview.tagline}</span>

                        <h2>{websitePreview.callToAction.title}</h2>

                        <p>
                          {websitePreview.callToAction.description}
                        </p>

                        <div className="site-bottom-button">
                          {websitePreview.callToAction.buttonLabel}
                        </div>
                      </section>

                      <footer className="site-footer">
                        <strong>✦ {websitePreview.projectName}</strong>
                        <span>{websitePreview.footerText}</span>
                      </footer>
                    </div>

                    <button
                      className="demo-generate-brief-btn"
                      onClick={generatePreview}
                      disabled={loading}
                    >
                      ↻ REGENERATE WEBSITE CONCEPT
                    </button>
                  </>
                )}

                <p className="demo-preview-note">
                  This is an AI-generated website concept based on the
                  submitted project analysis. It is a visual prototype;
                  its displayed actions are not connected to a deployed
                  application.
                </p>
              </section>
            )}
          </>
        )}

        {loading && (
          <div className="demo-loading-indicator">
            <span className="demo-loader"></span>
            Communicating with ClariGO AI...
          </div>
        )}

        {message && (
          <div className="demo-message" role="status">
            {message}
            <button onClick={() => setMessage("")}>×</button>
          </div>
        )}
      </main>
    </div>
  );
}

export default InteractiveDemo;