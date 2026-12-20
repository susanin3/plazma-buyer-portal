import { execFileSync, spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";

// Deploy only generated files. Preserve gh-pages history and never force-push.
const dist = resolve("dist");
if (!existsSync(join(dist, "index.html")))
  throw new Error("Сначала выполните npm run build");
const origin = execFileSync("git", ["remote", "get-url", "origin"], {
  encoding: "utf8",
}).trim();
const directory = mkdtempSync(join(tmpdir(), "plazma-pages-"));
const git = (...args) =>
  execFileSync("git", ["-C", directory, ...args], { stdio: "inherit" });

try {
  git("init", "--initial-branch=gh-pages");
  git("remote", "add", "origin", origin);
  const branch = spawnSync(
    "git",
    ["ls-remote", "--exit-code", "--heads", origin, "gh-pages"],
    { encoding: "utf8" },
  );
  if (branch.status === 0) {
    git("fetch", "--depth=1", "origin", "gh-pages");
    git("reset", "--hard", "FETCH_HEAD");
  } else if (branch.status !== 2) {
    throw new Error(`Нет доступа к origin: ${branch.stderr}`);
  }
  for (const name of readdirSync(directory)) {
    if (name !== ".git")
      rmSync(join(directory, name), { force: true, recursive: true });
  }
  cpSync(dist, directory, { recursive: true });
  writeFileSync(join(directory, ".nojekyll"), "");
  git("add", "--all");
  const changes = execFileSync(
    "git",
    ["-C", directory, "status", "--porcelain"],
    { encoding: "utf8" },
  );
  if (changes.trim()) {
    git("commit", "-m", "Deploy buyer portal to GitHub Pages");
    git("push", "origin", "HEAD:gh-pages");
  } else {
    console.log("На gh-pages уже опубликована эта сборка.");
  }
} finally {
  rmSync(directory, { recursive: true, force: true });
}
