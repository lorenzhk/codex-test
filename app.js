const form = document.getElementById("card-form");
const photoInput = document.getElementById("card-photo");
const preview = document.getElementById("upload-preview");
const collectionEl = document.getElementById("collection");
const emptyState = document.getElementById("empty-state");
const totalCards = document.getElementById("total-cards");
const totalSports = document.getElementById("total-sports");
const totalTeams = document.getElementById("total-teams");
const sportFilter = document.getElementById("sport-filter");
const searchInput = document.getElementById("search");

const STORAGE_KEY = "cardvault-collection";

let cards = loadCards();
let previewUrl = "";

function loadCards() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    console.error("Unable to load saved cards", error);
    return [];
  }
}

function saveCards() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
}

function renderStats() {
  totalCards.textContent = cards.length;
  const sports = new Set(cards.map((card) => card.sport));
  const teams = new Set(cards.map((card) => card.team));
  totalSports.textContent = sports.size;
  totalTeams.textContent = teams.size;
}

function renderFilterOptions() {
  const current = sportFilter.value;
  const sports = Array.from(new Set(cards.map((card) => card.sport))).sort();
  sportFilter.innerHTML = "<option value=\"\">All sports</option>";
  sports.forEach((sport) => {
    const option = document.createElement("option");
    option.value = sport;
    option.textContent = sport;
    sportFilter.appendChild(option);
  });
  sportFilter.value = current || "";
}

function matchesFilter(card) {
  const searchTerm = searchInput.value.trim().toLowerCase();
  const sportValue = sportFilter.value.trim().toLowerCase();
  const matchesSearch =
    !searchTerm ||
    [card.player, card.team, card.sport, card.year, card.notes]
      .join(" ")
      .toLowerCase()
      .includes(searchTerm);
  const matchesSport = !sportValue || card.sport.toLowerCase() === sportValue;
  return matchesSearch && matchesSport;
}

function renderCards() {
  collectionEl.innerHTML = "";
  const filtered = cards.filter(matchesFilter);

  filtered.forEach((card) => {
    const article = document.createElement("article");
    article.className = "card";
    const imageMarkup = card.photo
      ? `<img src="${card.photo}" alt="${card.player} card" />`
      : `<div class="card-placeholder">Photo not available</div>`;
    article.innerHTML = `
      ${imageMarkup}
      <div class="card-content">
        <h3>${card.player}</h3>
        <div class="card-meta">${card.team} · ${card.year}</div>
        <div class="card-tags">
          <span class="tag">${card.sport}</span>
          ${card.favorite ? '<span class="tag">Favorite</span>' : ""}
        </div>
        <div class="card-meta">${card.notes || "No notes yet"}</div>
      </div>
      <div class="card-actions">
        <button class="favorite" data-id="${card.id}">
          ${card.favorite ? "Favorited" : "Add favorite"}
        </button>
        <button class="remove" data-id="${card.id}">Remove</button>
      </div>
    `;
    const favoriteButton = article.querySelector(".favorite");
    if (card.favorite) {
      favoriteButton.classList.add("active");
    }
    const image = article.querySelector("img");
    if (image) {
      image.addEventListener("error", () => {
        image.replaceWith(createMissingImage());
      });
    }
    collectionEl.appendChild(article);
  });

  emptyState.style.display = filtered.length ? "none" : "block";
}

function resetForm() {
  form.reset();
  previewUrl = "";
  preview.innerHTML = "<span>Upload a photo</span><p>Drag & drop or click to select</p>";
}

function createMissingImage() {
  const placeholder = document.createElement("div");
  placeholder.className = "card-placeholder";
  placeholder.textContent = "Photo not available";
  return placeholder;
}

function handlePhotoChange(event) {
  const file = event.target.files[0];
  if (!file) {
    previewUrl = "";
    preview.innerHTML = "<span>Upload a photo</span><p>Drag & drop or click to select</p>";
    return;
  }
  const objectUrl = URL.createObjectURL(file);
  preview.innerHTML = `<img src="${objectUrl}" alt="Preview" />`;
  const previewImage = preview.querySelector("img");
  previewImage.addEventListener("error", () => {
    previewUrl = "";
    preview.innerHTML = "<span>Upload a photo</span><p>Drag & drop or click to select</p>";
    URL.revokeObjectURL(objectUrl);
  });
  const reader = new FileReader();
  reader.onload = () => {
    previewUrl = reader.result;
    if (previewImage) {
      previewImage.src = previewUrl;
    }
    URL.revokeObjectURL(objectUrl);
  };
  reader.onerror = () => {
    previewUrl = "";
    preview.innerHTML = "<span>Upload a photo</span><p>Drag & drop or click to select</p>";
    URL.revokeObjectURL(objectUrl);
  };
  reader.readAsDataURL(file);
}

function addCard(event) {
  event.preventDefault();
  if (!previewUrl) {
    alert("Please upload a card photo.");
    return;
  }

  const card = {
    id: crypto.randomUUID(),
    photo: previewUrl,
    player: document.getElementById("player-name").value.trim(),
    sport: document.getElementById("sport").value.trim(),
    team: document.getElementById("team").value.trim(),
    year: document.getElementById("year").value.trim(),
    notes: document.getElementById("notes").value.trim(),
    favorite: false,
  };

  cards.unshift(card);
  saveCards();
  renderFilterOptions();
  renderStats();
  renderCards();
  resetForm();
}

function updateCard(id, updater) {
  cards = cards.map((card) => (card.id === id ? updater(card) : card));
  saveCards();
  renderStats();
  renderCards();
}

function removeCard(id) {
  cards = cards.filter((card) => card.id !== id);
  saveCards();
  renderFilterOptions();
  renderStats();
  renderCards();
}

collectionEl.addEventListener("click", (event) => {
  const target = event.target;
  if (target.matches(".favorite")) {
    const id = target.dataset.id;
    updateCard(id, (card) => ({ ...card, favorite: !card.favorite }));
  }
  if (target.matches(".remove")) {
    const id = target.dataset.id;
    removeCard(id);
  }
});

photoInput.addEventListener("change", handlePhotoChange);
form.addEventListener("submit", addCard);
searchInput.addEventListener("input", renderCards);
sportFilter.addEventListener("change", renderCards);

renderFilterOptions();
renderStats();
renderCards();
