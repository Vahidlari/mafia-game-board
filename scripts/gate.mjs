// Stop and SubagentStop hook: while plans/ACTIVE names a step, hold the agent until verify passes.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const MAX_BLOCKS = 3; // Claude Code itself stops honouring blocks after 8 in a row.
const event = JSON.parse(readFileSync(0, 'utf8') || '{}');

// The repo the agent works in: a worktree has no plans/ACTIVE and is verified after its merge.
let root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
try {
  root = execFileSync('git', ['-C', event.cwd || root, 'rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
} catch {
  // not a git directory: keep the project dir
}
const activeFile = path.join(root, 'plans', 'ACTIVE');
const counter = path.join(root, 'plans', `.gate-count-${String(event.agent_id || 'main').replace(/\W/g, '')}`);

if (!existsSync(activeFile) || event.background_tasks?.length) process.exit(0);
if (/^\s*BLOCKED:/m.test(event.last_assistant_message || '')) process.exit(0);

const step = readFileSync(activeFile, 'utf8').split('\n')[0].trim();
const result = spawnSync('bash', [path.join(root, 'scripts', 'verify.sh'), step], { cwd: root, encoding: 'utf8', timeout: 570_000 });
if (result.status === 0) {
  rmSync(counter, { force: true });
  process.exit(0);
}

const count = event.stop_hook_active && existsSync(counter) ? Number(readFileSync(counter, 'utf8')) : 0;
if (count >= MAX_BLOCKS) {
  rmSync(counter, { force: true });
  console.log(JSON.stringify({ systemMessage: `Gate: step ${step} still fails after ${MAX_BLOCKS} retries.` }));
  process.exit(0);
}
writeFileSync(counter, String(count + 1));
const tail = `${result.stdout ?? ''}${result.stderr ?? ''}`.slice(-3000);
console.log(JSON.stringify({
  decision: 'block',
  reason: `Checks for step ${step} fail. Fix them without weakening any test or check, or reply with a line starting "BLOCKED:" and what the user must do.\n${tail}`,
}));
