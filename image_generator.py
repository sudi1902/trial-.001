from io import BytesIO
from PIL import Image, ImageDraw, ImageFont

FONT_PATH = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_PATH_REGULAR = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

GRADIENTS = [
    ((40, 20, 80), (20, 60, 120)),    # purple to blue
    ((20, 60, 60), (10, 100, 80)),     # teal to green
    ((80, 20, 40), (120, 40, 80)),     # burgundy to magenta
    ((20, 40, 80), (60, 20, 100)),     # navy to violet
    ((60, 40, 20), (100, 60, 30)),     # brown to amber
    ((30, 30, 60), (60, 30, 90)),      # indigo to purple
    ((20, 50, 50), (40, 80, 100)),     # dark cyan to steel
    ((50, 20, 60), (90, 30, 50)),      # plum to rose
]

SIZES = {
    "tiktok": (1080, 1920),
    "instagram": (1080, 1080),
}


def _lerp_color(c1, c2, t):
    return tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))


def _draw_gradient(draw, width, height, color1, color2):
    for y in range(height):
        color = _lerp_color(color1, color2, y / height)
        draw.line([(0, y), (width, y)], fill=color)


def _wrap_text(draw, text, font, max_width):
    """Word-wrap text to fit within max_width. Returns list of lines."""
    words = text.split()
    lines = []
    current_line = ""

    for word in words:
        test_line = f"{current_line} {word}".strip()
        bbox = draw.textbbox((0, 0), test_line, font=font)
        if bbox[2] - bbox[0] <= max_width:
            current_line = test_line
        else:
            if current_line:
                lines.append(current_line)
            current_line = word
    if current_line:
        lines.append(current_line)

    return lines


def _draw_centered_text(draw, lines, font, y_start, width, fill="white"):
    """Draw lines of text centered horizontally."""
    line_height = font.size + 10
    for i, line in enumerate(lines):
        bbox = draw.textbbox((0, 0), line, font=font)
        text_width = bbox[2] - bbox[0]
        x = (width - text_width) // 2
        y = y_start + i * line_height
        draw.text((x, y), line, font=font, fill=fill)
    return y_start + len(lines) * line_height


def _create_slide(quote, slide_num, total, title, size, colors):
    width, height = size
    img = Image.new("RGB", (width, height))
    draw = ImageDraw.Draw(img)

    # Draw gradient background
    _draw_gradient(draw, width, height, colors[0], colors[1])

    # Load fonts — try multiple sizes for quote text to fit
    margin = 80
    max_text_width = width - margin * 2

    try:
        font_small = ImageFont.truetype(FONT_PATH_REGULAR, 24)
        font_counter = ImageFont.truetype(FONT_PATH, 28)
    except OSError:
        font_small = ImageFont.load_default()
        font_counter = ImageFont.load_default()

    # Try decreasing font sizes until text fits vertically
    available_height = height - 280  # room for title, counter, margins
    for font_size in [48, 42, 36, 30, 26]:
        try:
            font_quote = ImageFont.truetype(FONT_PATH, font_size)
        except OSError:
            font_quote = ImageFont.load_default()
            break
        lines = _wrap_text(draw, f'"{quote}"', font_quote, max_text_width)
        line_height = font_size + 10
        text_block_height = len(lines) * line_height
        if text_block_height <= available_height:
            break

    # Draw slide counter (top right)
    counter_text = f"{slide_num}/{total}"
    counter_bbox = draw.textbbox((0, 0), counter_text, font=font_counter)
    draw.text(
        (width - margin - (counter_bbox[2] - counter_bbox[0]), 50),
        counter_text,
        font=font_counter,
        fill=(255, 255, 255, 200),
    )

    # Draw quote text (centered vertically)
    lines = _wrap_text(draw, f'"{quote}"', font_quote, max_text_width)
    line_height = font_size + 10
    text_block_height = len(lines) * line_height
    y_start = (height - text_block_height) // 2
    _draw_centered_text(draw, lines, font_quote, y_start, width)

    # Draw podcast title (bottom center)
    title_display = title if len(title) <= 50 else title[:47] + "..."
    title_lines = _wrap_text(draw, title_display, font_small, max_text_width)
    title_y = height - 80
    _draw_centered_text(draw, title_lines, font_small, title_y, width, fill=(200, 200, 200))

    return img


def generate_carousel(title, quotes, format="tiktok"):
    """Generate carousel slide images. Returns list of PNG bytes."""
    size = SIZES.get(format, SIZES["tiktok"])
    total = len(quotes)
    slides = []

    for i, quote in enumerate(quotes):
        colors = GRADIENTS[i % len(GRADIENTS)]
        img = _create_slide(quote, i + 1, total, title, size, colors)

        buf = BytesIO()
        img.save(buf, format="PNG", optimize=True)
        slides.append(buf.getvalue())

    return slides
