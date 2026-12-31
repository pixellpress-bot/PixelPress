// Live updates: Supabase signals that something changed, then the page re-reads it.
// If the live connection is down, it checks every 30 seconds instead.
import { CONFIG, IS_PREVIEW } from "./config.js";

export function startLive(topics, onChange) {
  if (IS_PREVIEW) return;
  let timer = null;
  let last = 0;
  let joined = false;
  let wasJoined = false;
  let wait = 1000;

  // At most one refresh per second, however many signals arrive.
  const changed = () => {
    if (timer) return;
    timer = setTimeout(() => {
      timer = null;
      last = Date.now();
      onChange();
    }, Math.max(200, 1000 - (Date.now() - last)));
  };

  function connect() {
    const address = `${CONFIG.SUPABASE_URL.replace(/^http/, "ws")}/realtime/v1/websocket?apikey=${encodeURIComponent(CONFIG.SUPABASE_ANON_KEY)}&vsn=1.0.0`;
    const socket = new WebSocket(address);
    let ref = 0;
    let beat;
    const send = (topic, event, payload) => socket.send(JSON.stringify({ topic, event, payload, ref: String(++ref) }));

    socket.onopen = () => {
      for (const topic of topics) {
        send(`realtime:${topic}`, "phx_join", { config: { broadcast: { self: false }, presence: { key: "" }, private: false } });
      }
      beat = setInterval(() => send("phoenix", "heartbeat", {}), 25_000);
    };
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (message.event === "broadcast") changed();
      else if (message.event === "phx_reply" && message.topic !== "phoenix" && message.payload?.status === "ok" && !joined) {
        joined = true;
        wait = 1000;
        if (wasJoined) changed(); // catch up after a reconnect
        wasJoined = true;
      }
    };
    socket.onclose = () => {
      joined = false;
      clearInterval(beat);
      setTimeout(connect, wait);
      wait = Math.min(wait * 2, 30_000);
    };
  }

  connect();
  setInterval(() => { if (!joined && !document.hidden) changed(); }, 30_000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) changed(); });
}
