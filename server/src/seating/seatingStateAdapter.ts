/**
 * The standalone office's seats, owned by the server: which project an agent is
 * on (agentProject.ts), and its seat in that project's Area or its standing
 * tile when the Area is full (seatPlan.ts). Every office is told the same
 * places, and an agent keeps its seat through a restart, a new agent number
 * included: seats are remembered by session in ~/.pixel-agents/agent-seats.json.
 *
 * It plugs in where the seats are already read and written, as the standalone
 * StateAdapter, so the code around it stays as it is: `loadSeats` answers with
 * the server's places, and of an office's `saveSeats` only the seat the user
 * picked by hand (`moved`) counts. The rest of such a save is that office's own
 * picture, which may be behind.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { isRecord } from '../../../core/src/isRecord.js';
import { layoutFromJson } from '../../../core/src/layout/index.js';
import { standingSpotId } from '../../../core/src/layout/standingSpot.js';
import type { ExistingAgents } from '../../../core/src/messages.js';
import {
  existingAgentModels,
  existingAgentNicknames,
  existingAgentWorktrees,
} from '../agentMessages.js';
import type { AgentStateStore } from '../agentStateStore.js';
import { CONFIG_FILE_NAME, LAYOUT_FILE_NAME, PIXEL_AGENTS_DIR } from '../constants.js';
import { conversationLook } from '../conversations.js';
import { FileStateAdapter } from '../fileStateAdapter.js';
import { writeJsonAtomic } from '../jsonFileWatcher.js';
import { catalogOf, type OfficePlaceFacts } from '../officeFacts.js';
import type { AgentState } from '../types.js';
import { setAttributionDirectories } from '../worktreeAttribution.js';
import { projectOfAgent } from './agentProject.js';
import { floorOf, type Person, type Placement, planSeats } from './seatPlan.js';

const AGENT_SEATS_FILE_NAME = 'agent-seats.json';
/** Sessions whose seat is remembered, the newest first. */
const REMEMBERED_SEATS_MAX = 500;
/** How often the layout and the settings are checked for a change. */
const OFFICE_CHECK_INTERVAL_MS = 2_000;
/** Changes that come together (several agents leaving) are seated in one go. */
const RESEAT_DELAY_MS = 200;
/** Broadcasts after which someone may belong elsewhere. */
const RESEATING_BROADCASTS: ReadonlySet<unknown> = new Set([
  'layoutLoaded',
  'areaMappingsLoaded',
  'directoriesLoaded',
  'agentTeamInfo',
]);

type Seats = ReturnType<FileStateAdapter['loadSeats']>;
interface RememberedSeat {
  seatId: string;
  /** The user picked it: kept in whatever Area it is. */
  byHand?: boolean;
  at: number;
}

export interface SeatingDeps {
  store: AgentStateStore;
  places: OfficePlaceFacts;
  /** The pieces a PC shell is open at: their seats are given out last. */
  shellPieces: () => Iterable<string>;
}

export class SeatingStateAdapter extends FileStateAdapter {
  private deps: SeatingDeps | null = null;
  private readonly placed = new Map<number, Placement>();
  /** The Lead each Teammate was last seated beside. */
  private readonly besideLead = new Map<number, number>();
  /** Agents nothing has named a folder for yet. */
  private readonly unlocated = new Set<number>();
  private remembered = new Map<string, RememberedSeat>();
  private officeStamp = '';
  private pending: NodeJS.Timeout | null = null;
  private checking: NodeJS.Timeout | null = null;

