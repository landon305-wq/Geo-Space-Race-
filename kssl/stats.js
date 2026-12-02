/* KSSL stats engine: turns game play logs into batting, pitching, fielding and standings.
   Shared by the public stats site and the Claude review page.
   Game shape:
   { id, week, date, away, home, final, wp, lp, sv,
     lineups:[{team, player, order, pos, pitched}],
     atbats:[{inn, half, team, batter, pitcher, result, rbi, outs, starSwing, starPitch, note}],
     running:[{inn, half, team, runner, event, pitcher, earned, outs, note}],
     fielding:[{inn, half, team, fielder, event, note}] } */
(function (root) {
  const HITS = { '1B': 1, '2B': 2, '3B': 3, 'HR': 4 };
  const AB_RESULTS = ['1B', '2B', '3B', 'HR', 'K', 'GO', 'FO', 'LO', 'PO', 'DP', 'FC', 'E'];
  const RESULT_CODES = {
    '1B': 'Single', '2B': 'Double', '3B': 'Triple', 'HR': 'Home run', 'BB': 'Walk', 'HBP': 'Hit by pitch',
    'K': 'Strikeout', 'GO': 'Groundout', 'FO': 'Flyout', 'LO': 'Lineout', 'PO': 'Pop out',
    'DP': 'Grounded into double play', 'FC': "Fielder's choice", 'E': 'Reached on error',
    'SF': 'Sacrifice fly', 'SH': 'Sacrifice bunt'
  };
  const RUN_CODES = { R: 'Run scored', SB: 'Stolen base', CS: 'Caught stealing', PK: 'Picked off', OA: 'Out on the bases' };
  const FIELD_CODES = { PO: 'Putout', A: 'Assist', E: 'Error', DP: 'Turned double play', NP: 'Nice play' };

  const safe = (a, b) => (b ? a / b : 0);
  const ipText = outs => `${Math.floor(outs / 3)}.${outs % 3}`;

  function lineScore(g) {
    const runs = { [g.away]: 0, [g.home]: 0 }, hits = { [g.away]: 0, [g.home]: 0 }, errs = { [g.away]: 0, [g.home]: 0 };
    (g.running || []).forEach(r => { if (r.event === 'R' && r.team in runs) runs[r.team]++; });
    (g.atbats || []).forEach(a => { if (HITS[a.result] && a.team in hits) hits[a.team]++; });
    (g.fielding || []).forEach(f => { if (f.event === 'E' && f.team in errs) errs[f.team]++; });
    const byInning = {};
    (g.running || []).forEach(r => {
      if (r.event !== 'R') return;
      const k = `${r.inn}-${r.half}`; byInning[k] = (byInning[k] || 0) + 1;
    });
    const innings = Math.max(0, ...(g.atbats || []).map(a => +a.inn || 0));
    let winner = '', loser = '';
    if (g.final) {
      if (runs[g.away] > runs[g.home]) { winner = g.away; loser = g.home; }
      else if (runs[g.home] > runs[g.away]) { winner = g.home; loser = g.away; }
    }
    return { runs, hits, errs, byInning, innings, winner, loser };
  }

  function blankBat(player, team) {
    return { player, team, G: 0, PA: 0, AB: 0, R: 0, H: 0, '1B': 0, '2B': 0, '3B': 0, HR: 0, RBI: 0, BB: 0, HBP: 0, K: 0,
      SF: 0, SH: 0, GIDP: 0, SB: 0, CS: 0, TB: 0, star: 0 };
  }
  function blankPit(player, team) {
    return { player, team, G: 0, GS: 0, W: 0, L: 0, SV: 0, outs: 0, BF: 0, H: 0, R: 0, ER: 0, HR: 0, BB: 0, HBP: 0, K: 0, oppAB: 0, star: 0 };
  }
  function blankFld(player, team) { return { player, team, G: 0, PO: 0, A: 0, E: 0, DP: 0, NP: 0 }; }

  /* rosters: [{team, player}] (optional, so every rostered player is listed even with no stats) */
  function compute(games, rosters, opts) {
    opts = opts || {};
    const innPerGame = opts.inningsPerGame || 9;
    const teamOf = {};
    (rosters || []).forEach(r => { teamOf[r.player] = r.team; });
    const bat = {}, pit = {}, fld = {};
    const B = (p, t) => bat[p] || (bat[p] = blankBat(p, teamOf[p] || t || ''));
    const P = (p, t) => pit[p] || (pit[p] = blankPit(p, teamOf[p] || t || ''));
    const F = (p, t) => fld[p] || (fld[p] = blankFld(p, teamOf[p] || t || ''));
    (rosters || []).forEach(r => { B(r.player, r.team); P(r.player, r.team); F(r.player, r.team); });
    const other = (g, t) => (t === g.away ? g.home : g.away);

    games.forEach(g => {
      const seen = new Set();
      (g.lineups || []).forEach(l => {
        if (!l.player) return;
        if (!seen.has(l.player)) { seen.add(l.player); B(l.player, l.team).G++; F(l.player, l.team).G++; }
        if (l.pitched === 'Y' || l.pitched === true) P(l.player, l.team).G++;
        if (l.pos === 'P') P(l.player, l.team).GS++;
      });
      (g.atbats || []).forEach(a => {
        const b = B(a.batter, a.team), p = P(a.pitcher, other(g, a.team));
        b.PA++; p.BF++;
        const res = a.result;
        if (AB_RESULTS.includes(res)) { b.AB++; p.oppAB++; }
        if (HITS[res]) { b.H++; b[res]++; b.TB += HITS[res]; p.H++; }
        if (res === 'HR') p.HR++;
        if (res === 'BB') { b.BB++; p.BB++; }
        if (res === 'HBP') { b.HBP++; p.HBP++; }
        if (res === 'K') { b.K++; p.K++; }
        if (res === 'SF') b.SF++;
        if (res === 'SH') b.SH++;
        if (res === 'DP') b.GIDP++;
        b.RBI += +a.rbi || 0;
        p.outs += +a.outs || 0;
        if (a.starSwing === 'Y' || a.starSwing === true) b.star++;
        if (a.starPitch === 'Y' || a.starPitch === true) p.star++;
      });
      (g.running || []).forEach(r => {
        const b = B(r.runner, r.team);
        if (r.event === 'R') {
          b.R++;
          if (r.pitcher) { const p = P(r.pitcher, other(g, r.team)); p.R++; if (r.earned !== 'N' && r.earned !== false) p.ER++; }
        }
        if (r.event === 'SB') b.SB++;
        if (r.event === 'CS') b.CS++;
        if (r.pitcher && (+r.outs || 0)) P(r.pitcher, other(g, r.team)).outs += +r.outs;
      });
      (g.fielding || []).forEach(f => { const x = F(f.fielder, f.team); if (f.event in x) x[f.event]++; });
      if (g.final) {
        if (g.wp) P(g.wp).W++;
        if (g.lp) P(g.lp).L++;
        if (g.sv) P(g.sv).SV++;
      }
    });

    const batting = Object.values(bat).map(b => {
      const AVG = safe(b.H, b.AB), OBP = safe(b.H + b.BB + b.HBP, b.AB + b.BB + b.HBP + b.SF), SLG = safe(b.TB, b.AB);
      return Object.assign(b, { AVG, OBP, SLG, OPS: OBP + SLG });
    });
    const pitching = Object.values(pit).map(p => {
      const ip = p.outs / 3;
      return Object.assign(p, { IP: ipText(p.outs), ERA: safe(p.ER * innPerGame, ip), WHIP: safe(p.H + p.BB, ip),
        K9: safe(p.K * innPerGame, ip), BB9: safe(p.BB * innPerGame, ip), oppAVG: safe(p.H, p.oppAB) });
    });
    const fielding = Object.values(fld).map(f => {
      const TC = f.PO + f.A + f.E;
      return Object.assign(f, { TC, FPCT: safe(f.PO + f.A, TC) });
    });
    return { batting, pitching, fielding };
  }

  /* teams: [{name, conf}] */
  function standings(games, teams) {
    const t = {};
    teams.forEach(x => { t[x.name] = { team: x.name, conf: x.conf, W: 0, L: 0, T: 0, cW: 0, cL: 0, RF: 0, RA: 0, results: [] }; });
    const confOf = n => (t[n] ? t[n].conf : '');
    games.filter(g => g.final).sort((a, b) => String(a.date).localeCompare(String(b.date))).forEach(g => {
      const ls = lineScore(g);
      [g.away, g.home].forEach(n => {
        if (!t[n]) t[n] = { team: n, conf: '', W: 0, L: 0, T: 0, cW: 0, cL: 0, RF: 0, RA: 0, results: [] };
        const o = n === g.away ? g.home : g.away;
        t[n].RF += ls.runs[n]; t[n].RA += ls.runs[o];
        const conf = confOf(n) && confOf(n) === confOf(o);
        if (ls.winner === n) { t[n].W++; if (conf) t[n].cW++; t[n].results.push('W'); }
        else if (ls.loser === n) { t[n].L++; if (conf) t[n].cL++; t[n].results.push('L'); }
        else { t[n].T++; t[n].results.push('T'); }
      });
    });
    return Object.values(t).map(x => {
      const GP = x.W + x.L + x.T;
      let streak = '';
      if (x.results.length) {
        const last = x.results[x.results.length - 1]; let n = 0;
        for (let i = x.results.length - 1; i >= 0 && x.results[i] === last; i--) n++;
        streak = last + n;
      }
      return Object.assign(x, { GP, PCT: safe(x.W + 0.5 * x.T, GP), RD: x.RF - x.RA, streak });
    }).sort((a, b) => b.PCT - a.PCT || b.RD - a.RD || a.team.localeCompare(b.team));
  }

  const api = { compute, standings, lineScore, ipText, RESULT_CODES, RUN_CODES, FIELD_CODES, HITS, AB_RESULTS };
  if (typeof module !== 'undefined') module.exports = api; else root.KSSLStats = api;
})(this);
