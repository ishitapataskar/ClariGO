
import { useState } from "react";
import "./App.css";
import "./HomePage.css";
import InteractiveDemo from "./InteractiveDemo";

const STORAGE_KEY = "clarigo_gamification_v2";

const initialData = {
  xp: 0,
  stats: {
    unclear: 0,
    missing: 0,
    scope: false,
    conflict: false,
    risk: false,
    roadmap: false,
    reviewed: false,
  },
};

const ranks = [
  { name: "Idea Explorer", xp: 0, icon: "🌱" },
  { name: "Clarity Scout", xp: 200, icon: "🔍" },
  { name: "Detail Detective", xp: 400, icon: "🕵️" },
  { name: "Scope Strategist", xp: 600, icon: "🛡️" },
  { name: "Quest Champion", xp: 1000, icon: "⚡" },
  { name: "Clarity Legend", xp: 1500, icon: "👑" },
];

const badgeDefinitions = [
  {
    id: "first-spark",
    name: "First Spark",
    icon: "✨",
    description: "Identify your first unclear requirement.",
    condition: (s) => s.unclear >= 1,
    progress: (s) => Math.min(s.unclear, 1),
    target: 1,
  },
  {
    id: "detective",
    name: "Requirement Detective",
    icon: "🔎",
    description: "Identify 5 unclear requirements.",
    condition: (s) => s.unclear >= 5,
    progress: (s) => Math.min(s.unclear, 5),
    target: 5,
  },
  {
    id: "gap-finder",
    name: "Gap Finder",
    icon: "🧩",
    description: "Resolve your first missing detail.",
    condition: (s) => s.missing >= 1,
    progress: (s) => Math.min(s.missing, 1),
    target: 1,
  },
  {
    id: "detail-master",
    name: "Detail Master",
    icon: "💎",
    description: "Resolve 5 missing details.",
    condition: (s) => s.missing >= 5,
    progress: (s) => Math.min(s.missing, 5),
    target: 5,
  },
  {
    id: "scope-architect",
    name: "Scope Architect",
    icon: "🏗️",
    description: "Clarify the project scope.",
    condition: (s) => s.scope,
    progress: (s) => Number(s.scope),
    target: 1,
  },
  {
    id: "conflict-crusher",
    name: "Conflict Crusher",
    icon: "⚔️",
    description: "Resolve a contradictory requirement.",
    condition: (s) => s.conflict,
    progress: (s) => Number(s.conflict),
    target: 1,
  },
  {
    id: "risk-radar",
    name: "Risk Radar",
    icon: "🚨",
    description: "Identify a project risk.",
    condition: (s) => s.risk,
    progress: (s) => Number(s.risk),
    target: 1,
  },
  {
    id: "roadmap-ranger",
    name: "Roadmap Ranger",
    icon: "🗺️",
    description: "Create a project roadmap.",
    condition: (s) => s.roadmap,
    progress: (s) => Number(s.roadmap),
    target: 1,
  },
  {
    id: "brief-perfectionist",
    name: "Brief Perfectionist",
    icon: "📜",
    description: "Review the final project brief.",
    condition: (s) => s.reviewed,
    progress: (s) => Number(s.reviewed),
    target: 1,
  },
  {
    id: "ultimate-clarifier",
    name: "Ultimate Clarifier",
    icon: "👑",
    description: "Complete all major clarification quests.",
    condition: (s) =>
      s.unclear >= 5 &&
      s.missing >= 5 &&
      s.scope &&
      s.conflict &&
      s.risk &&
      s.roadmap &&
      s.reviewed,
    progress: (s) =>
      Number(s.unclear >= 5) +
      Number(s.missing >= 5) +
      Number(s.scope) +
      Number(s.conflict) +
      Number(s.risk) +
      Number(s.roadmap) +
      Number(s.reviewed),
    target: 7,
  },
];

function loadSavedData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return initialData;

    const parsed = JSON.parse(saved);

    return {
      xp: Math.max(0, Number(parsed.xp) || 0),
      stats: {
        ...initialData.stats,
        ...(parsed.stats || {}),
      },
    };
  } catch {
    return initialData;
  }
}

