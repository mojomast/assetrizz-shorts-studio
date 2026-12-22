function element(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text ?? "";
  return el;
}

function node(tag, className, text) {
  const el = element(tag, text);
  el.className = className;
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

const styleId = "audienceBranchStyles";
if (!document.getElementById(styleId)) {
  const style = document.createElement("style");
  style.id = styleId;
  style.textContent = `
    .aud-branch { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; margin: 0 0 12px; padding: 9px 12px; border-radius: 10px; border: 1px solid color-mix(in srgb, var(--lime, #cbfe61) 55%, transparent); background: color-mix(in srgb, var(--lime, #cbfe61) 12%, transparent); color: #f7f7fb }
    .aud-branch strong { color: var(--lime, #cbfe61); font-size: 13px; letter-spacing: .3px }
    .aud-poll-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px }
    .aud-poll-detail { display: block; margin: 2px 0 8px; color: var(--muted, #abb0bd) }
    .aud-option { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin: 4px 0 }
    .aud-option-text { flex: 1 1 190px; min-width: 0 }
    .aud-option button { min-height: 34px; padding: 0 12px; text-align: left }
    #audience [data-poll].aud-decision { display: block }
    #audience [data-poll] .aud-option { display: flex }
  `;
  document.head.append(style);
}

function optionLabel(option) {
  return option.label ?? option.title ?? option.id;
}

function decisionOutcome(poll) {
  if (poll.status === "open") return null;
  if (poll.status === "failed") return "Voting closed · scheduling failed";
  if (poll.status === "cancelled") return "Decision cancelled";
  const find = id => poll.options.find(option => option.id === id);
  const winner = find(poll.winner), effective = find(poll.effective);
  const branchTitle = effective?.title ?? poll.outcome?.episodeTitle ?? effective?.episodeId ?? "";
  if (poll.basis === "fallback") {
    return `Winner: ${optionLabel(winner ?? {})} unavailable · Default: ${optionLabel(effective ?? {})} → ${branchTitle}`;
  }
  if (effective) {
    const prefix = poll.basis === "default" ? "No votes · Default" : poll.basis === "tie" ? "Tie · Ballot order" : "Winner";
    return `${prefix}: ${optionLabel(effective)} → ${branchTitle}`;
  }
  if (winner) return `Winner: ${optionLabel(winner)} · winning branch unavailable — station continues`;
  return "Closed without votes — station continues";
}

function mount(root, control) {
  root.innerHTML = `
    ${control ? '<label>Audience station <select></select></label>' : ''}
    <p role="status"></p><small role="alert"></small>
    <div data-content hidden>
      <div data-branch class="aud-branch" role="status" hidden></div>
      <h3>Audience pick</h3>
      <div data-poll></div>
      ${control ? `<form data-pollform>
        <fieldset><legend>Choose 2–8 prepared episodes</legend><div data-options></div></fieldset>
        <label>Seconds <input name="seconds" type="number" min="1" max="86400" value="60" required></label>
        <button>Open poll</button>
      </form>
      <form data-armform hidden>
        <fieldset><legend>Arm a decision now</legend><select name="decision"></select></fieldset>
        <label>Seconds <input name="seconds" type="number" min="1" max="86400" placeholder="Decision window"></label>
        <button>Arm decision</button>
      </form>` : ''}
      <h3>Station chat</h3>
      ${control ? '' : `<form data-chatform>
        <input name="name" placeholder="Guest" aria-label="Display name" maxlength="32">
        <input name="text" placeholder="Send a message…" aria-label="Message" maxlength="240" required>
        <button>Send for review</button>
      </form>`}
      <div data-messages></div>
    </div>`;
  const find = selector => root.querySelector(selector);
  const station = find("select");
  const pollForm = find("[data-pollform]");
  const armForm = find("[data-armform]");
  const chatForm = find("[data-chatform]");
  const content = find("[data-content]");
  const status = find('[role="status"]');
  const warning = find('[role="alert"]');
  const messages = find("[data-messages]");
  const pollBox = find("[data-poll]");
  const branchBox = find("[data-branch]");
  const choices = find("[data-options]");
  messages.style.cssText = "max-height:22rem;overflow:auto;overflow-wrap:anywhere";
  let stationId, revision = 0, timer, previous = {};

  async function submit(action, fields, success = "") {
    const target = stationId;
    try {
      await request(action, { stationId, ...fields });
      if (stationId !== target) return;
      if (action === "chat" && chatForm) chatForm.elements.text.value = "";
      status.textContent = success;
    } catch (err) {
      if (stationId !== target) return;
      status.textContent = err.message;
    }
    refresh();
  }

  if (pollForm) pollForm.onsubmit = event => {
    event.preventDefault();
    const fields = new FormData(pollForm);
    submit("poll", { episodeIds: fields.getAll("episode"), seconds: Number(fields.get("seconds")) });
  };
  if (armForm) armForm.onsubmit = event => {
    event.preventDefault();
    const fields = new FormData(armForm);
    let chosen;
    try { chosen = JSON.parse(fields.get("decision")); } catch { status.textContent = "Choose a decision to arm."; return; }
    if (!chosen?.episodeId || !chosen?.decisionId) { status.textContent = "Choose a decision to arm."; return; }
    const seconds = fields.get("seconds");
    submit("arm", { episodeId: chosen.episodeId, decisionId: chosen.decisionId, ...(seconds ? { seconds: Number(seconds) } : {}) }, "Decision armed.");
  };
  if (chatForm) chatForm.onsubmit = event => {
    event.preventDefault();
    submit("chat", Object.fromEntries(new FormData(chatForm)), "Sent for review.");
  };

  function renderBranch(branch) {
    if (!branch) {
      branchBox.hidden = true;
      branchBox.replaceChildren();
      return;
    }
    branchBox.hidden = false;
    branchBox.replaceChildren(
      element("strong", `Now airing: ${branch.episodeTitle}`),
      element("small", `${branch.label ? branch.label + " · " : ""}Audience branch · ${Math.max(0, Math.ceil((branch.end - Date.now()) / 1000))}s left`)
    );
  }

  function renderPoll(poll) {
    const open = poll?.status === "open";
    const failed = poll?.status === "failed";
    if (pollForm) pollForm.hidden = open || failed;
    pollBox.replaceChildren();
    pollBox.classList.toggle("aud-decision", poll?.kind === "decision");
    if (!poll) return pollBox.append("No poll yet.");
    if (poll.kind === "decision") {
      const head = node("div", "aud-poll-head");
      const title = node("strong", "", open ? poll.title || "Audience decision" : decisionOutcome(poll));
      const countdown = node("small", "", "");
      countdown.dataset.countdown = "";
      head.append(title, countdown);
      pollBox.append(head);
      if (poll.detail && open) pollBox.append(node("small", "aud-poll-detail", poll.detail));
      for (const option of poll.options) {
        const row = node("div", "aud-option");
        const chosen = option.id === poll.choice;
        const note = option.id === poll.winner && poll.basis === "fallback" ? " · Unavailable" : "";
        row.append(node("span", "aud-option-text", `${optionLabel(option)} · ${option.title ?? option.episodeId} · ${option.count}${chosen ? " · Your vote" : ""}${note}`));
        if (!control && open && !poll.choice) {
          const vote = button("Vote", () => submit("vote", { pollId: poll.id, optionId: option.id }, "Vote recorded."));
          vote.setAttribute("aria-label", `Vote for ${optionLabel(option)}`);
          row.append(vote);
        }
        pollBox.append(row);
      }
      if (control && (open || failed)) pollBox.append(
        button(open ? "Close & air branch" : "Retry branch", () => submit("close", { pollId: poll.id })),
        button("Cancel poll", () => submit("cancel", { pollId: poll.id }))
      );
      return;
    }
    const winner = poll.options.find(o => o.id === poll.winner);
    const label = open ? "Vote for the next episode" : failed ? "Voting closed · scheduling failed" :
      poll.status === "cancelled" ? "Poll cancelled" : winner ? `Winner: ${winner.title}` : "Closed without votes";
    const head = node("div", "aud-poll-head");
    head.append(element("strong", label), node("small", "", ""));
    head.querySelector("small").dataset.countdown = "";
    pollBox.append(head);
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
    for (const message of [...list].reverse().sort((a, b) => Number(a.approved) - Number(b.approved))) {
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

  function updateLive(data) {
    const countdown = pollBox.querySelector("[data-countdown]");
    if (countdown && data.poll?.status === "open") {
      countdown.textContent = ` · ${Math.max(0, Math.ceil((data.poll.expiresAt - Date.now()) / 1000))}s left`;
    }
    if (data.branch) {
      const small = branchBox.querySelector("small");
      const left = Math.max(0, Math.ceil((data.branch.end - Date.now()) / 1000));
      if (small) small.textContent = `${data.branch.label ? data.branch.label + " · " : ""}Audience branch · ${left}s left`;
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
      if (control && changed("decisions") && armForm) {
        const decisions = data.decisions || [];
        armForm.elements.decision.replaceChildren(...decisions.map(decision => new Option(
          `${decision.title} · ${decision.episodeTitle} (${decision.openSeconds}s)`,
          JSON.stringify({ episodeId: decision.episodeId, decisionId: decision.decisionId })
        )));
      }
      if (stationId) {
        if (changed("poll") || changed("decisions")) renderPoll(data.poll);
        if (armForm) armForm.hidden = !(data.decisions || []).length || ["open", "failed"].includes(data.poll?.status);
        if (changed("branch")) renderBranch(data.branch);
        if (changed("messages")) renderMessages(data.messages);
        updateLive(data);
      }
      previous = data;
      window.dispatchEvent(new CustomEvent("audience", { detail: data }));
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
    if (chatForm) chatForm.elements.text.value = "";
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
