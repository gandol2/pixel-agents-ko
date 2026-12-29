import type {
  AgentModel,
  AgentNicknameChanged,
  AgentWorktree,
  AgentWorktreeChanged,
} from '../../core/src/messages.js';
import type { AgentState } from './types.js';

/**
 * The `agentCreated` message announcing an agent to the office: one builder
 * for both surfaces, so a field added here reaches both. `seatId` is the seat
 * a resumed agent asks for (only the standalone launcher sets it).
 */
export function agentCreatedMessage(id: number, agent: AgentState): Record<string, unknown> {
  return {
    type: 'agentCreated',
    id,
    directoryName: agent.directoryName,
    isExternal: agent.isExternal || undefined,
    isTeammate: agent.leadAgentId !== undefined || undefined,
    teammateName: agent.agentName,
    parentAgentId: agent.leadAgentId,
    teamName: agent.teamName,
    hooksOnly: agent.hooksOnly || undefined,
    palette: agent.palette,
    repeat: agent.repeat,
    seatId: agent.seatId,
    // The office shows name and branch; the folder stays server-side.
    worktree: officeWorktree(agent),
    nickname: agent.nickname,
    model: agent.model,
    launchedBy: agent.launchedBy,
  };
}

/** An agent's Worktree as the office sees it: name and branch (the folder
 *  stays server-side). */
function officeWorktree(agent: AgentState): AgentWorktree | undefined {
  return agent.worktree && { name: agent.worktree.name, branch: agent.worktree.branch };
}

/** `agentWorktreeChanged`: the agent moved, and now runs in this Worktree
 *  (or in none). */
export function agentWorktreeChangedMessage(id: number, agent: AgentState): AgentWorktreeChanged {
  const worktree = officeWorktree(agent);
  return { type: 'agentWorktreeChanged', id, ...(worktree ? { worktree } : {}) };
}

/** `agentNicknameChanged`: a running agent got another Nickname (rename_agent),
 *  and with it the look the dress code gives that Nickname. */
export function agentNicknameChangedMessage(
  id: number,
  nickname: string,
  look: Pick<AgentState, 'palette' | 'repeat'>,
): AgentNicknameChanged {
  return {
    type: 'agentNicknameChanged',
    id,
    nickname,
    ...(look.palette !== undefined ? { palette: look.palette, repeat: look.repeat ?? 0 } : {}),
  };
}

/** `agentModel`: the model an agent's newest turn ran on. */
export function agentModelMessage(id: number, model: string): AgentModel {
  return { type: 'agentModel', id, model };
}

/** `existingAgents.models`: the model of every agent whose model is known,
 *  keyed by id. One builder for both surfaces, like existingAgentWorktrees. */
export function existingAgentModels(
  agents: Iterable<[number, AgentState]>,
): Record<number, string> {
  const out: Record<number, string> = {};
  for (const [id, agent] of agents) {
    if (agent.model) out[id] = agent.model;
  }
  return out;
}

/**
 * `existingAgents.worktrees`: the Worktree of every agent that runs in one,
 * keyed by id, so a reload or reconnect keeps each card's marker and branch.
 * One builder for both surfaces, like agentCreatedMessage.
 */
export function existingAgentWorktrees(
  agents: Iterable<[number, AgentState]>,
): Record<number, AgentWorktree> {
  const out: Record<number, AgentWorktree> = {};
  for (const [id, agent] of agents) {
    const worktree = officeWorktree(agent);
    if (worktree) out[id] = worktree;
  }
  return out;
}

/**
 * `existingAgents.nicknames`: the Nickname of every agent launched with one,
 * keyed by id, so a reload or reconnect keeps it on the card and label. One
 * builder for both surfaces, like existingAgentWorktrees.
 */
export function existingAgentNicknames(
  agents: Iterable<[number, AgentState]>,
): Record<number, string> {
  const out: Record<number, string> = {};
  for (const [id, agent] of agents) {
    if (agent.nickname) out[id] = agent.nickname;
  }
  return out;
}
