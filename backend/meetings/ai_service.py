"""
AI Service for DevMeet - Meeting Intelligence using Groq
Handles transcript summarization, action item extraction, and technical decision tracking.
"""

import re
import os
import json


GROQ_MODEL = "llama-3.3-70b-versatile"


def generate_summary(transcript_entries: list[dict]) -> dict:
    """
    Given a list of transcript entries [{speaker, text, timestamp}],
    generate a structured summary with key points, action items, and technical decisions.

    Uses Groq (llama-3.3-70b-versatile) if GROQ_API_KEY is set,
    else falls back to a local heuristic extraction.
    """
    if not transcript_entries:
        return _empty_result()

    full_text = "\n".join(
        f"{e.get('speaker', 'Unknown')}: {e.get('text', '')}"
        for e in transcript_entries
    )

    api_key = os.environ.get("GROQ_API_KEY", "")
    if api_key:
        try:
            return _groq_summary(full_text, api_key)
        except Exception as exc:
            print(f"[AI] Groq call failed ({exc}), falling back to heuristic.")

    return _heuristic_summary(full_text, transcript_entries)


# ── Groq path ─────────────────────────────────────────────────────────────────

def _groq_summary(text: str, api_key: str) -> dict:
    from groq import Groq

    client = Groq(api_key=api_key)

    prompt = f"""You are a meeting intelligence assistant for DevMeet, a developer collaboration platform.
Analyze the following meeting transcript and return a JSON response.

Transcript:
{text}

Return ONLY valid JSON (no markdown, no explanation) with this exact structure:
{{
  "summary": "2-4 sentence high-level summary of what was discussed",
  "key_points": ["concise point 1", "concise point 2", "concise point 3"],
  "action_items": [
    {{"title": "short action title", "description": "what needs to be done", "assigned_to": "person name or Unknown"}}
  ],
  "technical_decisions": [
    {{"title": "short decision title", "description": "what was decided", "rationale": "why this decision was made"}}
  ]
}}"""

    response = client.chat.completions.create(
        model=GROQ_MODEL,
        messages=[{"role": "user", "content": prompt}],
        temperature=0.3,
        max_tokens=1500,
    )

    raw = response.choices[0].message.content.strip()

    # Strip markdown code fences if present
    if raw.startswith("```"):
        raw = re.sub(r"^```(?:json)?\n?", "", raw)
        raw = re.sub(r"\n?```$", "", raw)

    return json.loads(raw)


# ── Heuristic fallback ─────────────────────────────────────────────────────────

ACTION_PATTERNS = [
    r"\b(?:will|should|need to|going to|must|have to|let me|i'll|we'll|you'll)\s+(.+?)(?:\.|$)",
    r"\b(?:action item|todo|task)[:\s]+(.+?)(?:\.|$)",
]

DECISION_PATTERNS = [
    r"\b(?:decided?|agreed?|we('re| are) going to use|let's use|we'll use)\s+(.+?)(?:\.|$)",
    r"\b(?:the decision is|final decision|we decided)\s*[:\-]?\s*(.+?)(?:\.|$)",
]


def _heuristic_summary(full_text: str, entries: list[dict]) -> dict:
    sentences = [s.strip() for s in re.split(r'[.!?]+', full_text) if len(s.strip()) > 15]

    if len(sentences) >= 3:
        summary_parts = [sentences[0], sentences[len(sentences) // 2], sentences[-1]]
    else:
        summary_parts = sentences
    summary = ". ".join(summary_parts) + "." if summary_parts else "Meeting transcript is available."

    key_points = sorted(sentences, key=len, reverse=True)[:5]

    action_items = []
    for line in sentences:
        for pattern in ACTION_PATTERNS:
            if re.search(pattern, line.lower()):
                action_items.append({
                    "title": line[:80],
                    "description": line,
                    "assigned_to": "Unknown",
                })
                break
        if len(action_items) >= 5:
            break

    technical_decisions = []
    for line in sentences:
        for pattern in DECISION_PATTERNS:
            if re.search(pattern, line.lower()):
                technical_decisions.append({
                    "title": line[:80],
                    "description": line,
                    "rationale": "Extracted from meeting discussion.",
                })
                break
        if len(technical_decisions) >= 5:
            break

    return {
        "summary": summary,
        "key_points": key_points[:5],
        "action_items": action_items,
        "technical_decisions": technical_decisions,
    }


def _empty_result() -> dict:
    return {
        "summary": "No transcript available to summarize.",
        "key_points": [],
        "action_items": [],
        "technical_decisions": [],
    }
