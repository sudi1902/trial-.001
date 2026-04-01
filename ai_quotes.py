import json
import os
import re

import anthropic


def extract_quotes(transcript: str, num_quotes: int = 5) -> dict:
    """Use Claude to extract key quotes from a podcast transcript.

    Returns: {"title": str, "quotes": [str, ...]}
    """
    client = anthropic.Anthropic()

    prompt = f"""Analyze this podcast transcript and extract exactly {num_quotes} of the most impactful, shareable, self-contained quotes or insights.

Rules:
- Each quote should be 1-3 sentences
- Quotes should be powerful standalone — they must make sense without context
- Clean up filler words, stutters, and false starts
- Identify the podcast title or main topic from the transcript

Return ONLY valid JSON in this exact format:
{{"title": "Podcast Title or Topic", "quotes": ["quote 1", "quote 2", ...]}}

Transcript:
{transcript}"""

    message = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=2000,
        messages=[{"role": "user", "content": prompt}],
    )

    response_text = message.content[0].text

    # Try parsing JSON directly
    try:
        return json.loads(response_text)
    except json.JSONDecodeError:
        pass

    # Try extracting JSON from markdown code block
    match = re.search(r'```(?:json)?\s*(\{.*?\})\s*```', response_text, re.DOTALL)
    if match:
        return json.loads(match.group(1))

    # Try finding any JSON object in the response
    match = re.search(r'\{[^{}]*"title"[^{}]*"quotes"[^{}]*\[.*?\].*?\}', response_text, re.DOTALL)
    if match:
        return json.loads(match.group(0))

    raise ValueError("Could not parse AI response as JSON")