  /** Start seating the store's agents: those in it now, and whoever joins.
   *  Called before the server listens, so an agent is seated before any office
   *  hears of it. */
  seatAgents(deps: SeatingDeps): void {
    this.deps = deps;
    setAttributionDirectories(deps.places.directories);
    this.remembered = this.readRemembered() ?? this.adoptOldSeats();
    this.officeStamp = officeStamp();
    for (const [id, agent] of deps.store) this.locate(id, agent);
    this.reseat();

    deps.store.on('agentAdded', (id, agent) => {
      this.locate(id, agent);
      this.reseat();
      // `agentCreated` carries the place, but an office still waiting for its
      // layout (agents restored as it connects) cannot use it yet: say it again.
      this.reseatSoon(true);
    });
    deps.store.on('agentRemoved', (id) => {
      this.placed.delete(id);
      this.besideLead.delete(id);
      this.unlocated.delete(id);
      this.reseatSoon();
    });
    deps.store.on('broadcast', (message) => {
      if (!RESEATING_BROADCASTS.has(message.type)) return;
      if (message.type === 'directoriesLoaded') {
        for (const [id, agent] of deps.store) this.locate(id, agent);
      }
      this.reseatSoon(true);
    });
    this.checking = setInterval(() => this.check(), OFFICE_CHECK_INTERVAL_MS);
    this.checking.unref();
  }

  dispose(): void {
    if (this.pending) clearTimeout(this.pending);
    if (this.checking) clearInterval(this.checking);
    this.pending = this.checking = null;
  }

  override loadSeats(): Seats {
    const seats = super.loadSeats();
    if (!this.deps) return seats;
    for (const [id, agent] of this.deps.store) {
      seats[String(id)] = {
        palette: agent.palette,
        repeat: agent.repeat,
        seatId: placeId(this.placed.get(id)),
      };
    }
    return seats;
  }

  override saveSeats(seats: Seats): void {
    if (!this.deps) {
      super.saveSeats(seats);
      return;
    }
    for (const [idStr, seat] of Object.entries(seats)) {
      if ((seat as { moved?: boolean }).moved && seat.seatId) {
        this.moveByHand(Number(idStr), seat.seatId);
      }
    }
    const kept: Seats = {};
    for (const [idStr, { palette, repeat }] of Object.entries(seats)) {
      kept[idStr] = { palette, repeat, seatId: placeId(this.placed.get(Number(idStr))) };
    }
    super.saveSeats(kept);
  }

  private moveByHand(id: number, seatId: string): void {
    const taken = [...this.placed].some(
      ([other, at]) => other !== id && 'seatId' in at && at.seatId === seatId,
    );
    if (this.deps?.store.has(id) && !taken) {
      this.placed.set(id, { seatId, byHand: true });
      this.reseat();
    }
    // Every office follows; the one that asked too, if it could not be.
    this.reseatSoon(true);
  }

  /** Name the project an agent is on. A name the office gave it is only ever
   *  replaced by a Directory's. */
  private locate(id: number, agent: AgentState): boolean {
    if (agent.leadAgentId !== undefined) return false;
    const project = projectOfAgent(agent, this.deps!.places.directories());
    if (!project) {
      this.unlocated.add(id);
      return false;
    }
    this.unlocated.delete(id);
    if (agent.directoryName === project.name) return false;
    if (!project.isDirectory && !agent.isExternal) return false;
    agent.directoryName = project.name;
    return true;
  }

  /** What changed without a message: a layout or settings save, a transcript
   *  that names its folder now, a session replaced by /clear. */
  private check(): void {
    const { store } = this.deps!;
    const stamp = officeStamp();
    let changed = stamp !== this.officeStamp;
    this.officeStamp = stamp;
    for (const id of [...this.unlocated]) {
      const agent = store.get(id);
      if (agent && this.locate(id, agent)) changed = true;
    }
    if (changed) this.reseatSoon(true);
    else this.remember();
  }

  private announceNext = false;
  private reseatSoon(announce = false): void {
    this.announceNext ||= announce;
    if (this.pending) return;
    this.pending = setTimeout(() => {
      this.pending = null;
      const moved = this.reseat();
      if (moved.length > 0 || this.announceNext) this.announce();
      this.announceNext = false;
    }, RESEAT_DELAY_MS);
    this.pending.unref();
  }

