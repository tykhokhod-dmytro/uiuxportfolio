// Portfolio demo only: stands in for the game server.
// Answers the page's `Tournament/Leaderboard` request with invented teams and simulates
// extractions on every poll, so the live behaviour (sweeps, deltas, rank moves) can be seen.
// The production page is untouched apart from loading this file and a shorter poll interval.
(function () {
    'use strict';

    const STREAM_URL = 'https://www.twitch.tv/directory/category/sand';
    const ALARM_POINTS = 10;
    const BLACKBOX_POINTS = 5;
    const HOUR = 3600000;
    const TEAM_COUNT = 20; // the real event: 20 teams of three

    // Small seeded PRNG so every visitor sees the same field.
    let seed = 20260715;
    function rand() {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    const pick = list => list[Math.floor(rand() * list.length)];
    const between = (min, max) => min + Math.floor(rand() * (max - min + 1));

    const TEAM_WORDS = ['NOMADS', 'DUNE RATS', 'IRON GULLS', 'RUST PACT', 'GLASS JACKALS', 'DRIFTERS',
        'SALT KINGS', 'ASH WALKERS', 'TIN CROWS', 'DEEP HAUL', 'SAND SHARKS', 'BRASS WOLVES',
        'LONG RANGE', 'NIGHT SHIFT', 'DUST DEVILS', 'OLD ENGINE', 'RED HORIZON', 'BOX HUNTERS',
        'TRAMPLER CREW', 'LAST ORBIT'];
    const HANDLE_A = ['Rook', 'Ash', 'Vex', 'Moss', 'Kite', 'Dune', 'Flint', 'Jinx', 'Nova', 'Rust',
        'Sable', 'Tank', 'Wren', 'Echo', 'Grim', 'Hex', 'Iris', 'Lynx', 'Mako', 'Pike', 'Quill', 'Zed'];
    const HANDLE_B = ['Hawk', 'Byte', 'Fox', 'Volt', 'Crow', 'Bolt', 'Gear', 'Tide', 'Fang', 'Spark',
        'Shade', 'Drift', 'Ore', 'Pulse', 'Strike', 'Wolf'];

    const now = Date.now();
    const iso = ms => new Date(ms).toISOString();

    const teams = TEAM_WORDS.slice(0, TEAM_COUNT).map(word => ({
        teamName: 'TEAM ' + word,
        members: [0, 1, 2].map(() => ({
            displayName: pick(HANDLE_A) + pick(HANDLE_B) + between(1, 99),
            streamUrl: STREAM_URL
        })),
        alarmLockBoxCount: 0,
        blackBoxCount: 0,
        score: 0,
        scoreDelta: 0,
        position: 0,
        positionDelta: 0,
        lastExtractionAt: null
    }));

    // Eight-hour event, a little over three hours in.
    const startTime = now - 3 * HOUR - 14 * 60000;
    const endTime = startTime + 8 * HOUR;

    function scoreOf(team) {
        return team.alarmLockBoxCount * ALARM_POINTS + team.blackBoxCount * BLACKBOX_POINTS;
    }

    // Positions some 40 minutes ago. The demo measures rank movement from there rather than from
    // the previous poll, so the Move column shows real climbs and drops instead of mostly dashes.
    let baseline = null;

    // Re-rank everyone, the way the server does after each extraction.
    function rank() {
        teams.forEach(t => { t.score = scoreOf(t); });
        teams.sort((a, b) => b.score - a.score || a.teamName.localeCompare(b.teamName));
        teams.forEach((t, i) => {
            t.position = i + 1;
            t.positionDelta = baseline && baseline.has(t.teamName) ? baseline.get(t.teamName) - t.position : 0;
        });
    }

    function extract(team, at) {
        const before = scoreOf(team);
        if (rand() < 0.14 && before > 0) {
            // Sold or spent an item: the score can go down.
            if (team.alarmLockBoxCount > 0 && rand() < 0.5) team.alarmLockBoxCount -= 1;
            else if (team.blackBoxCount > 0) team.blackBoxCount -= between(1, Math.min(2, team.blackBoxCount));
        } else {
            team.alarmLockBoxCount += rand() < 0.45 ? between(1, 2) : 0;
            team.blackBoxCount += between(0, 3);
        }
        team.scoreDelta = scoreOf(team) - before;
        team.lastExtractionAt = iso(at);
    }

    // Replay a history of extractions up to now; take the baseline 40 minutes before the end.
    const EXTRACTIONS = 76;
    const baselineAt = now - 40 * 60000;
    for (let i = 0; i < EXTRACTIONS; i++) {
        const at = startTime + ((i + rand()) / EXTRACTIONS) * (now - startTime);
        if (!baseline && at > baselineAt) {
            rank();
            baseline = new Map(teams.map(t => [t.teamName, t.position]));
        }
        extract(pick(teams), at);
    }
    // A few in the last minute and a half, so the first screen shows fresh changes.
    for (let i = 0; i < 6; i++) extract(pick(teams), now - between(5, 90) * 1000);
    rank();

    function payload() {
        return {
            state: 'Live',
            startTime: iso(startTime),
            endTime: iso(endTime),
            teams: teams.map(t => ({ ...t, members: t.members.map(m => ({ ...m })) }))
        };
    }

    let requests = 0;
    const realFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
        const url = typeof input === 'string' ? input : input.url;
        if (!/Tournament\/Leaderboard$/.test(url)) return realFetch(input, init);
        // Every poll after the first brings one to three extractions.
        if (requests++ > 0) {
            const count = between(1, 3);
            for (let i = 0; i < count; i++) extract(pick(teams), Date.now() - between(1, 3) * 1000);
            rank();
        }
        return Promise.resolve(new Response(JSON.stringify(payload()), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        }));
    };
})();
