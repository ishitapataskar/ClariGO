
import React from "react";

const ranks = [
  { name: "Requirement Rookie", min: 0, icon: "🌱" },
  { name: "Clarity Seeker", min: 200, icon: "🔍" },
  { name: "Requirement Hunter", min: 400, icon: "⚡" },
  { name: "Scope Guardian", min: 600, icon: "🛡️" },
  { name: "Brief Champion", min: 1000, icon: "👑" },
];

export default function XPCard({ xp }) {
  const currentIndex = ranks.findLastIndex(
    (rank) => xp >= rank.min
  );

  const currentRank = ranks[currentIndex];
  const nextRank = ranks[currentIndex + 1];

  const progress = nextRank
    ? ((xp - currentRank.min) /
        (nextRank.min - currentRank.min)) * 100
    : 100;

  return (
    <section className="xp-card">
      <div className="xp-card-glow pink-glow" />
      <div className="xp-card-glow cyan-glow" />

      <div className="xp-header">
        <div>
          <p className="eyebrow">PLAYER PROGRESSION</p>
          <h2>Your XP Dashboard</h2>
        </div>
        <div className="xp-icon">✦</div>
      </div>

      <div className="xp-main">
        <div className="rank-emblem">
          <div className="rank-orbit orbit-one" />
          <div className="rank-orbit orbit-two" />
          <span>{currentRank.icon}</span>
        </div>

        <div className="xp-details">
          <p className="eyebrow">CURRENT RANK</p>
          <h3>{currentRank.name}</h3>
          <p className="rank-subtitle">
            Your next level is waiting.
          </p>
        </div>
      </div>

      <div className="xp-number">
        <div>
          <span className="xp-value">{xp}</span>
          <span className="xp-label"> XP</span>
        </div>

        <span className="xp-total">
          {nextRank ? `${nextRank.min} XP` : "MAX RANK"}
        </span>
      </div>

      <div className="xp-progress-track">
        <div
          className="xp-progress-fill"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="xp-footer">
        <span>✦ {Math.round(progress)}% completed</span>
        <span>
          {nextRank
            ? `${nextRank.min - xp} XP to next rank`
            : "All ranks unlocked!"}
        </span>
      </div>
    </section>
  );
}
