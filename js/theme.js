const themeToggle = document.getElementById("theme-toggle");

if (themeToggle) {
  const currentTheme = () =>
    document.documentElement.dataset.theme === "dark" ? "dark" : "light";

  const updateThemeButton = () => {
    const darkModeEnabled = currentTheme() === "dark";
    const nextTheme = darkModeEnabled ? "light" : "dark";

    themeToggle.textContent = darkModeEnabled ? "Light mode" : "Dark mode";
    themeToggle.setAttribute("aria-label", `Switch to ${nextTheme} theme`);
    themeToggle.setAttribute("aria-pressed", String(darkModeEnabled));
  };

  themeToggle.addEventListener("click", () => {
    const nextTheme = currentTheme() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = nextTheme;

    try {
      localStorage.setItem("ironpulse-theme", nextTheme);
    } catch (error) {
      console.error("Theme preference could not be saved.", error);
    }

    updateThemeButton();
  });

  updateThemeButton();
}
