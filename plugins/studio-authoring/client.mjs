export default function registerPlugin(api) {
  api.registerPanel({
    id: "studio-authoring",
    title: "Authoring",
    location: "stage",
    mount() {},
  });
  api.on("onPromptBuild", (sections) => {
    sections.push("Client authoring is live: users can place, drag, and inspect cast directly on the canvas.");
  });
}
