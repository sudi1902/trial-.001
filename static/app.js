const form = document.getElementById("generator-form");
const generateBtn = document.getElementById("generate-btn");
const loading = document.getElementById("loading");
const errorDiv = document.getElementById("error");
const errorMessage = document.getElementById("error-message");
const results = document.getElementById("results");
const podcastTitle = document.getElementById("podcast-title");
const slidesGrid = document.getElementById("slides-grid");
const downloadAllBtn = document.getElementById("download-all");

let currentSlides = [];
let selectedFormat = "tiktok";

// Format toggle
document.querySelectorAll(".toggle").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".toggle").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedFormat = btn.dataset.value;
  });
});

// Form submit
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const url = document.getElementById("url").value.trim();
  const numQuotes = parseInt(document.getElementById("num-quotes").value);

  if (!url) return;

  // Show loading
  loading.classList.remove("hidden");
  errorDiv.classList.add("hidden");
  results.classList.add("hidden");
  generateBtn.disabled = true;
  generateBtn.textContent = "Generating...";

  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, num_quotes: numQuotes, format: selectedFormat }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Something went wrong");
    }

    currentSlides = data.slides;
    podcastTitle.textContent = data.title;

    // Render slides
    slidesGrid.innerHTML = "";
    data.slides.forEach((dataUri, i) => {
      const card = document.createElement("div");
      card.className = "slide-card";
      card.innerHTML = `
        <img src="${dataUri}" alt="Slide ${i + 1}">
        <div class="slide-actions">
          <a href="#" onclick="downloadImage('${dataUri}', 'slide_${i + 1}.png'); return false;">
            Download Slide ${i + 1}
          </a>
        </div>
      `;
      slidesGrid.appendChild(card);
    });

    results.classList.remove("hidden");
  } catch (err) {
    errorMessage.textContent = err.message;
    errorDiv.classList.remove("hidden");
  } finally {
    loading.classList.add("hidden");
    generateBtn.disabled = false;
    generateBtn.textContent = "Generate Carousel";
  }
});

// Download helpers
function downloadImage(dataUri, filename) {
  const a = document.createElement("a");
  a.href = dataUri;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

downloadAllBtn.addEventListener("click", () => {
  currentSlides.forEach((dataUri, i) => {
    setTimeout(() => downloadImage(dataUri, `slide_${i + 1}.png`), i * 200);
  });
});