function getRankIndex(xp) {
  let index = 0;

  ranks.forEach((rank, i) => {
    if (xp >= rank.xp) index = i;
  });

  return index;
}

function App() {
  const [page, setPage] = useState("home");
  const [data, setData] = useState(loadSavedData);
  const [notice, setNotice] = useState("");
  const [selectedBadge, setSelectedBadge] = useState(null);
  const [celebration, setCelebration] = useState(null);

  const currentRankIndex = getRankIndex(data.xp);
  const currentRank = ranks[currentRankIndex];
  const nextRank = ranks[currentRankIndex + 1];

  const unlockedBadges = badgeDefinitions.filter((badge) =>
    badge.condition(data.stats)
  );

  const clarityScore = Math.min(
    100,
    Math.round(
      ((Math.min(data.stats.unclear, 5) +
        Math.min(data.stats.missing, 5) +
        Number(data.stats.scope) +
        Number(data.stats.conflict) +
        Number(data.stats.risk) +
        Number(data.stats.roadmap) +
        Number(data.stats.reviewed)) /
        12) *
        100
    )
  );

  const saveData = (newData) => {
    setData(newData);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newData));
    } catch {
      // Storage unavailable.
    }
  };

  const updateQuest = (key, amount, message, limit) => {
    if (limit && data.stats[key] >= limit) {
      setNotice("Quest already completed! 🎉");
      return;
    }

    if (!limit && data.stats[key]) {
      setNotice("You've already completed this quest! 🏆");
      return;
    }

    const updatedStats = {
      ...data.stats,
      [key]: limit
        ? Math.min(data.stats[key] + 1, limit)
        : true,
    };

    const updatedData = {
      xp: data.xp + amount,
      stats: updatedStats,
    };

    saveData(updatedData);

    const newBadge = badgeDefinitions.find(
      (badge) =>
        badge.condition(updatedStats) &&
        !badge.condition(data.stats)
    );

    const newRankIndex = getRankIndex(updatedData.xp);

    if (newBadge) {
      setCelebration({
        title: newBadge.name,
        icon: newBadge.icon,
        message: "You've unlocked a new trophy!",
        type: "badge",
      });
    } else if (newRankIndex > currentRankIndex) {
      setCelebration({
        title: ranks[newRankIndex].name,
        icon: ranks[newRankIndex].icon,
        message: "You've reached a new rank!",
        type: "rank",
      });
    }

    setNotice(message);
  };

  // Connect InteractiveDemo actions to dashboard XP and trophies.
  const awardFromDemo = (key) => {
    const questRewards = {
      unclear: [20, "Unclear requirement identified! 🔍", 5],
      missing: [20, "Missing detail resolved! 🧩", 5],
      scope: [50, "Project scope clarified! 🛡️"],
      reviewed: [50, "Final brief reviewed! 📜"],
    };

    const reward = questRewards[key];

    if (!reward) return;

    updateQuest(key, ...reward);
  };

  const quests = [
    {
      id: "unclear",
      icon: "🔍",
      title: "Hunt the Unclear",
      description: "Identify unclear project requirements.",
      reward: "+20 XP",
      progress: data.stats.unclear,
      target: 5,
      action: () =>
        updateQuest("unclear", 20, "Unclear requirement identified! 🔍", 5),
    },
    {
      id: "missing",
      icon: "🧩",
      title: "Find the Missing Pieces",
      description: "Resolve missing project details.",
      reward: "+20 XP",
      progress: data.stats.missing,
      target: 5,
      action: () =>
        updateQuest("missing", 20, "Missing detail resolved! 🧩", 5),
    },
    {
      id: "scope",
      icon: "🛡️",
      title: "Guard the Scope",
      description: "Clarify the project's scope.",
      reward: "+50 XP",
      completed: data.stats.scope,
      action: () =>
        updateQuest("scope", 50, "Scope clarified! 🛡️"),
    },
    {
      id: "conflict",
      icon: "⚔️",
      title: "Crush the Conflict",
      description: "Resolve a contradictory requirement.",
      reward: "+50 XP",
      completed: data.stats.conflict,
      action: () =>
        updateQuest("conflict", 50, "Conflict crushed! ⚔️"),
    },
    {
      id: "risk",
      icon: "🚨",
      title: "Activate Risk Radar",
      description: "Identify an important project risk.",
      reward: "+50 XP",
      completed: data.stats.risk,
      action: () =>
        updateQuest("risk", 50, "Risk identified! 🚨"),
    },
    {
      id: "roadmap",
      icon: "🗺️",
      title: "Map the Mission",
      description: "Create a project roadmap.",
      reward: "+50 XP",
      completed: data.stats.roadmap,
      action: () =>
        updateQuest("roadmap", 50, "Roadmap created! 🗺️"),
    },
    {
      id: "reviewed",
      icon: "📜",
      title: "Final Brief Review",
      description: "Review the final project brief.",
      reward: "+50 XP",
      completed: data.stats.reviewed,
      action: () =>
        updateQuest("reviewed", 50, "Final brief reviewed! 📜"),
    },
  ];

  const resetDemo = () => {
    if (!window.confirm("Reset all your XP, quests and trophies?")) return;

    saveData(initialData);
    setSelectedBadge(null);
    setCelebration(null);
    setNotice("Your Clarigo journey starts again! 🌱");
  };

  const progressToNext = nextRank
    ? Math.min(
        100,
        ((data.xp - currentRank.xp) /
          (nextRank.xp - currentRank.xp)) *
          100
      )
    : 100;

  if (page === "preview") {
  return (
    <InteractiveDemo
      onBack={() => setPage("home")}
      onQuestProgress={awardFromDemo}
    />
  );
}
  

  if (page === "home") {
    return (
      <div className="home-shell">
        <div className="home-glow home-glow-one"></div>
        <div className="home-glow home-glow-two"></div>

        <header className="home-navbar">
          <div className="home-brand">
            <span>✦</span> CLARIGO
          </div>

          <div className="home-status">
            <span className="home-status-dot"></span>
            YOUR CLARITY JOURNEY STARTS HERE
          </div>
        </header>

        <main className="home-main">
          <section className="home-hero">
            <div className="home-tag">✧ THINK CLEAR. BUILD BETTER. ✧</div>

            <h1>
              FROM VAGUE IDEAS
              <br />
              TO <span>CLEAR PROJECTS.</span>
            </h1>

            <p>
              Every great project starts with an idea.
              <br />
              Let's turn yours into something extraordinary.
            </p>

            <div className="home-decoration">
              ✦ ━━━━━ ✧ ━━━━━ ✦
            </div>
          </section>

          <section className="home-choice">
            <button
              className="home-option achievement-option"
              onClick={() => setPage("achievements")}
            >
              <div className="home-option-icon">🏆</div>

              <div className="home-option-content">
                <span className="home-option-label">YOUR PROGRESS</span>
                <h2>View Achievements</h2>
                <p>
                  Explore your XP, levels, quests, unlocked badges
                  and trophy collection.
                </p>
                <span className="home-option-action">
                  ENTER TROPHY ROOM →
                </span>
              </div>

              <span className="home-option-number">01</span>
            </button>

            <button
              className="home-option preview-option"
              onClick={() => setPage("preview")}
            >
              <div className="home-option-icon">🚀</div>

              <div className="home-option-content">
                <span className="home-option-label">BRING IDEAS TO LIFE</span>
                <h2>Explore Preview</h2>
                <p>
                  Enter your project idea, clarify requirements
                  and watch your project preview evolve.
                </p>
                <span className="home-option-action">
                  LAUNCH INTERACTIVE DEMO →
                </span>
              </div>

              <span className="home-option-number">02</span>
            </button>
          </section>

          <footer className="home-bottom">
            <span>✦ CLARIGO ✦</span>
            <p>Clarify your vision. Unlock your potential.</p>
          </footer>
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <div className="background-glow glow-one"></div>
      <div className="background-glow glow-two"></div>

      <header className="topbar">
        <div className="brand">
          <span className="brand-icon">✦</span>
          <span>CLARIGO</span>
        </div>

        <div className="topbar-right">
          <span className="system-status">
            <span className="status-dot"></span>
            YOUR CLARITY JOURNEY
          </span>

          <button className="reset-btn" onClick={() => setPage("home")}>
            ← Home
          </button>

          <button className="reset-btn" onClick={resetDemo}>
            ↻ Reset Demo
          </button>
        </div>
      </header>

      <main className="dashboard">
        <section className="welcome-section">
          <div>
            <p className="eyebrow">YOUR MISSION STARTS HERE</p>
            <h1>
              Welcome to <span>Clarigo.</span>
            </h1>
            <p className="welcome-subtitle">
              Turn confusion into clarity. Complete quests, earn XP and
              become a requirement legend.
            </p>
          </div>

          <div className="rank-emblem">
            <span>{currentRank.icon}</span>
            <small>CURRENT RANK</small>
            <strong>{currentRank.name}</strong>
          </div>
        </section>

        <section className="stats-grid">
          <div className="stat-card xp-card">
            <div className="stat-top">
              <span>⚡</span>
              <span className="stat-label">TOTAL EXPERIENCE</span>
            </div>
            <strong>{data.xp} XP</strong>
            <small>Every quest makes you stronger.</small>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>🏆</span>
              <span className="stat-label">CURRENT RANK</span>
            </div>
            <strong className="stat-name">{currentRank.name}</strong>
            <small>Level {currentRankIndex + 1} of {ranks.length}</small>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>🎯</span>
              <span className="stat-label">CLARITY SCORE</span>
            </div>
            <strong>{clarityScore}%</strong>
            <small>Your clarification progress.</small>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>💎</span>
              <span className="stat-label">TROPHIES UNLOCKED</span>
            </div>
            <strong>{unlockedBadges.length}/{badgeDefinitions.length}</strong>
            <small>Collect all ten trophies.</small>
          </div>
        </section>

        <section className="panel xp-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">LEVEL PROGRESSION</p>
              <h2>Your XP Journey</h2>
            </div>

            <span className="level-pill">
              {currentRank.icon} {currentRank.name}
            </span>
          </div>

          <div className="xp-details">
            <span>{data.xp} XP earned</span>
            <span>
              {nextRank
                ? `${nextRank.xp - data.xp} XP to ${nextRank.name}`
                : "Maximum rank achieved!"}
            </span>
          </div>

          <div className="xp-track">
            <div
              className="xp-fill"
              style={{ width: `${progressToNext}%` }}
            ></div>
          </div>

          <div className="rank-road">
            {ranks.map((rank, index) => (
              <div
                className={`rank-stop ${
                  index <= currentRankIndex ? "rank-reached" : ""
                }`}
                key={rank.name}
              >
                <span>{rank.icon}</span>
                <small>{rank.name}</small>
                <small>{rank.xp} XP</small>
              </div>
            ))}
          </div>
        </section>

        <section className="panel quests-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">COMPLETE MISSIONS</p>
              <h2>Clarification Quests</h2>
              <p className="section-description">
                Complete these missions to earn XP and unlock rewards.
              </p>
            </div>

            <span className="quest-count">
              {quests.filter((q) =>
                q.target ? q.progress >= q.target : q.completed
              ).length} / {quests.length} completed
            </span>
          </div>

          <div className="quests-grid">
            {quests.map((quest) => {
              const completed = quest.target
                ? quest.progress >= quest.target
                : quest.completed;

              return (
                <div
                  className={`quest-card ${completed ? "quest-complete" : ""}`}
                  key={quest.id}
                >
                  <div className="quest-icon">{quest.icon}</div>

                  <div className="quest-content">
                    <div className="quest-title-row">
                      <h3>{quest.title}</h3>
                      <span className="quest-reward">{quest.reward}</span>
                    </div>

                    <p>{quest.description}</p>

                    {quest.target && (
                      <div className="quest-progress">
                        <div className="mini-track">
                          <div
                            className="mini-fill"
                            style={{
                              width: `${(quest.progress / quest.target) * 100}%`,
                            }}
                          ></div>
                        </div>
                        <small>{quest.progress}/{quest.target}</small>
                      </div>
                    )}
                  </div>

                  <button
                    className={`quest-btn ${completed ? "completed-btn" : ""}`}
                    onClick={quest.action}
                    disabled={completed}
                  >
                    {completed ? "✓ Done" : "Complete"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="panel trophy-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">YOUR COLLECTION</p>
              <h2>Trophy Room</h2>
              <p className="section-description">
                Every trophy tells a story of progress.
              </p>
            </div>

            <span className="quest-count">
              {unlockedBadges.length} trophies collected
            </span>
          </div>

          <div className="trophy-grid">
            {badgeDefinitions.map((badge) => {
              const unlocked = badge.condition(data.stats);
              const progress = badge.progress(data.stats);

              return (
                <button
                  className={`trophy-card ${
                    unlocked ? "trophy-unlocked" : "trophy-locked"
                  }`}
                  key={badge.id}
                  onClick={() => setSelectedBadge(badge)}
                >
                  <span className="trophy-icon">
                    {unlocked ? badge.icon : "🔒"}
                  </span>
                  <strong>{badge.name}</strong>
                  <small>
                    {unlocked ? "UNLOCKED" : `${progress}/${badge.target} progress`}
                  </small>
                  <span className="trophy-view">
                    {unlocked ? "View trophy ↗" : "View progress ↗"}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="panel milestones-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">THE ROAD AHEAD</p>
              <h2>Rank Milestones</h2>
            </div>
          </div>

          <div className="milestone-list">
            {ranks.map((rank) => {
              const reached = data.xp >= rank.xp;

              return (
                <div
                  className={`milestone-row ${
                    reached ? "milestone-reached" : ""
                  }`}
                  key={rank.name}
                >
                  <span className="milestone-icon">{rank.icon}</span>
                  <div className="milestone-info">
                    <strong>{rank.name}</strong>
                    <small>{rank.xp} XP required</small>
                  </div>
                  <span className="milestone-status">
                    {reached ? "✓ UNLOCKED" : "LOCKED"}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <footer className="footer">
          <span>✦ CLARIGO</span>
          <p>Think clearly. Build confidently. Make it happen.</p>
        </footer>
      </main>

      {notice && <div className="toast">{notice}</div>}

      {selectedBadge && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedBadge(null)}
        >
          <div className="badge-modal" onClick={(e) => e.stopPropagation()}>
            <button
              className="modal-close"
              onClick={() => setSelectedBadge(null)}
            >
              ×
            </button>

            <span className="modal-trophy">
              {selectedBadge.condition(data.stats)
                ? selectedBadge.icon
                : "🔒"}
            </span>

            <p className="eyebrow">TROPHY DETAILS</p>
            <h2>{selectedBadge.name}</h2>
            <p>{selectedBadge.description}</p>

            <div className="modal-progress">
              <div className="mini-track">
                <div
                  className="mini-fill"
                  style={{
                    width: `${
                      (selectedBadge.progress(data.stats) /
                        selectedBadge.target) *
                      100
                    }%`,
                  }}
                ></div>
              </div>
              <small>
                {selectedBadge.progress(data.stats)}/{selectedBadge.target} completed
              </small>
            </div>

            <strong className="modal-status">
              {selectedBadge.condition(data.stats)
                ? "🏆 TROPHY UNLOCKED"
                : "🔒 KEEP GOING"}
            </strong>
          </div>
        </div>
      )}

      {celebration && (
        <div
          className="celebration-backdrop"
          onClick={() => setCelebration(null)}
        >
          <div
            className="celebration-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="celebration-sparkles">✦ ✧ ✦</div>
            <span className="celebration-icon">{celebration.icon}</span>
            <p className="eyebrow">
              {celebration.type === "badge" ? "NEW TROPHY" : "RANK UP"}
            </p>
            <h2>{celebration.title}</h2>
            <p>{celebration.message}</p>
            <button
              className="celebration-btn"
              onClick={() => setCelebration(null)}
            >
              AWESOME!
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