  /** Seat everyone again, whoever still fits where they are staying there.
   *  Returns the agents whose place changed. */
  private reseat(): number[] {
    const { store, places, shellPieces } = this.deps!;
    const layout = layoutFromJson(places.layout());
    const catalog = catalogOf(places.catalog());
    if (!layout || !catalog || store.size === 0) return [];
    const floor = floorOf(layout, catalog, shellPieces());
    const mappings = places.readAreaMappings();
    const areasOf = (project: string | undefined): string[] => {
      if (project === undefined) return [];
      const mapped = (mappings[project] ?? []).filter((label) => floor.areas.has(label));
      return mapped.length > 0 ? mapped : floor.areas.has(project) ? [project] : [];
    };
    const projectAreas = new Set([
      ...Object.values(mappings).flat(),
      ...places.directories().map((d) => d.name),
      ...[...store.values()].flatMap((a) => areasOf(a.directoryName)),
    ]);

    const people: Person[] = [...store].map(([id, agent]) => {
      const lead = agent.leadAgentId === undefined ? undefined : store.get(agent.leadAgentId);
      const at = this.placed.get(id);
      // Just linked to its Lead: seated beside it, unless the user seated it.
      const joinsLead = lead !== undefined && this.besideLead.get(id) !== agent.leadAgentId;
      const byHand = at && 'byHand' in at && at.byHand;
      return {
        id,
        areas: areasOf((lead ?? agent).directoryName),
        leadId: lead && agent.leadAgentId,
        at: joinsLead && !byHand ? undefined : at,
        wants: at ? [] : this.wantsOf(agent),
      };
    });
    // The longest here first: whoever stands gets a seat before a newcomer.
    people.sort((a, b) => Number(!a.at) - Number(!b.at));
    const next = planSeats(floor, people, { projectAreas, reserved: this.reservedSeats() });

    const moved: number[] = [];
    for (const { id, leadId } of people) {
      const at = next.get(id);
      if (leadId !== undefined) this.besideLead.set(id, leadId);
      if (placeId(at) !== placeId(this.placed.get(id))) moved.push(id);
      if (at) this.placed.set(id, at);
      else this.placed.delete(id);
      // What `agentCreated` carries.
      store.get(id)!.seatId = placeId(at);
    }
    this.remember();
    return moved;
  }

  /** The seats an agent asks for as it appears: one asked for by name
   *  (launch_agent, the tutorial), then the one its session had. */
  private wantsOf(agent: AgentState): NonNullable<Person['wants']> {
    const had = this.remembered.get(agent.sessionId);
    const asked = agent.seatId;
    const resumed = asked !== undefined && conversationLook(agent.sessionId)?.seatId === asked;
    return [
      ...(asked !== undefined && !resumed ? [{ seatId: asked, byHand: true }] : []),
      ...(had ? [had] : []),
      ...(asked !== undefined && resumed ? [{ seatId: asked }] : []),
    ];
  }

  /** The seats of saved agents still to be restored (as an office connects). */
  private reservedSeats(): Set<string> {
    const here = new Set([...this.deps!.store.values()].map((a) => a.sessionId));
    const seats = this.loadAgents()
      .filter((a) => a.isExternal && a.sessionId && !here.has(a.sessionId))
      .map((a) => this.remembered.get(a.sessionId!)?.seatId);
    return new Set(seats.filter((s): s is string => s !== undefined));
  }

  /** Tell every office where everyone is: the connect snapshot's own message. */
  private announce(): void {
    const { store } = this.deps!;
    if (store.size === 0) return;
    const message: ExistingAgents = {
      type: 'existingAgents',
      agents: [...store.keys()],
      agentMeta: {},
      directoryNames: {},
      externalAgents: {},
      worktrees: existingAgentWorktrees(store),
      nicknames: existingAgentNicknames(store),
      models: existingAgentModels(store),
    };
    for (const [id, agent] of store) {
      message.agentMeta[id] = {
        palette: agent.palette,
        repeat: agent.repeat,
        seatId: placeId(this.placed.get(id)),
      };
      if (agent.directoryName) message.directoryNames[id] = agent.directoryName;
      if (agent.isExternal) message.externalAgents[id] = true;
    }
    store.broadcast({ ...message });
  }

