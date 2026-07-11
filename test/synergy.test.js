'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const { run, SynergyError } = require('../synergy.js');

// Wrap a body of statements in the mandatory corporate ceremony.
function memo(body) {
  return `MEMO: Unit Test\n${body}\nBest regards,\nQA.\n`;
}

function out(body, options) {
  return run(memo(body), options).output;
}

function expectError(source, pattern) {
  assert.throws(() => run(source), (e) => {
    assert.ok(e instanceof SynergyError, `expected SynergyError, got ${e.constructor.name}: ${e.message}`);
    assert.match(e.message, pattern);
    return true;
  });
}

/* ------------------------------------------------------------ ceremony */

test('a memo without a subject line is a process violation', () => {
  expectError('escalate 1.\nBest, QA.', /PROCESS VIOLATION/);
});

test('a memo without a sign-off is an HR violation', () => {
  expectError('MEMO: Rude\nescalate 1.', /HR VIOLATION/);
});

test('content after the sign-off is oversharing', () => {
  expectError('MEMO: Chatty\nBest, QA.\nescalate 1.', /OVERSHARING/);
});

test('the sign-off is preserved for the record', () => {
  const result = run('MEMO: Formal\nescalate 1.\nWarm regards,\nThe Committee.');
  assert.strictEqual(result.signoff, 'Warm regards, The Committee');
  assert.strictEqual(result.title, 'Formal');
});

/* ----------------------------------------------------------- the basics */

test('hello world', () => {
  assert.strictEqual(out('escalate "Hello, World!".'), 'Hello, World!');
});

test('escalating to leadership is decorative', () => {
  assert.strictEqual(out('escalate 42 to senior leadership.'), '42');
});

test('operator precedence: times binds tighter than plus', () => {
  assert.strictEqual(out('escalate 2 plus 3 times 4.'), '14');
});

test('brackets regroup workstreams', () => {
  assert.strictEqual(out('escalate [2 plus 3] times 4.'), '20');
});

test('professional operator synonyms', () => {
  assert.strictEqual(out('escalate 10 net of 3.'), '7');
  assert.strictEqual(out('escalate 10 combined with 3.'), '13');
  assert.strictEqual(out('escalate 10 scaled by 3.'), '30');
  assert.strictEqual(out('escalate 10 split across 4.'), '2.5');
  assert.strictEqual(out('escalate 10 modulo 3.'), '1');
});

test('strings concatenate with plus, numbers formatted on the way in', () => {
  assert.strictEqual(out('escalate "Q" plus 3 plus " results".'), 'Q3 results');
});

/* --------------------------------------------------------- stakeholders */

test('onboard, align, and compound verbs', () => {
  const body = `
    onboard revenue as 100.
    leverage revenue by 50.
    downsize revenue by 25.
    synergize revenue with 2.
    dilute revenue by 5.
    align revenue with revenue plus 1.
    escalate revenue.
  `;
  assert.strictEqual(out(body), '51');
});

test('double onboarding is a compliance risk', () => {
  expectError(memo('onboard x as 1.\nonboard x as 2.'), /ALREADY ONBOARDED/);
});

test('using an unknown stakeholder loops in HR', () => {
  expectError(memo('escalate mystery.'), /STAKEHOLDER NOT FOUND/);
});

test('taking a stakeholder offline is permanent', () => {
  expectError(memo('onboard x as 1.\ntake x offline.\nescalate x.'), /STAKEHOLDER NOT FOUND/);
});

test('reserved terminology cannot be onboarded', () => {
  expectError(memo('onboard synergy as 1.'), /RESERVED TERMINOLOGY/);
});

test('table evaluates and discards; noted does nothing at all', () => {
  assert.strictEqual(out('table 1 over 1.\nnoted.\nescalate "still here".'), 'still here');
});

/* --------------------------------------------------------- control flow */

test('assuming / failing that', () => {
  const body = `
    onboard mood as 3.
    assuming mood exceeds 5:
        escalate "thriving".
    failing that:
        escalate "circling back".
    moving on.
  `;
  assert.strictEqual(out(body), 'circling back');
});

test('circle back while', () => {
  const body = `
    onboard i as 1.
    onboard total as 0.
    circle back while i is at most 5:
        leverage total by i.
        leverage i by 1.
    end of sprint.
    escalate total.
  `;
  assert.strictEqual(out(body), '15');
});

test('circle back until', () => {
  const body = `
    onboard i as 0.
    circle back until i is 3:
        leverage i by 1.
    end of sprint.
    escalate i.
  `;
  assert.strictEqual(out(body), '3');
});

test('all six comparisons hold up under review', () => {
  const body = `
    assuming 2 is 2: escalate "a". moving on.
    assuming 2 is not 3: escalate "b". moving on.
    assuming 3 exceeds 2: escalate "c". moving on.
    assuming 2 falls short of 3: escalate "d". moving on.
    assuming 2 is at least 2: escalate "e". moving on.
    assuming 2 is at most 2: escalate "f". moving on.
  `;
  assert.strictEqual(out(body), 'a\nb\nc\nd\ne\nf');
});

