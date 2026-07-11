# SYNERGY™

**The world's first Buzzword-Oriented Programming Language (BOPL).**

Enterprise-grade. Cloud-adjacent. Turing-compliant.

```
MEMO: Onboarding Deliverable, Week One

escalate "Hello, World!" to leadership.

Best regards,
Middle Management.
```

Every SYNERGY program is a corporate memo. It must open with a subject line and
close with a professional sign-off, **or it will not run.** This is not a
technical limitation. It is a culture thing.

```
$ node synergy.js examples/hello-world.memo
Hello, World!

$ node synergy.js rude-memo-with-no-signoff.memo

  📎 HR VIOLATION: this memo ends without a professional sign-off.
     Unacceptable. Try "Best regards, <your team>."
```

## Why SYNERGY?

For decades, engineers have complained that they spend all day in meetings
instead of writing code. SYNERGY resolves this tension by making the meetings
*be* the code. Functions are syncs. Loops are circling back. Deleting a
variable is taking it offline. You were already doing all of this — now it
compiles.

## Quick start

No dependencies. No build step. No runway concerns.

```
git clone <this repo>
node synergy.js examples/fizzbuzz.memo
node --test                              # run the Quarterly Performance Review
```

Or skip the clone entirely:

- **Keynote** (the vision): https://jykfan.github.io/fable-unhinged/
- **Enterprise Ideation Environment™** (the playground): https://jykfan.github.io/fable-unhinged/playground.html

Both deploy to GitHub Pages on every push to `main` via the "Circulate to
GitHub Pages" workflow, which publishes to a `gh-pages` branch. You can also
open them locally by serving the repo folder statically.

## Language tour

### Stakeholders (variables)

| You write | It means |
|---|---|
| `onboard revenue as 100.` | declare `revenue = 100` |
| `align revenue with 250.` | assign `revenue = 250` |
| `leverage revenue by 5.` | `revenue += 5` |
| `downsize revenue by 5.` | `revenue -= 5` |
| `synergize revenue with 2.` | `revenue *= 2` |
| `dilute revenue by 4.` | `revenue /= 4` |
| `take revenue offline.` | delete `revenue` (permanent; HR handles the rest) |

Onboarding the same stakeholder twice is an **ALREADY ONBOARDED** compliance
incident. Referencing someone who was never onboarded is a **STAKEHOLDER NOT
FOUND** and HR gets looped in.

### Output

```
escalate revenue.
escalate "flat is the new up" to leadership.
```

`escalate` prints a value. The audience (`to leadership`, `to the board`,
`to all-hands`) is optional and, like the audience itself, purely decorative.

### Input

SYNERGY does not accept input. Your feedback is important to us.

### Arithmetic

Standard operators work, but professionals prefer the professional synonyms:

| Casual | Professional | Effect |
|---|---|---|
| `plus` | `combined with` | `+` (also concatenates strings) |
| `minus` | `net of` | `-` |
| `times` | `scaled by` | `*` |
| `over` | `split across` | `/` |
| `modulo` | — | `%` (some things have no euphemism) |

Group sub-expressions with square brackets: `[2 plus 3] times 4`. You cannot
use parentheses for this, because **parentheses are comments** (like this one)
— anything inside them is an aside and is politely ignored. `FYI:` comments
out the rest of the line, because nobody reads past an FYI.

### Conditions

Comparisons must be measurable, per your OKRs: `is`, `is not`, `exceeds`,
`falls short of`, `is at least`, `is at most`.

```
assuming morale falls short of 3:
    escalate "Scheduling mandatory fun.".
failing that:
    escalate "Morale is adequate. Reducing snacks.".
moving on.
```

### Loops

```
circle back while quarter is at most 4:
    escalate "reorganizing...".
    leverage quarter by 1.
end of sprint.
```

`circle back until <condition>` is also available. Any memo that exceeds
1,000,000 action items without shipping is terminated with a **BURNOUT** error
and mandatory PTO is enforced. This is the only programming language with a
built-in work-life-balance policy.

### Syncs (functions)

```
schedule a sync called compound involving n:
    assuming n is at most 1:
        the key takeaway is 1.
    moving on.
    the key takeaway is n times [outcome of compound given n minus 1].
meeting adjourned.

escalate outcome of compound given 10.
```

