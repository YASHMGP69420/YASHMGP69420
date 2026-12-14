import fs from "node:fs";

const username = process.env.GITHUB_USER || "YASHMGP69420";
const token = process.env.GITHUB_TOKEN;
const readmePath = "README.md";

const START_MARKER = "<!-- RECENT_ACTIVITY:START -->";
const END_MARKER = "<!-- RECENT_ACTIVITY:END -->";

const headers = {
  "User-Agent": "YASHMGP69420-Profile-Updater",
  Accept: "application/vnd.github+json",
};
if (token) {
  headers.Authorization = `Bearer ${token}`;
}

function formatEvent(ev) {
  const repo = ev.repo?.name || "";
  const repoShort = repo.replace(`${username}/`, "");
  const repoLink = `[${repoShort}](https://github.com/${repo})`;

  switch (ev.type) {
    case "PushEvent": {
      const count = ev.payload?.size ?? ev.payload?.commits?.length ?? 1;
      const branch = (ev.payload?.ref || "").replace("refs/heads/", "");
      return `🔨 Pushed ${count} commit${count === 1 ? "" : "s"} to \`${branch || "main"}\` in ${repoLink}`;
    }
    case "CreateEvent": {
      const refType = ev.payload?.ref_type || "repository";
      const ref = ev.payload?.ref ? ` \`${ev.payload.ref}\`` : "";
      return `🌱 Created ${refType}${ref} in ${repoLink}`;
    }
    case "PullRequestEvent": {
      const action = ev.payload?.action || "updated";
      const num = ev.payload?.pull_request?.number;
      return `🔀 ${action[0].toUpperCase() + action.slice(1)} PR #${num} in ${repoLink}`;
    }
    case "IssuesEvent": {
      const action = ev.payload?.action || "updated";
      const num = ev.payload?.issue?.number;
      return `🐛 ${action[0].toUpperCase() + action.slice(1)} issue #${num} in ${repoLink}`;
    }
    case "WatchEvent":
      return `⭐ Starred ${repoLink}`;
    case "ForkEvent":
      return `🍴 Forked ${repoLink}`;
    default:
      return null;
  }
}

async function main() {
  const res = await fetch(
    `https://api.github.com/users/${username}/events/public?per_page=20`,
    { headers }
  );

  if (!res.ok) {
    throw new Error(`GitHub API error: ${res.status} ${res.statusText}`);
  }

  const events = await res.json();
  const lines = [];
  const seen = new Set();

  for (const ev of events) {
    if (lines.length >= 5) break;
    const formatted = formatEvent(ev);
    if (formatted && !seen.has(formatted)) {
      seen.add(formatted);
      lines.push(`- ${formatted}`);
    }
  }

  const timestamp = new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC";
  const block =
    lines.length > 0
      ? `${START_MARKER}\n${lines.join("\n")}\n\n<sub>⏱️ Last synced: ${timestamp}</sub>\n${END_MARKER}`
      : `${START_MARKER}\n- 🚀 Building new projects & shipping code.\n\n<sub>⏱️ Last synced: ${timestamp}</sub>\n${END_MARKER}`;

  const readme = fs.readFileSync(readmePath, "utf8");
  const startIdx = readme.indexOf(START_MARKER);
  const endIdx = readme.indexOf(END_MARKER);

  if (startIdx === -1 || endIdx === -1) {
    throw new Error("RECENT_ACTIVITY markers not found in README.md");
  }

  const updated =
    readme.slice(0, startIdx) + block + readme.slice(endIdx + END_MARKER.length);
  fs.writeFileSync(readmePath, updated, "utf8");
  console.log(`Updated README.md with ${lines.length} activity items.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