/* ---------------------------------------------------------------- syncs */

test('syncs produce key takeaways', () => {
  const body = `
    schedule a sync called double involving n:
        the key takeaway is n times 2.
    meeting adjourned.
    escalate outcome of double given 21.
  `;
  assert.strictEqual(out(body), '42');
});

test('recursion: factorial via nested syncs', () => {
  const body = `
    schedule a sync called fact involving n:
        assuming n is at most 1:
            the key takeaway is 1.
        moving on.
        the key takeaway is n times [outcome of fact given n minus 1].
    meeting adjourned.
    escalate outcome of fact given 5.
  `;
  assert.strictEqual(out(body), '120');
});

test('multiple stakeholders in one sync', () => {
  const body = `
    schedule a sync called gap involving target and actual:
        the key takeaway is target minus actual.
    meeting adjourned.
    escalate outcome of gap given 100 and 37.
  `;
  assert.strictEqual(out(body), '63');
});

test('wrong headcount is a calendar conflict', () => {
  const body = `
    schedule a sync called solo involving n:
        the key takeaway is n.
    meeting adjourned.
    loop in solo given 1 and 2.
  `;
  expectError(memo(body), /CALENDAR CONFLICT/);
});

test('a sync with no takeaway, used as a value, is a pointless meeting', () => {
  const body = `
    schedule a sync called standup:
        noted.
    meeting adjourned.
    escalate outcome of standup.
  `;
  expectError(memo(body), /POINTLESS MEETING/);
});

test('a takeaway outside any sync lacks context', () => {
  expectError(memo('the key takeaway is 5.'), /TAKEAWAY WITHOUT CONTEXT/);
});

test('unbounded recursion exceeds the org chart', () => {
  const body = `
    schedule a sync called ouroboros involving n:
        the key takeaway is outcome of ouroboros given n.
    meeting adjourned.
    escalate outcome of ouroboros given 1.
  `;
  expectError(memo(body), /ORG CHART EXCEEDED/);
});

/* ------------------------------------------------------------ economics */

test('dividing by zero is a budget error', () => {
  expectError(memo('escalate 1 over 0.'), /BUDGET ERROR/);
});

test('arithmetic on strings is an alignment issue', () => {
  expectError(memo('escalate "vision" times 2.'), /ALIGNMENT ISSUE/);
});

test('ordering comparisons on strings compare apples to OKRs', () => {
  expectError(memo('assuming "a" exceeds "b": noted. moving on.'), /APPLES TO OKRS/);
});

test('infinite loops trigger burnout', () => {
  const body = `
    onboard x as 1.
    circle back while x is 1:
        noted.
    end of sprint.
  `;
  expectError(memo(body), /BURNOUT/);
});

test('burnout threshold is configurable for smaller teams', () => {
  assert.throws(
    () => out('onboard x as 1.\ncircle back while x is 1: noted. end of sprint.', { maxSteps: 50 }),
    /BURNOUT/
  );
});

/* -------------------------------------------------------------- comments */

test('FYI comments out the rest of the line', () => {
  assert.strictEqual(out('FYI: escalate "unseen".\nescalate "seen".'), 'seen');
});

test('parenthetical asides are ignored (as in real life)', () => {
  assert.strictEqual(out('escalate 2 (a modest number) plus 2 (per finance).'), '4');
});

test('an unclosed aside is an open loop', () => {
  expectError(memo('escalate 1. (never resolved'), /OPEN LOOP/);
});

/* -------------------------------------------------------------- examples */

test('every example memo in the repo runs clean', () => {
  const dir = path.join(__dirname, '..', 'examples');
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.memo'))) {
    const result = run(fs.readFileSync(path.join(dir, file), 'utf8'));
    assert.ok(result.output.length > 0, `${file} produced no output`);
  }
});

test('the reorg simulator converges (Collatz, starting headcount 27)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'examples', 'reorg-simulator.memo'), 'utf8');
  const lines = run(src).output.split('\n');
  assert.strictEqual(lines[0], 'Initial headcount: 27');
  assert.strictEqual(lines[lines.length - 1], 'Converged to a team of one after 111 reorgs. Agility achieved.');
});

test('vendor deduplication finds exactly the primes up to 50', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'examples', 'vendor-dedup.memo'), 'utf8');
  const lines = run(src).output.split('\n');
  assert.deepStrictEqual(
    lines.slice(1).map(Number),
    [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47]
  );
});

test('interdepartmental mediation computes gcd(84, 60) = 12', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'examples', 'common-ground.memo'), 'utf8');
  assert.match(run(src).output, /every 12 days\./);
});

test('fizzbuzz reports the correct KPIs', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'examples', 'fizzbuzz.memo'), 'utf8');
  const lines = run(src).output.split('\n');
  assert.strictEqual(lines.length, 100);
  assert.strictEqual(lines[0], '1');
  assert.strictEqual(lines[2], 'Synergy');
  assert.strictEqual(lines[4], 'Leverage');
  assert.strictEqual(lines[14], 'SynergyLeverage');
  assert.strictEqual(lines[99], 'Leverage');
});
