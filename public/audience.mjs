function element(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text ?? "";
  return el;
}

function button(label, click) {
  const el = element("button", label);
  el.type = "button";
  el.onclick = click;
  return el;
}

async function request(path, body) {
  const response = await fetch(`/api/audience/${path}`, body ? {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
  } : {});
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Audience unavailable.");
  return data;
}

function mount(root, control) {
  root.innerHTML = `
    ${control ? '<label>Audience station <select></select></label>' : ''}
    <p role="status"></p><small role="alert"></small>
    <div data-content hidden>
      <h3>Audience pick</h3>
      <div data-poll></div>
      ${control ? `<form>
        <fieldset><legend>Choose 2–8 prepared episodes</legend><div data-options></div></fieldset>
        <label>Seconds <input name="seconds" type="number" min="1" max="86400" value="60" required></label>
        <button>Open poll</button>
      </form>` : ''}
      <h3>Station chat</h3>
      ${control ? '' : `<form>
        <input name="name" placeholder="Guest" aria-label="Display name" maxlength="32">
        <input name="text" placeholder="Send a message…" aria-label="Message" maxlength="240" required>
        <button>Send for review</button>
      </form>`}
      <div data-messages></div>
    </div>`;
  const find = selector => root.querySelector(selector);
  const station = find("select");
  const form = find("form");
  const content = find("[data-content]");
  const status = find('[role="status"]');
  const warning = find('[role="alert"]');
  const messages = find("[data-messages]");
  const pollBox = find("[data-poll]");
  const choices = find("[data-options]");
  messages.style.cssText = "max-height:22rem;overflow:auto;overflow-wrap:anywhere";
  let stationId, revision = 0, timer, previous = {};

  async function submit(action, fields, success = "") {
    const target = stationId;
    try {
      await request(action, { stationId, ...fields });
      if (stationId !== target) return;
      if (action === "chat") form.elements.text.value = "";
      status.textContent = success;
    } catch (err) {
      if (stationId !== target) return;
      status.textContent = err.message;
    }
    refresh();
  }

  form.onsubmit = event => {
    event.preventDefault();
    const fields = new FormData(form);
    if (control) submit("poll", { episodeIds: fields.getAll("episode"), seconds: Number(fields.get("seconds")) });
    else submit("chat", Object.fromEntries(fields), "Sent for review.");
  };

  function renderPoll(poll) {
    const open = poll?.status === "open";
    const failed = poll?.status === "failed";
    if (control) form.hidden = open || failed;
    pollBox.replaceChildren();
    if (!poll) return pollBox.append("No poll yet.");
    const winner = poll.options.find(o => o.id === poll.winner);
    const label = open ? "Vote for the next episode" : failed ? "Voting closed · scheduling failed" :
      poll.status === "cancelled" ? "Poll cancelled" : winner ? `Winner: ${winner.title}` : "Closed without votes";
    pollBox.append(element("strong", label), element("small"));
    const pollId = poll.id;
    for (const option of poll.options) {
      const row = element("div");
      const text = `${option.title} · ${option.count}${option.id === poll.choice ? " · Your vote" : ""}`;
      row.append(!control && open && !poll.choice ? button(text, () => submit("vote", { pollId, episodeId: option.id }, "Vote recorded.")) : text);
      pollBox.append(row);
    }
    if (control && (open || failed)) pollBox.append(
      button(open ? "Close & schedule" : "Retry scheduling", () => submit("close", { pollId })),
      button("Cancel poll", () => submit("cancel", { pollId }))
    );
  }

  function renderMessages(list) {
    messages.replaceChildren();
    if (!list.length) messages.append(element("p", "No messages yet."));
    for (const message of [...list].reverse().sort((a,b) => Number(a.approved) - Number(b.approved))) {
      const row = element("p");
      row.append(element("strong", message.name), `: ${message.text} `);
      if (control) {
        const moderate = decision => submit("moderate", { messageId: message.id, decision });
        if (!message.approved) row.append(button("Approve", () => moderate("approve")));
        row.append(button(message.approved ? "Remove" : "Reject", () => moderate("remove")));
      }
      messages.append(row);
    }
  }

  async function refresh() {
    clearTimeout(timer);
    const current = ++revision;
    const path = control ? "control" : "state";
    try {
      const data = await request(path + (stationId ? `?stationId=${encodeURIComponent(stationId)}` : ""));
      if (revision !== current) return;
      warning.textContent = "";
      stationId = data.stationId;
      content.hidden = !stationId;
      const changed = key => JSON.stringify(previous[key]) !== JSON.stringify(data[key]);
      if (control && changed("stations")) {
        station.replaceChildren(...data.stations.map(s => new Option(s.name, s.id)));
        station.value = stationId;
      }
      if (control && changed("episodes")) {
        choices.replaceChildren(...data.episodes.map(episode => {
          const row = element("label");
          row.style.display = "block";
          const box = element("input");
          Object.assign(box, { type: "checkbox", name: "episode", value: episode.id });
          row.append(box, " " + episode.title);
          return row;
        }));
      }
      if (stationId) {
        if (changed("poll")) renderPoll(data.poll);
        if (data.poll?.status === "open") pollBox.querySelector("small").textContent = ` · ${Math.ceil((data.poll.expiresAt - data.now)/1000)}s left`;
        if (changed("messages")) renderMessages(data.messages);
      }
      previous = data;
    } catch (err) {
      if (revision === current) warning.textContent = err.message;
    } finally {
      if (revision === current && root.isConnected) timer = setTimeout(refresh, 2000);
    }
  }

  function tune(id) {
    if (id === stationId) return;
    stationId = id;
    status.textContent = "";
    content.hidden = true;
    previous = {};
    if (!control) form.elements.text.value = "";
    refresh();
  }
  if (control) station.onchange = () => tune(station.value);
  else window.addEventListener("tune", ({ detail }) => tune(detail.station?.id ?? detail.station));
  refresh();
}

const audience = document.querySelector("#audience");
const moderator = document.querySelector("#moderator");
if (audience) mount(audience, false);
if (moderator) mount(moderator, true);
