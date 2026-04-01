import base64
from flask import Flask, render_template, request, jsonify

from transcript import extract_video_id, get_transcript
from ai_quotes import extract_quotes
from image_generator import generate_carousel

app = Flask(__name__)


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/generate", methods=["POST"])
def generate():
    data = request.get_json()

    url = data.get("url", "").strip()
    if not url:
        return jsonify({"error": "YouTube URL is required"}), 400

    num_quotes = data.get("num_quotes", 5)
    if not (3 <= num_quotes <= 9):
        return jsonify({"error": "Number of slides must be between 3 and 9"}), 400

    format_type = data.get("format", "tiktok")
    if format_type not in ("tiktok", "instagram"):
        return jsonify({"error": "Format must be 'tiktok' or 'instagram'"}), 400

    # Extract video ID
    try:
        video_id = extract_video_id(url)
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    # Fetch transcript
    try:
        transcript = get_transcript(video_id)
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    # Extract quotes with AI
    try:
        result = extract_quotes(transcript, num_quotes)
    except Exception as e:
        return jsonify({"error": f"AI processing failed: {e}"}), 500

    title = result.get("title", "Podcast")
    quotes = result.get("quotes", [])

    if not quotes:
        return jsonify({"error": "No quotes could be extracted"}), 500

    # Generate carousel images
    try:
        slides = generate_carousel(title, quotes, format_type)
    except Exception as e:
        return jsonify({"error": f"Image generation failed: {e}"}), 500

    # Convert to base64
    slides_b64 = [
        f"data:image/png;base64,{base64.b64encode(s).decode()}"
        for s in slides
    ]

    return jsonify({"title": title, "slides": slides_b64})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
