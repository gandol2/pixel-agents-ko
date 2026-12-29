/**
 * Which project an agent works on, and so which Area it belongs to: by the
 * folder its session runs in (told by the CLI, else read from the head of its
 * transcript), as the Directory that folder is, is under, or is a git worktree
 * of — wherever the worktree is kept (Paseo keeps its own in the user's home).
 * A folder of no Directory is named after its repository.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { sameFolder } from '../pathKey.js';
import type { AgentState } from '../types.js';
import { worktreeAttribution } from '../worktreeAttribution.js';
import { linkedCheckoutRoot } from '../worktreeGit.js';

/** How much of a transcript is read for its folder: a long first prompt can
 *  come before the first record naming one. */
const TRANSCRIPT_HEAD_BYTES = 262_144;

export interface AgentProject {
  /** The Directory's name, else the repository's (or folder's) own. */
  name: string;
  /** Whether it is one of the office's Directories. */
  isDirectory: boolean;
}

/** The first folder a transcript names, or undefined. */
export function transcriptFolder(jsonlFile: string): string | undefined {
  let head: string;
  try {
    const handle = fs.openSync(jsonlFile, 'r');
    try {
      const buffer = Buffer.alloc(TRANSCRIPT_HEAD_BYTES);
      head = buffer.toString('utf-8', 0, fs.readSync(handle, buffer, 0, buffer.length, 0));
    } finally {
      fs.closeSync(handle);
    }
  } catch {
    return undefined;
  }
  for (const line of head.split('\n')) {
    if (!line.includes('"cwd"')) continue;
    try {
      const { cwd } = JSON.parse(line) as { cwd?: unknown };
      if (typeof cwd === 'string' && cwd) return cwd;
    } catch {
      // Cut off by the head's end, or still being written.
    }
  }
  return undefined;
}

function repositoryRoot(folder: string): string | null {
  const home = os.homedir();
  for (let at = path.resolve(folder); ; at = path.dirname(at)) {
    if (sameFolder(at, home) || path.dirname(at) === at) return null;
    if (fs.existsSync(path.join(at, '.git'))) return at;
  }
}

/** The Directory `folder` is or is under, the nearest one first. The home folder
 *  and a drive's root hold everyone's projects: they count for themselves only. */
function directoryAround<D extends { path: string }>(
  folder: string | null,
  directories: readonly D[],
): D | undefined {
  if (!folder) return undefined;
  const start = path.resolve(folder);
  const home = os.homedir();
  for (let at = start; ; at = path.dirname(at)) {
    const holdsAll = path.dirname(at) === at || sameFolder(at, home);
    if (holdsAll && at !== start) return undefined;
    const directory = directories.find((d) => sameFolder(d.path, at));
    if (directory || holdsAll) return directory;
  }
}

/** The project of an agent, or null while nothing says where it runs. */
export function projectOfAgent(
  agent: Pick<AgentState, 'cwd' | 'jsonlFile' | 'projectDir'>,
  directories: ReadonlyArray<{ name: string; path: string }>,
): AgentProject | null {
  const cwd = agent.cwd ?? (agent.jsonlFile ? transcriptFolder(agent.jsonlFile) : undefined);
  const located = worktreeAttribution(cwd, agent.projectDir);
  if (located) return { name: located.directoryName, isDirectory: true };
  if (!cwd) return null;

  const main = linkedCheckoutRoot(cwd);
  const directory = directoryAround(cwd, directories) ?? directoryAround(main, directories);
  if (directory) return { name: directory.name, isDirectory: true };
  return { name: path.basename(main ?? repositoryRoot(cwd) ?? cwd), isDirectory: false };
}
