# Work-Buddy

Work-Buddy is an **employee feedback + emotional outlet tool** designed to help teams surface workplace issues safely and constructively.

## Product Overview

The app combines:

1. **Stress Room** (gamified stress release)
2. **AI Reflection Chat** (free-form journaling + theme detection)
3. **Anonymous Report Generator** (weekly/monthly team-level manager reports)

The product is explicitly positioned as a feedback and wellbeing tool — not a harassment tool.

## Core Features

### 1) Stress Room (Mini Game)

- Display a simple manager placeholder avatar.
- Let users throw harmless virtual items (paper ball, sticky note, rubber stamp).
- Track:
  - hits per session
  - lifetime hits
  - optional category tags (communication, workload, respect, etc.)
- Optional add-ons:
  - sound/animation feedback
  - daily stress meter

### 2) AI Reflection Chat

Users can submit anonymous free-text reflections (vents, incidents, complaints, ideas).

AI responsibilities:

- sentiment analysis (negative/neutral/constructive)
- topic tagging (communication, empathy, workload, leadership, etc.)
- insight extraction
- professional tone conversion for reporting

### 3) Anonymous Feedback Reports

Periodic reports (weekly/monthly) should include:

1. overall team sentiment/stress level
2. key themes with mention counts
3. polished, paraphrased feedback summaries
4. engagement metrics (stress hits, chat entries, top categories)
5. constructive recommendations

## Privacy & Safety Requirements

- Anonymous by default
- No personal identifiers in reports
- No direct raw quotes (only paraphrased summaries)
- Aggregation threshold before surfacing themes (minimum 5 contributors, and increase based on team size to reduce de-anonymization risk)
- Abuse/harassment moderation layer

## Suggested Implementation Stack

- **Frontend:** React
- **Backend:** Node.js + MongoDB
- **AI Layer:** Google Cloud APIs (Vertex AI for summarization/tone conversion + Natural Language for sentiment/topic tagging, orchestrated in an aggregation pipeline)
