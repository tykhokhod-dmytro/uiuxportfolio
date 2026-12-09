// Portfolio demo only: stands in for the game server.
// Answers the page's `Tournament/Leaderboard` request with invented teams and simulates
// extractions on every poll, so the live states (sweeps, deltas, rank moves) can be seen.
// The production page is untouched apart from loading this file and a shorter poll interval.
(function () {
    'use strict';

    const params = new URLSearchParams(location.search);
    const STATES = ['upcoming', 'live', 'finished'];
    const state = STATES.includes(params.get('state')) ? params.get('state') : 'live';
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
        'TRAMPLER CREW', 'LAST ORBIT', 'COPPER MOTH', 'STEEL CAMELS', 'GHOST CARGO', 'SCRAP SAINTS',
        'HIGH DUNES', 'WIND THIEVES', 'BLACK SIGNAL', 'DRY WELLS', 'SUN EATERS', 'GEARHEADS',
        'MIRAGE', 'STORM DIVERS', 'BONE YARD', 'PIER PIRATES', 'HEAT HAZE', 'FAR SHORE',
        'GRIT', 'ALARM CLUB', 'LOW FUEL', 'NO SIGNAL', 'REACTOR KIDS', 'DUNE RUNNERS',
        'SILT', 'BRAKEMEN', 'SCORCHED', 'CARAVAN', 'OUTRIDERS', 'TOWLINE', 'SAFE HOUSE', 'EXTRACTORS'];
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

    let startTime;
    let endTime;

    function scoreOf(team) {
        return team.alarmLockBoxCount * ALARM_POINTS + team.blackBoxCount * BLACKBOX_POINTS;
    }

    // Re-rank everyone, the way the server does after each extraction.
    function rank(trackMovement) {
        const previous = new Map(teams.map(t => [t.teamName, t.position]));
        teams.forEach(t => { t.score = scoreOf(t); });
        teams.sort((a, b) => b.score - a.score || a.teamName.localeCompare(b.teamName));
        teams.forEach((t, i) => {
            t.position = i + 1;
            t.positionDelta = trackMovement && previous.get(t.teamName) ? previous.get(t.teamName) - t.position : 0;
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

    if (state === 'upcoming') {
        startTime = now + 27 * HOUR + 12 * 60000;
        endTime = startTime + 8 * HOUR;
        // Registered roster: alphabetical, no standings yet.
        teams.sort((a, b) => a.teamName.localeCompare(b.teamName));
        teams.forEach((t, i) => { t.position = i + 1; });
    } else {
        const finished = state === 'finished';
        startTime = finished ? now - 10 * HOUR : now - 3 * HOUR - 14 * 60000;
        endTime = startTime + 8 * HOUR;
        const playedUntil = finished ? endTime : now;
        // Replay a history of extractions up to now (or to the end).
        const extractions = finished ? 170 : 70;
        for (let i = 0; i < extractions; i++) {
            const at = startTime + ((i + rand()) / extractions) * (playedUntil - startTime);
            extract(pick(teams), at);
        }
        rank(false);
        if (!finished) {
            // One more round so the first screen already shows rank movement.
            for (let i = 0; i < 6; i++) extract(pick(teams), now - between(5, 90) * 1000);
            rank(true);
        }
    }

    function payload() {
        return {
            state: state === 'upcoming' ? 'Upcoming' : state === 'live' ? 'Live' : 'Finished',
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
        // Live: every poll after the first brings one to three extractions.
        if (state === 'live' && requests++ > 0) {
            const count = between(1, 3);
            for (let i = 0; i < count; i++) extract(pick(teams), Date.now() - between(1, 3) * 1000);
            rank(true);
        }
        return Promise.resolve(new Response(JSON.stringify(payload()), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        }));
    };

    // State switcher, so a visitor can see all three versions of the page.
    function mountSwitcher() {
        const style = document.createElement('style');
        style.textContent = `
            .demo-switch { position: fixed; z-index: 1000; left: 12px; bottom: 12px; display: flex; align-items: center;
                gap: 4px; padding: 4px; border: 1px solid rgba(255,255,255,.16); border-radius: 999px;
                background: rgba(14,12,10,.88); backdrop-filter: blur(8px); font: 600 11px/1 "IBM Plex Mono", monospace;
                letter-spacing: .06em; color: rgba(255,255,255,.6); box-shadow: 0 10px 30px rgba(0,0,0,.4); }
            .demo-switch span { padding: 0 8px 0 10px; }
            .demo-switch a { padding: 8px 11px; border-radius: 999px; color: rgba(255,255,255,.82); text-decoration: none; }
            .demo-switch a:hover { background: rgba(255,255,255,.1); }
            .demo-switch a[aria-current="true"] { background: #f2a93b; color: #15110c; }
            @media (max-width: 520px) { .demo-switch span { display: none; } }`;
        document.head.appendChild(style);

        const nav = document.createElement('nav');
        nav.className = 'demo-switch';
        nav.setAttribute('aria-label', 'Demo state');
        const label = document.createElement('span');
        label.textContent = 'DEMO · MOCK DATA';
        nav.appendChild(label);
        STATES.forEach(name => {
            const link = document.createElement('a');
            const next = new URLSearchParams(location.search);
            next.set('state', name);
            link.href = '?' + next.toString();
            link.textContent = name.toUpperCase();
            link.setAttribute('aria-current', String(name === state));
            nav.appendChild(link);
        });
        document.body.appendChild(nav);
    }

    if (params.get('switcher') !== '0') {
        if (document.body) mountSwitcher();
        else document.addEventListener('DOMContentLoaded', mountSwitcher);
    }
})();
