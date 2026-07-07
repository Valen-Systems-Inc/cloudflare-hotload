const status = document.querySelector("#status");

if (status) {
  status.textContent = "Frontend bundle loaded from a hotload release.";
}

export function boot() {
  return {
    name: "frontend-demo",
    loadedAt: new Date().toISOString()
  };
}
