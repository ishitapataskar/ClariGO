import express from "express";
import { analyzeRequirements, generateWebsitePreview } from "../services/aiService.js";
import { generateQuestions } from "../services/questionService.js";
import { applyAnswers, addInsights } from "../services/answerService.js";
import { generateBrief } from "../services/briefService.js";

const router = express.Router();

const isAnalysis = (a) =>
  a &&
  typeof a.originalRequest === "string" &&
  ["confirmed", "unclear", "missing"].every(
    (k) =>
      Array.isArray(a[k]) &&
      a[k].every((i) => i && typeof i.text === "string")
  );

router.post("/analyze", async (req, res) => {
  try {
    const { request } = req.body || {};

    if (typeof request !== "string" || !request.trim()) {
      return res.status(400).json({
        error: "Please enter project requirements",
      });
    }

    if (request.length > 5000) {
      return res.status(400).json({
        error: "Please keep the request under 5000 characters",
      });
    }

    const result = await analyzeRequirements(request.trim());
    result.questions = generateQuestions(result);

    res.json(addInsights(result));
  } catch (error) {
    console.error("Analysis error:", error);
    res.status(500).json({
      error: "Could not analyze the project request.",
    });
  }
});

router.post("/answers", (req, res) => {
  try {
    const { analysis, answers } = req.body || {};

    if (
      !isAnalysis(analysis) ||
      !Array.isArray(analysis.questions) ||
      !answers ||
      typeof answers !== "object"
    ) {
      return res.status(400).json({
        error: "analysis and answers are required",
      });
    }

    res.json(applyAnswers(analysis, answers));
  } catch (error) {
    console.error("Answer processing error:", error);
    res.status(500).json({
      error: "Could not process the answers.",
    });
  }
});

router.post("/brief", (req, res) => {
  try {
    if (!isAnalysis(req.body)) {
      return res.status(400).json({
        error: "Valid analysis data is required",
      });
    }

    res.json({
      brief: generateBrief(req.body),
    });
  } catch (error) {
    console.error("Brief generation error:", error);
    res.status(500).json({
      error: "Could not generate the project brief.",
    });
  }
});

// NEW: Generate a project-specific website preview using AI.
router.post("/generate-preview", async (req, res) => {
  try {
    const { analysis } = req.body || {};

    if (!isAnalysis(analysis)) {
      return res.status(400).json({
        error: "Valid project analysis is required to generate a preview.",
      });
    }

    const preview = await generateWebsitePreview(analysis);

    res.json({
      source: "ai",
      preview,
    });
  } catch (error) {
    console.error("Website preview generation error:", error);

    res.status(error.statusCode || 500).json({
      error:
        error.statusCode === 503
          ? error.message
          : "AI could not generate the website preview. Please try again.",
    });
  }
});

export default router;