  // ── What is remembered ──────────────────────────────────────

  /** Record each session's seat; writes only when one changed. A Teammate
   *  sharing its Lead's session has none of its own. */
  private remember(): void {
    const { store } = this.deps!;
    let changed = false;
    for (const [id, agent] of store) {
      const at = this.placed.get(id);
      if (!at || !('seatId' in at) || !agent.sessionId || agent.spawnToolUseId) continue;
      const lead = agent.leadAgentId === undefined ? undefined : store.get(agent.leadAgentId);
      if (lead?.sessionId === agent.sessionId) continue;
      const had = this.remembered.get(agent.sessionId);
      if (had?.seatId === at.seatId && had.byHand === at.byHand) continue;
      this.remembered.set(agent.sessionId, { ...at, at: Date.now() });
      changed = true;
    }
    if (!changed) return;
    this.remembered = new Map(
      [...this.remembered].sort(([, a], [, b]) => b.at - a.at).slice(0, REMEMBERED_SEATS_MAX),
    );
    try {
      writeJsonAtomic(officeFile(AGENT_SEATS_FILE_NAME), {
        sessions: Object.fromEntries(this.remembered),
      });
    } catch (err) {
      console.error('[Pixel Agents] Failed to save agent seats:', err);
    }
  }

  /** The remembered seats, or null when there is no such file yet. */
  private readRemembered(): Map<string, RememberedSeat> | null {
    const file = officeFile(AGENT_SEATS_FILE_NAME);
    if (!fs.existsSync(file)) return null;
    const seats = new Map<string, RememberedSeat>();
    try {
      const raw = JSON.parse(fs.readFileSync(file, 'utf-8')) as { sessions?: unknown };
      for (const [session, seat] of Object.entries(isRecord(raw.sessions) ? raw.sessions : {})) {
        if (!isRecord(seat) || typeof seat.seatId !== 'string') continue;
        seats.set(session, {
          seatId: seat.seatId,
          ...(seat.byHand === true ? { byHand: true } : {}),
          at: typeof seat.at === 'number' ? seat.at : 0,
        });
      }
    } catch (err) {
      console.error('[Pixel Agents] Failed to read agent seats:', err);
    }
    return seats;
  }

  /** The first run: the seats the offices had saved by agent number are kept
   *  only where they suit (planSeats), so the old state file is copied first. */
  private adoptOldSeats(): Map<string, RememberedSeat> {
    const state = officeFile('standalone-state.json');
    try {
      if (fs.existsSync(state)) fs.copyFileSync(state, `${state}.before-agent-seats`);
    } catch (err) {
      console.error('[Pixel Agents] Failed to back up the saved seats:', err);
    }
    const seats = super.loadSeats();
    return new Map(
      this.loadAgents().flatMap((agent) => {
        const seatId = seats[String(agent.id)]?.seatId;
        return agent.sessionId && seatId ? [[agent.sessionId, { seatId, at: 0 }]] : [];
      }),
    );
  }
}

/** A place as the wire spells it: a seat id, or the standing tile's. */
function placeId(at: Placement | undefined): string | undefined {
  if (!at) return undefined;
  return 'seatId' in at ? at.seatId : standingSpotId(at.stand);
}

function officeFile(name: string): string {
  return path.join(os.homedir(), PIXEL_AGENTS_DIR, name);
}

/** When the layout and the settings (the Area mappings) were last written. */
function officeStamp(): string {
  return [LAYOUT_FILE_NAME, CONFIG_FILE_NAME]
    .map((name) => fs.statSync(officeFile(name), { throwIfNoEntry: false })?.mtimeMs ?? 0)
    .join('|');
}
