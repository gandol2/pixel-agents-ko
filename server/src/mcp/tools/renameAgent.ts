import { z } from 'zod';

import { NICKNAME_MAX_LENGTH } from '../../constants.js';
import { defineTool, ok, refuse } from '../tool.js';

export const renameAgent = defineTool({
  name: 'rename_agent',
  title: 'Rename agent',
  description:
    "Change a running main agent's nickname (`agent_id`; defaults to you), only when the user asks. " +
    'Its session, id, seat and character stay as they are: never close and resume an agent to ' +
    `rename it. At most ${NICKNAME_MAX_LENGTH} characters, one line. Teammates are refused.`,
  input: {
    agent_id: z.number().int().optional().describe('The agent to rename; defaults to you.'),
    nickname: z.string().describe('Its new nickname.'),
  },
  group: 'agents',
  changes: true,
  uses: ['agents'],
  run: (args, { office, target }) => {
    const id = target(args.agent_id);
    const outcome = office.agents.renameAgent(id, args.nickname);
    if (!outcome.ok) return refuse(outcome.reason);
    return ok({ agent_id: id, nickname: outcome.nickname });
  },
});