- Call as an expression: `outcome of compound given 10`
- Call and ignore the result: `loop in compound given 10.` (very realistic)
- Multiple parameters: `involving target and actual`, passed as
  `given 100 and 37`
- A sync that adjourns without a key takeaway, whose outcome you nevertheless
  depended on, raises **POINTLESS MEETING**. Relatable, but not executable.
- Recursion is fully supported, up to 200 levels, after which you get
  **ORG CHART EXCEEDED: this is why nothing ships.**

### Miscellaneous professionalism

| You write | It means |
|---|---|
| `table <expr>.` | evaluate and discard ("great idea, let's table it") |
| `noted.` | no-op |
| `MEMO: <subject>` | required first line |
| `Best regards, Your Team.` | required last line (`Sincerely`, `Warm regards`, `Thanks in advance`, `Cheers`, etc. also accepted) |

## Error codes

All errors are delivered constructively.

| Error | Trigger |
|---|---|
| `PROCESS VIOLATION` | memo has no `MEMO:` subject line |
| `HR VIOLATION` | memo has no professional sign-off |
| `OVERSHARING` | content after the sign-off |
| `STAKEHOLDER NOT FOUND` | undefined variable |
| `ALREADY ONBOARDED` | redeclared variable |
| `RESERVED TERMINOLOGY` | you tried to name a variable `synergy` |
| `BUDGET ERROR` | division by zero |
| `ALIGNMENT ISSUE` | arithmetic on strings |
| `APPLES TO OKRS` | ordering comparison on strings |
| `BURNOUT` | more than 1,000,000 steps |
| `ORG CHART EXCEEDED` | recursion deeper than 200 syncs |
| `POINTLESS MEETING` | sync returned nothing, caller wanted something |
| `CALENDAR CONFLICT` | wrong number of arguments |
| `DOUBLE-BOOKED` | sync defined twice |
| `OPEN LOOP` | unclosed parenthetical aside |
| `OUT OF SCOPE` | unrecognized statement |

## Examples

| Memo | Deliverable |
|---|---|
| [`examples/hello-world.memo`](examples/hello-world.memo) | baseline communication competency |
| [`examples/fizzbuzz.memo`](examples/fizzbuzz.memo) | FizzBuzz, localized into corporate (Synergy/Leverage) |
| [`examples/fibonacci.memo`](examples/fibonacci.memo) | compounding growth projections (units: vibes) |
| [`examples/factorial.memo`](examples/factorial.memo) | recursion via syncs that schedule syncs |
| [`examples/99-blockers.memo`](examples/99-blockers.memo) | 99 blockers on the sprint board |
| [`examples/reorg-simulator.memo`](examples/reorg-simulator.memo) | Collatz conjecture: every org converges to a team of one (unproven; leadership disagrees) |
| [`examples/vendor-dedup.memo`](examples/vendor-dedup.memo) | prime sieve as procurement policy |
| [`examples/common-ground.memo`](examples/common-ground.memo) | Euclid's algorithm as interdepartmental mediation |

## FAQ

**Is SYNERGY Turing-complete?**
SYNERGY is Turing-*compliant*. It has unbounded loops, conditionals,
arithmetic, and recursion, which is everything Turing asked for. We have
reached out to Turing for comment.

**How do I read user input?**
You don't. Decisions at this level are made without input. See also: your
last three reorgs.

**Why did my program stop after a million steps?**
It was burned out. It is on PTO. Respect the boundary, or raise `maxSteps`
in the API options like the villain you are.

**Is there an LSP? Debugger? Package manager?**
These are on the roadmap.

**What's on the roadmap?**
The roadmap is on the roadmap.

**Can I use SYNERGY in production?**
You already do. You just call it something else.

## The API, for tool-builders

```js
const { run, SynergyError } = require('./synergy.js');

const result = run(source, { maxSteps: 1000000, maxDepth: 200 });
result.title;    // the MEMO subject line
result.output;   // everything escalated, newline-joined
result.signoff;  // who to blame
```

---

*SYNERGY is SOC 2 adjacent. All numbers are directional. This README was
circulated for visibility; no action is required at this time.*
