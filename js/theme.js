// Theme Toggle & Global Logout Handler (Owned by Partner 3: Imomdod)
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

const logoutBtn = document.getElementById("logout-btn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", async () => {
    logoutBtn.disabled = true;
    logoutBtn.textContent = "Logging out...";

    try {
      await fetch("./api/auth.php?action=logout", {
        method: "POST",
        credentials: "same-origin"
      });
    } catch (error) {
      console.error("Logout request failed.", error);
    } finally {
      window.location.href = "login.php";
    }
  });
}
