(() => {
  "use strict";
  const form = document.getElementById("access-form");
  const code = document.getElementById("access-code");
  const button = document.getElementById("access-submit");
  const status = document.getElementById("access-status");
  const gate = document.getElementById("access");
  const russian = document.documentElement.lang === "ru";

  if (russian) {
    document.getElementById("access-title").textContent = "Эхо-Рубеж";
    document.getElementById("access-info").textContent = "Закрытый тест";
    document.getElementById("access-label").textContent = "Код доступа";
    document.getElementById("access-back").textContent = "На сайт";
    button.textContent = "Войти";
  }

  // Replace the previous offline worker and remove previously cached public bundles.
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" })
      .catch(error => console.warn("Preview cache update:", error));
  }

  async function unlock(password) {
    const response = await fetch("https://echo-frontier-preview-access.ruraldormouse8.chatgpt.site/unlock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: password }),
      cache: "no-store"
    });
    if (response.status === 401) throw new Error("incorrect");
    if (response.status === 429) throw new Error("rate-limit");
    if (!response.ok || !response.headers.get("Content-Type")?.includes("application/javascript")) throw new Error("unavailable");
    return await response.blob();
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    status.textContent = russian ? "Проверка…" : "Checking…";
    try {
      const scriptContent = await unlock(code.value);
      code.value = "";
      gate.hidden = true;
      document.body.classList.remove("locked");

      const url = URL.createObjectURL(new Blob([scriptContent], { type: "text/javascript" }));
      const script = document.createElement("script");
      script.src = url;
      script.onload = () => URL.revokeObjectURL(url);
      script.onerror = () => {
        URL.revokeObjectURL(url);
        script.remove();
        document.body.classList.add("locked");
        gate.hidden = false;
        status.textContent = russian ? "Ошибка запуска. Попробуйте снова." : "Could not start. Try again.";
        button.disabled = false;
      };
      document.body.appendChild(script);
    } catch (error) {
      code.value = "";
      status.textContent = error.message === "incorrect"
        ? (russian ? "Неверный код." : "Incorrect code.")
        : error.message === "rate-limit"
          ? (russian ? "Слишком много попыток. Подождите 15 минут." : "Too many attempts. Wait 15 minutes.")
          : (russian ? "Не удалось загрузить игру. Попробуйте снова." : "Could not load the game. Try again.");
      button.disabled = false;
      code.focus();
    }
  });
})();
