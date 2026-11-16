import { teamScope } from "../teams/teams.js";
import { organizerRecords } from "../organizers/accounts.js";
import { archivedBracketMatch, assertBracketMatch, bracketError as fail, bracketRevision, eligibleBracketTeams, orderedSeeds, projectBracket, readBracketLink } from "./engine.js";
function scoped(data, actor, id) {
  const game = teamScope(data, actor, id).find((row) => row.id === id);
  if (!game) fail("ACCESS_DENIED", "Choose an assigned competition.");
  if (game.format !== "Single elimination") fail("UNSUPPORTED_BRACKET", "D1h supports Single elimination competitions only.");
  return game;
}
function view(data, game) {
  return {
    game: {
      id: game.id,
      name: game.name,
      format: game.format
    },
    revision: bracketRevision(data, game),
    teams: eligibleBracketTeams(data, game).map(({ id, name }) => ({
      id,
      name
    })),
    bracket: projectBracket(data, game),
    matches: data.collections.matches.filter((row) => row.tournamentGameId === game.id && row.scheduleStatus === "Scheduled" && !readBracketLink(row)).map((row) => ({
      id: row.id,
      homeTeamId: row.homeTeamId,
      awayTeamId: row.awayTeamId,
      venue: row.venue,
      startsAt: row.startsAt,
      hasResult: Boolean(row.result?.history.length)
    }))
  };
}
function expected(data, game, options) {
  if (options?.expected?.revision !== bracketRevision(data, game)) fail("BRACKET_CHANGED", "The competition, teams or matches changed since review. Reload the bracket.");
}
function nodeFor(data, game, id) {
  const node = projectBracket(data, game)?.rounds.flatMap((round) => round.nodes).find((row) => row.id === id);
  if (!node) fail("INVALID_BRACKET", "Choose an existing bracket node.");
  return node;
}
export function createBrackets(store, { scheduling, now = () => new Date().toISOString(), createId = () => globalThis.crypto.randomUUID() } = {}) {
  const listeners = new Set(), notify = () => {
    scheduling?.invalidate();
    for (const listener of listeners) {
      try {
        listener();
      } catch {
        // Persisted bracket changes survive listener failures.
      }
    }
  };
  const get = async (actor, id) => {
    const data = await store.initialize();
    return view(data, scoped(data, actor, id));
  };
  return {
    async catalog(actor) {
      const data = await store.initialize();
      return teamScope(data, actor).filter((game) => game.format === "Single elimination").map(({ id, name }) => ({
        id,
        name
      }));
    },
    get,
    async preview(actor, id, input) {
      const data = await store.initialize(), game = scoped(data, actor, id), seedIds = orderedSeeds(data, game, input);
      const definition = {
        id: "preview",
        seedIds,
        method: input.method,
        visibility: "draft",
        createdAt: "2000-01-01T00:00:00.000Z"
      };
      return {
        seedIds,
        method: input.method,
        revision: bracketRevision(data, game),
        rounds: projectBracket(data, game, definition).rounds
      };
    },
    async generate(actor, id, preview, options = {}) {
      if (options?.confirmed !== true) fail("CONFIRMATION_REQUIRED", "Review seeding and confirm bracket generation.");
      const caller = structuredClone(actor), input = structuredClone(preview), approval = structuredClone(options);
      await store.update("tournamentGames", id, (data) => {
        const game = scoped(data, caller, id);
        if (game.bracket && approval.regenerate !== true) fail("BRACKET_EXISTS", "A bracket already exists. Use explicit confirmed regeneration; existing linked matches must first be reviewed/detached.");
        if (input?.revision !== bracketRevision(data, game)) fail("BRACKET_CHANGED", "The seed preview is stale. Preview the current teams again.");
        const seedIds = orderedSeeds(data, game, input);
        if (game.bracket && data.collections.matches.some((row) => row.tournamentGameId === id && readBracketLink(row)?.bracketId === game.bracket.id && !archivedBracketMatch(row))) fail("BRACKET_IN_USE", "Existing linked schedules/results prevent regeneration. Review and explicitly detach them first; no match was deleted.");
        if (game.bracketHistory && !Array.isArray(game.bracketHistory)) fail("INVALID_BRACKET", "Saved bracket history is invalid and was preserved.");
        if (game.bracket) projectBracket(data, game);
        const bracket = {
          id: createId(),
          seedIds,
          method: input.method,
          visibility: "draft",
          createdAt: now()
        };
        projectBracket(data, game, bracket);
        if (game.bracket?.id === bracket.id || (game.bracketHistory || []).some((row) => row.id === bracket.id)) fail("BRACKET_ID_CONFLICT", "Generated bracket identity collided with a saved generation. Retry without replacing saved data.");
        return {
          bracket,
          ...game.bracket ? { bracketHistory: [...game.bracketHistory || [], game.bracket] } : {}
        };
      });
      notify();
      return get(caller, id);
    },
    async setPublished(actor, id, published, options = {}) {
      if (typeof published !== "boolean") fail("INVALID_BRACKET", "Choose a bracket publication state.");
      if (options?.confirmed !== true) fail("CONFIRMATION_REQUIRED", "Confirm publishing or hiding this demo bracket.");
      const caller = structuredClone(actor), approval = structuredClone(options);
      await store.update("tournamentGames", id, (data) => {
        const game = scoped(data, caller, id);
        expected(data, game, approval);
        const bracket = projectBracket(data, game);
        if (!bracket) fail("INVALID_BRACKET", "Generate a bracket first.");
        if (published && (game.visibility !== "published" || !organizerRecords(data.collections.users).some((row) => row.id === game.primaryOrganizerId && row.active) || bracket.conflicts.length || bracket.seedIds.some((id) => !eligibleBracketTeams(data, game).some((row) => row.id === id)))) fail("BRACKET_NOT_PUBLISHABLE", "Publishing requires a published actively assigned game, eligible seeded teams and no bracket conflicts.");
        return { bracket: {
          ...game.bracket,
          visibility: published ? "published" : "draft"
        } };
      });
      notify();
      return get(caller, id);
    },
    async schedule(actor, id, nodeId, input, options = {}) {
      const current = await get(actor, id), node = current.bracket?.rounds.flatMap((round) => round.nodes).find((row) => row.id === nodeId);
      if (!node?.homeTeamId || !node?.awayTeamId) fail("UNRESOLVED_PARTICIPANTS", "Both participants must be resolved. Bye nodes do not have matches.");
      if (options?.expected?.revision !== current.revision) fail("BRACKET_CHANGED", "Reload the current bracket before scheduling.");
      return scheduling.create(actor, {
        ...input,
        tournamentGameId: id,
        homeTeamId: node.homeTeamId,
        awayTeamId: node.awayTeamId
      }, {
        bracketLink: {
          bracketId: current.bracket.id,
          nodeId,
          detachedAt: null,
          detachReason: ""
        },
        expectedBracketRevision: current.revision
      });
    },
    async link(actor, id, nodeId, matchId, options = {}) {
      const caller = structuredClone(actor), approval = structuredClone(options);
      await store.update("matches", matchId, (data) => {
        const game = scoped(data, caller, id);
        expected(data, game, approval);
        const node = nodeFor(data, game, nodeId), row = data.collections.matches.find((row) => row.id === matchId);
        if (row.tournamentGameId !== id || row.scheduleStatus !== "Scheduled" || readBracketLink(row)) fail("INVALID_BRACKET", "Choose an unlinked scheduled match in this competition. Detached matches are archived.");
        const candidate = {
          ...row,
          bracketLink: {
            bracketId: game.bracket.id,
            nodeId,
            detachedAt: null,
            detachReason: ""
          }
        };
        assertBracketMatch(data, candidate, {
          creating: true,
          expectedRevision: approval.expected.revision
        });
        return { bracketLink: candidate.bracketLink };
      });
      notify();
      return get(caller, id);
    },
    async detach(actor, id, nodeId, options = {}) {
      if (options?.confirmed !== true) fail("CONFIRMATION_REQUIRED", "Confirm detaching/archiving the linked match. Existing schedules and results will be preserved.");
      if (typeof options.reason !== "string" || !options.reason.trim() || options.reason.length > 500) fail("INVALID_BRACKET", "Explain the reviewed detachment, up to 500 characters.");
      const caller = structuredClone(actor), approval = structuredClone(options), current = await get(caller, id), node = current.bracket?.rounds.flatMap((round) => round.nodes).find((row) => row.id === nodeId);
      if (!node?.matchId) fail("INVALID_BRACKET", "This node has no linked match to detach.");
      await store.update("matches", node.matchId, (data) => {
        const game = scoped(data, caller, id);
        expected(data, game, approval);
        const currentNode = nodeFor(data, game, nodeId), row = data.collections.matches.find((row) => row.id === node.matchId);
        if (currentNode.matchId !== row.id) fail("BRACKET_CHANGED", "The linked match changed. Reload before detaching.");
        return { bracketLink: {
          ...readBracketLink(row),
          detachedAt: now(),
          detachReason: approval.reason.trim()
        } };
      });
      notify();
      return get(caller, id);
    },
    async publicBracket(id) {
      const data = await store.initialize(), game = data.collections.tournamentGames.find((row) => row.id === id);
      if (!game || game.visibility !== "published" || !organizerRecords(data.collections.users).some((row) => row.id === game.primaryOrganizerId && row.active)) return {
        game: null,
        bracket: null
      };
      if (game.format !== "Single elimination" || game.bracket?.visibility !== "published") return {
        game: {
          id: game.id,
          name: game.name
        },
        bracket: null
      };
      const bracket = projectBracket(data, game), eligible = eligibleBracketTeams(data, game);
      return {
        game: {
          id: game.id,
          name: game.name
        },
        bracket: {
          id: bracket.id,
          champion: bracket.champion,
          rounds: bracket.rounds.map((round) => ({
            number: round.number,
            label: round.label,
            nodes: round.nodes.map((node) => ({
              id: node.id,
              homeName: node.homeTeamId && !eligible.some((row) => row.id === node.homeTeamId) ? "Participant unavailable" : node.homeName,
              awayName: node.awayTeamId && !eligible.some((row) => row.id === node.awayTeamId) ? "Participant unavailable" : node.awayName,
              state: node.state,
              homeScore: node.homeScore,
              awayScore: node.awayScore,
              winnerName: node.winnerTeamId ? eligible.find((row) => row.id === node.winnerTeamId)?.name || null : null
            }))
          }))
        }
      };
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
  };
}
