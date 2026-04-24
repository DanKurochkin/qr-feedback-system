const params = new URLSearchParams(window.location.search);
const clientId = params.get("client") || "demo-cafe";

const state = {
  client: null,
  rating: null,
  positiveThreshold: 4
};

const els = {
  root: document.documentElement,
  form: document.getElementById("feedback-form"),
  clientId: document.getElementById("client-id"),
  logo: document.getElementById("logo"),
  badge: document.getElementById("badge"),
  title: document.getElementById("title"),
  subtitle: document.getElementById("subtitle"),
  ratingLabel: document.getElementById("rating-label"),
  ratingInput: document.getElementById("rating"),
  ratingHelper: document.getElementById("rating-helper"),
  stars: document.querySelectorAll(".star"),
  positivePanel: document.getElementById("positive-panel"),
  positiveTitle: document.getElementById("positive-title"),
  positiveText: document.getElementById("positive-text"),
  googleReviewButton: document.getElementById("google-review-button"),
  noThanksButton: document.getElementById("no-thanks-button"),
  negativePanel: document.getElementById("negative-panel"),
  negativeTitle: document.getElementById("negative-title"),
  negativeText: document.getElementById("negative-text"),
  categoryLabel: document.getElementById("category-label"),
  issueLabel: document.getElementById("issue-label"),
  messageLabel: document.getElementById("message-label"),
  message: document.getElementById("message"),
  nameLabel: document.getElementById("name-label"),
  contactLabel: document.getElementById("contact-label"),
  nameOptional: document.getElementById("name-optional"),
  contactOptional: document.getElementById("contact-optional"),
  submitButton: document.getElementById("submit-button"),
  statusMessage: document.getElementById("status-message"),
  footer: document.getElementById("footer"),
  chips: document.querySelectorAll(".chip"),
  issue: document.getElementById("issue")
};

els.clientId.value = clientId;

function setStatus(message, type = "") {
  els.statusMessage.textContent = message || "";
  els.statusMessage.className = `status-message ${type}`.trim();
}

function setText(element, value) {
  if (element && value) element.textContent = value;
}

function applyClientData(client) {
  state.client = client;
  state.positiveThreshold = client.positiveThreshold || 4;

  if (client.brandColor) {
    els.root.style.setProperty("--brand", client.brandColor);
  }

  if (client.accentColor) {
    els.root.style.setProperty("--accent", client.accentColor);
    els.root.style.setProperty("--accent-soft", `${client.accentColor}1f`);
  }

  if (client.logoUrl) {
    els.logo.src = client.logoUrl;
    els.logo.classList.remove("hidden");
  }

  const t = client.texts || {};

  setText(els.badge, t.badge);
  setText(els.title, t.title);
  setText(els.subtitle, t.subtitle);
  setText(els.ratingLabel, t.ratingLabel);
  setText(els.positiveTitle, t.positiveTitle);
  setText(els.positiveText, t.positiveText);
  setText(els.googleReviewButton, t.positiveButton);
  setText(els.negativeTitle, t.negativeTitle);
  setText(els.negativeText, t.negativeText);
  setText(els.categoryLabel, t.categoryLabel);
  setText(els.issueLabel, t.issueLabel);
  setText(els.messageLabel, t.messageLabel);
  setText(els.nameLabel, t.nameLabel);
  setText(els.contactLabel, t.contactLabel);
  setText(els.nameOptional, t.optional);
  setText(els.contactOptional, t.optional);
  setText(els.submitButton, t.submitButton);
  setText(els.footer, t.footer);

  if (t.messagePlaceholder) {
    els.message.placeholder = t.messagePlaceholder;
  }

  if (client.googleReviewUrl) {
    els.googleReviewButton.href = client.googleReviewUrl;
  } else {
    els.googleReviewButton.classList.add("hidden");
  }

  document.title = `${client.businessName} Feedback`;
}

async function loadClient() {
  try {
    const response = await fetch(`/api/client/${clientId}`);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Client could not be loaded.");
    }

    applyClientData(data.client);
  } catch (error) {
    setStatus(error.message || "Client could not be loaded.", "error");
  }
}

function selectRating(rating) {
  state.rating = Number(rating);
  els.ratingInput.value = String(rating);

  els.stars.forEach((star) => {
    const starRating = Number(star.dataset.rating);
    star.classList.toggle("active", starRating <= state.rating);
  });

  setStatus("");

  if (state.rating >= state.positiveThreshold) {
    els.ratingHelper.textContent = `${state.rating}/5 — thank you!`;
    els.positivePanel.classList.remove("hidden");
    els.negativePanel.classList.add("hidden");
  } else {
    els.ratingHelper.textContent = `${state.rating}/5 — please tell us what happened.`;
    els.positivePanel.classList.add("hidden");
    els.negativePanel.classList.remove("hidden");
  }
}

els.stars.forEach((star) => {
  star.addEventListener("click", () => {
    selectRating(star.dataset.rating);
  });
});

els.chips.forEach((chip) => {
  chip.addEventListener("click", () => {
    els.chips.forEach((item) => item.classList.remove("active"));
    chip.classList.add("active");
    els.issue.value = chip.dataset.issue;
  });
});

els.noThanksButton.addEventListener("click", () => {
  setStatus("Thank you for your feedback.", "success");
});

els.form.addEventListener("submit", async (event) => {
  event.preventDefault();
  setStatus("");

  if (!state.rating) {
    setStatus("Please choose a rating first.", "error");
    return;
  }

  if (state.rating >= state.positiveThreshold) {
    if (state.client?.googleReviewUrl) {
      window.open(state.client.googleReviewUrl, "_blank", "noopener");
    }
    return;
  }

  const formData = new FormData(els.form);

  const payload = {
    clientId: formData.get("clientId"),
    rating: formData.get("rating"),
    category: formData.get("category"),
    issue: formData.get("issue"),
    message: formData.get("message"),
    name: formData.get("name"),
    contact: formData.get("contact")
  };

  if (!payload.message || payload.message.trim().length < 3) {
    setStatus("Please write a short message.", "error");
    return;
  }

  els.submitButton.disabled = true;
  const originalButtonText = els.submitButton.textContent;
  els.submitButton.textContent = "Sending...";

  try {
    const response = await fetch("/api/feedback", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Something went wrong.");
    }

    els.form.reset();
    els.stars.forEach((star) => star.classList.remove("active"));
    els.chips.forEach((chip) => chip.classList.remove("active"));
    els.positivePanel.classList.add("hidden");
    els.negativePanel.classList.add("hidden");
    els.ratingHelper.textContent = "";
    state.rating = null;
    els.ratingInput.value = "";
    els.issue.value = "";

    setStatus(state.client?.texts?.successPrivate || "Thank you. Your feedback was sent privately to the manager.", "success");
  } catch (error) {
    setStatus(error.message || "Could not send feedback. Please try again.", "error");
  } finally {
    els.submitButton.disabled = false;
    els.submitButton.textContent = originalButtonText;
  }
});

loadClient();