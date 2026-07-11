'use strict';
/*
 * SYNERGY™ — the world's first Buzzword-Oriented Programming Language.
 *
 * Every program is a corporate memo. It must open with a subject line
 * ("MEMO: ...") and close with a professional sign-off, or it does not run.
 * This is a culture thing.
 *
 * Works as a Node CLI (`node synergy.js examples/fizzbuzz.memo`) and as a
 * browser global (`SYNERGY.run(source)`).
 */

class SynergyError extends Error {
  constructor(message, line) {
    super(line ? `${message} (line ${line} of the memo)` : message);
    this.name = 'SynergyError';
    this.line = line || null;
  }
}

/* ---------------------------------------------------------------- header */

function splitHeader(source) {
  const lines = source.split('\n');
  let idx = 0;
  while (idx < lines.length && lines[idx].trim() === '') idx++;
  const match = idx < lines.length && lines[idx].match(/^\s*MEMO\s*:\s*(.*)$/i);
  if (!match) {
    throw new SynergyError(
      'PROCESS VIOLATION: every SYNERGY program must open with "MEMO: <subject line>". ' +
      'We cannot action work that was not properly memo\'d.'
    );
  }
  const title = match[1].trim();
  lines[idx] = ''; // keep line numbers aligned with the original file
  return { title, body: lines.join('\n') };
}

/* ------------------------------------------------------------- tokenizer */

const PUNCT = new Set(['.', ':', ',', '[', ']']);

function tokenize(src) {
  const tokens = [];
  const n = src.length;
  let i = 0;
  let line = 1;

  while (i < n) {
    const c = src[i];

    if (c === '\n') { line++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }

    // Parenthetical asides are comments. (Like this one.)
    if (c === '(') {
      const startLine = line;
      let depth = 1;
      i++;
      while (i < n && depth > 0) {
        if (src[i] === '(') depth++;
        else if (src[i] === ')') depth--;
        else if (src[i] === '\n') line++;
        i++;
      }
      if (depth > 0) {
        throw new SynergyError('OPEN LOOP: a parenthetical aside was never closed. Please follow up.', startLine);
      }
      continue;
    }

    if (c === '"') {
      const startLine = line;
      i++;
      let s = '';
      while (i < n && src[i] !== '"') {
        if (src[i] === '\n') line++;
        s += src[i++];
      }
      if (i >= n) {
        throw new SynergyError('MISALIGNED MESSAGING: a quotation was opened and never closed.', startLine);
      }
      i++;
      tokens.push({ type: 'string', value: s, line: startLine });
      continue;
    }

    if (/[0-9]/.test(c)) {
      let j = i;
      while (j < n && /[0-9]/.test(src[j])) j++;
      if (src[j] === '.' && /[0-9]/.test(src[j + 1] || '')) {
        j++;
        while (j < n && /[0-9]/.test(src[j])) j++;
      }
      tokens.push({ type: 'number', value: parseFloat(src.slice(i, j)), line });
      i = j;
      continue;
    }

    if (PUNCT.has(c)) {
      tokens.push({ type: c, line });
      i++;
      continue;
    }

    if (/[A-Za-z_]/.test(c)) {
      let j = i;
      while (j < n && /[A-Za-z0-9_'\-]/.test(src[j])) j++;
      const word = src.slice(i, j);
      i = j;
      // "FYI" comments out the rest of the line, because nobody reads past it.
      if (word.toLowerCase() === 'fyi') {
        while (i < n && src[i] !== '\n') i++;
        continue;
      }
      tokens.push({ type: 'word', value: word, line });
      continue;
    }

    throw new SynergyError(`UNPROFESSIONAL CHARACTER: "${c}" has no place in a memo.`, line);
  }
  return tokens;
}

/* ---------------------------------------------------------------- parser */

const SIGNOFF_WORDS = new Set([
  'best', 'sincerely', 'regards', 'cheers', 'warmly', 'warm', 'kind',
  'respectfully', 'thanks', 'cordially', 'yours',
]);

const RESERVED = new Set([
  'synergy', 'memo', // the brand is sacred
  'onboard', 'align', 'escalate', 'leverage', 'downsize', 'synergize', 'dilute',
  'table', 'noted', 'take', 'offline', 'schedule', 'sync', 'called', 'involving',
  'loop', 'in', 'given', 'outcome', 'of', 'the', 'key', 'takeaway',
  'circle', 'back', 'while', 'until', 'end', 'sprint',
  'assuming', 'failing', 'that', 'moving', 'on',
  'meeting', 'adjourned',
  'plus', 'minus', 'times', 'over', 'modulo',
  'combined', 'net', 'scaled', 'split', 'across', 'with', 'by', 'as', 'to',
  'is', 'not', 'exceeds', 'falls', 'short', 'at', 'least', 'most', 'and',
  ...SIGNOFF_WORDS,
]);

class Parser {
  constructor(tokens) {
    this.toks = tokens;
    this.pos = 0;
  }

  peek(offset = 0) { return this.toks[this.pos + offset]; }
  next() { return this.toks[this.pos++]; }
  atEnd() { return this.pos >= this.toks.length; }

  line() {
    const t = this.peek();
    if (t) return t.line;
    const last = this.toks[this.toks.length - 1];
    return last ? last.line : 1;
  }

  fail(message) { throw new SynergyError(message, this.line()); }

  isWord(offset, word) {
    const t = this.peek(offset);
    return !!t && t.type === 'word' && t.value.toLowerCase() === word;
  }

  peekPhrase(...words) { return words.every((w, k) => this.isWord(k, w)); }

  acceptPhrase(...words) {
    if (this.peekPhrase(...words)) { this.pos += words.length; return true; }
    return false;
  }

  expectPhrase(message, ...words) {
    if (!this.acceptPhrase(...words)) this.fail(message);
  }

  expectPunct(p, message) {
    const t = this.peek();
    if (!t || t.type !== p) this.fail(message);
    this.next();
  }

  period(what) {
    this.expectPunct('.', `INCOMPLETE THOUGHT: expected a period to close out ${what}. Follow-through matters.`);
  }

  identifier(role) {
    const t = this.peek();
    if (!t || t.type !== 'word') {
      this.fail(`NAMING OPPORTUNITY: expected a one-word name for ${role}. Like your quarterly goals, names must be singular.`);
    }
    if (RESERVED.has(t.value.toLowerCase())) {
      this.fail(`RESERVED TERMINOLOGY: "${t.value}" is core company vocabulary and cannot be onboarded as a name.`);
    }
    this.next();
    return t.value;
  }

  /* ----- program ----- */

  parseProgram() {
    const body = [];
    let signoff = null;
    while (!this.atEnd()) {
      if (this.peekSignoff()) { signoff = this.parseSignoff(); break; }
      body.push(this.parseStatement());
    }
    if (!signoff) {
      throw new SynergyError(
        'HR VIOLATION: this memo ends without a professional sign-off. Unacceptable. ' +
        'Try "Best regards, <your team>."'
      );
    }
    if (!this.atEnd()) {
      this.fail('OVERSHARING: additional content found after the sign-off. Know when the meeting is over.');
    }
    return { body, signoff };
  }

  peekSignoff() {
    const t = this.peek();
    return !!t && t.type === 'word' && SIGNOFF_WORDS.has(t.value.toLowerCase());
  }

  parseSignoff() {
    const parts = [];
    while (!this.atEnd() && this.peek().type !== '.') {
      const t = this.next();
      if (t.type === 'word') parts.push(t.value);
      else if (t.type === ',') parts.push(',');
      else if (t.type === 'string') parts.push(t.value);
      else this.fail('HR VIOLATION: keep the sign-off professional. Words only.');
    }
    if (this.atEnd()) this.fail('HR VIOLATION: the sign-off must end with a period. Composure, always.');
    this.next(); // final period
    return parts.join(' ').replace(/ ,/g, ',');
  }

  /* ----- statements ----- */

  parseStatement() {
    const line = this.line();

    if (this.acceptPhrase('onboard')) {
      const name = this.identifier('the new stakeholder');
      this.expectPhrase(`ONBOARDING PAPERWORK: expected "as" after "onboard ${name}".`, 'as');
      const expr = this.parseExpr();
      this.period('the onboarding');
      return { type: 'onboard', name, expr, line };
    }

    if (this.acceptPhrase('align')) {
      const name = this.identifier('the stakeholder being aligned');
      this.expectPhrase(`ALIGNMENT ISSUE: expected "with" after "align ${name}".`, 'with');
      const expr = this.parseExpr();
      this.period('the alignment');
      return { type: 'assign', name, expr, line };
    }

    if (this.acceptPhrase('leverage')) return this.parseCompound('+', 'by', 'leverage', line);
    if (this.acceptPhrase('downsize')) return this.parseCompound('-', 'by', 'downsize', line);
    if (this.acceptPhrase('synergize')) return this.parseCompound('*', 'with', 'synergize', line);
    if (this.acceptPhrase('dilute')) return this.parseCompound('/', 'by', 'dilute', line);

    if (this.acceptPhrase('escalate')) {
      const expr = this.parseExpr();
      // Optional audience ("to leadership", "to the board", "to all-hands"):
      // purely decorative, like the audience itself.
      if (this.acceptPhrase('to')) {
        while (!this.atEnd() && this.peek().type === 'word') this.next();
      }
      this.period('the escalation');
      return { type: 'print', expr, line };
    }

    if (this.acceptPhrase('table')) {
      const expr = this.parseExpr();
      this.period('the tabling');
      return { type: 'discard', expr, line };
    }

    if (this.acceptPhrase('noted')) {
      this.period('the acknowledgment');
      return { type: 'noop', line };
    }

    if (this.acceptPhrase('take')) {
      const name = this.identifier('the stakeholder being taken offline');
      this.expectPhrase(`HANDOFF ERROR: expected "offline" after "take ${name}".`, 'offline');
      this.period('the offboarding');
      return { type: 'offboard', name, line };
    }

    if (this.acceptPhrase('circle', 'back')) {
      let until = false;
      if (this.acceptPhrase('until')) until = true;
      else this.expectPhrase('SCOPE CREEP: "circle back" needs "while" or "until" and a measurable condition.', 'while');
      const cond = this.parseCondition();
      this.expectPunct(':', 'FORMATTING FEEDBACK: a loop header ends with a colon. Attention to detail is a core value.');
      const body = this.parseStatementsUntil(
        () => this.peekPhrase('end', 'of', 'sprint'),
        'the circle-back'
      );
      this.acceptPhrase('end', 'of', 'sprint');
      this.period('the sprint');
      return { type: 'while', cond, until, body, line };
    }

    if (this.acceptPhrase('assuming')) {
      const cond = this.parseCondition();
      this.expectPunct(':', 'FORMATTING FEEDBACK: an assumption ends with a colon before its action items.');
      const thenBody = this.parseStatementsUntil(
        () => this.peekPhrase('failing', 'that') || this.peekPhrase('moving', 'on'),
        'the assumption'
      );
      let elseBody = [];
      if (this.acceptPhrase('failing', 'that')) {
        this.expectPunct(':', 'FORMATTING FEEDBACK: "failing that" ends with a colon. Even contingencies have standards.');
        elseBody = this.parseStatementsUntil(() => this.peekPhrase('moving', 'on'), 'the contingency');
      }
      this.expectPhrase('LOOSE END: expected "moving on." to close the assumption.', 'moving', 'on');
      this.period('the assumption');
      return { type: 'if', cond, thenBody, elseBody, line };
    }

    if (this.acceptPhrase('schedule')) {
      this.acceptPhrase('a'); // optional article; we're flexible like that
      this.expectPhrase('CALENDAR ERROR: you can only schedule "a sync".', 'sync');
      this.expectPhrase('CALENDAR ERROR: expected "called" and a name for the sync.', 'called');
      const name = this.identifier('the sync');
      const params = [];
      if (this.acceptPhrase('involving')) {
        params.push(this.identifier('a stakeholder in the sync'));
        while (this.acceptPhrase('and')) params.push(this.identifier('a stakeholder in the sync'));
      }
      this.expectPunct(':', 'FORMATTING FEEDBACK: a sync invitation ends with a colon before the agenda.');
      const body = this.parseStatementsUntil(() => this.peekPhrase('meeting', 'adjourned'), `the sync "${name}"`);
      this.acceptPhrase('meeting', 'adjourned');
      this.period('the adjournment');
      return { type: 'funcdef', name, params, body, line };
    }

    if (this.acceptPhrase('loop', 'in')) {
      const name = this.identifier('the sync being looped in');
      const args = [];
      if (this.acceptPhrase('given')) {
        args.push(this.parseExpr());
        while (this.acceptPhrase('and')) args.push(this.parseExpr());
      }
      this.period('the loop-in');
      return { type: 'callstmt', name, args, line };
    }

    if (this.acceptPhrase('the', 'key', 'takeaway', 'is')) {
      const expr = this.parseExpr();
      this.period('the key takeaway');
      return { type: 'return', expr, line };
    }

    const t = this.peek();
    const shown = t.type === 'word' ? `"${t.value}"` : t.type === 'string' ? `"${t.value}"` : `"${t.type}"`;
    this.fail(`OUT OF SCOPE: ${shown} is not an approved action item. Please consult the README before innovating.`);
  }

  parseCompound(op, connector, verb, line) {
    const name = this.identifier(`the stakeholder being ${verb}d`);
    this.expectPhrase(`ALIGNMENT ISSUE: expected "${connector}" after "${verb} ${name}".`, connector);
    const expr = this.parseExpr();
    this.period(`the ${verb} initiative`);
    return { type: 'compound', op, name, expr, line };
  }

  parseStatementsUntil(stop, what) {
    const stmts = [];
    while (!this.atEnd() && !stop()) stmts.push(this.parseStatement());
    if (this.atEnd()) {
      this.fail(`MEETING RAN LONG: ${what} was opened and never closed. Someone always forgets to book the room properly.`);
    }
    return stmts;
  }

  /* ----- conditions & expressions ----- */

  parseCondition() {
    const line = this.line();
    const left = this.parseExpr();
    let op;
    if (this.acceptPhrase('is', 'not')) op = '!=';
    else if (this.acceptPhrase('is', 'at', 'least')) op = '>=';
    else if (this.acceptPhrase('is', 'at', 'most')) op = '<=';
    else if (this.acceptPhrase('is')) op = '==';
    else if (this.acceptPhrase('exceeds')) op = '>';
    else if (this.acceptPhrase('falls', 'short', 'of')) op = '<';
    else {
      this.fail(
        'VAGUE OKR: expected a measurable comparison ' +
        '("is", "is not", "exceeds", "falls short of", "is at least", "is at most").'
      );
    }
    const right = this.parseExpr();
    return { op, left, right, line };
  }

  parseExpr() { return this.parseAdditive(); }

  parseAdditive() {
    let left = this.parseMultiplicative();
    for (;;) {
      const line = this.line();
      if (this.acceptPhrase('plus') || this.acceptPhrase('combined', 'with')) {
        left = { type: 'bin', op: '+', left, right: this.parseMultiplicative(), line };
      } else if (this.acceptPhrase('minus') || this.acceptPhrase('net', 'of')) {
        left = { type: 'bin', op: '-', left, right: this.parseMultiplicative(), line };
      } else {
        return left;
      }
    }
  }

  parseMultiplicative() {
    let left = this.parsePrimary();
    for (;;) {
      const line = this.line();
      if (this.acceptPhrase('times') || this.acceptPhrase('scaled', 'by')) {
        left = { type: 'bin', op: '*', left, right: this.parsePrimary(), line };
      } else if (this.acceptPhrase('over') || this.acceptPhrase('split', 'across')) {
        left = { type: 'bin', op: '/', left, right: this.parsePrimary(), line };
      } else if (this.acceptPhrase('modulo')) {
        left = { type: 'bin', op: '%', left, right: this.parsePrimary(), line };
      } else {
        return left;
      }
    }
  }

  parsePrimary() {
    const t = this.peek();
    const line = this.line();
    if (!t) this.fail('CIRCLE BACK NEEDED: the memo ended mid-thought.');

    if (t.type === 'number') { this.next(); return { type: 'num', value: t.value, line }; }
    if (t.type === 'string') { this.next(); return { type: 'str', value: t.value, line }; }

    if (t.type === '[') {
      this.next();
      const expr = this.parseExpr();
      this.expectPunct(']', 'BRACKET CREEP: an opening "[" was never matched. Close out your workstreams.');
      return expr;
    }

    if (this.acceptPhrase('outcome', 'of')) {
      const name = this.identifier('the sync whose outcome you want');
      const args = [];
      if (this.acceptPhrase('given')) {
        args.push(this.parseExpr());
        while (this.acceptPhrase('and')) args.push(this.parseExpr());
      }
      return { type: 'call', name, args, line };
    }

    if (t.type === 'word') { this.next(); return { type: 'var', name: t.value, line }; }

    this.fail(`LOW-VALUE INPUT: unexpected "${t.type}" where a value should be. Bring solutions, not problems.`);
  }
}

/* ----------------------------------------------------------- interpreter */

class ReturnSignal {
  constructor(value) { this.value = value; }
}

function describe(v) {
  return typeof v === 'string' ? `the string "${v}"` : `the number ${v}`;
}

function display(v) {
  if (typeof v === 'string') return v;
  if (Number.isInteger(v)) return String(v);
  return String(Math.round(v * 1e9) / 1e9);
}

class Interpreter {
  constructor(options = {}) {
    this.maxSteps = options.maxSteps != null ? options.maxSteps : 1000000;
    this.maxDepth = options.maxDepth != null ? options.maxDepth : 200;
    this.steps = 0;
    this.depth = 0;
    this.output = [];
    this.funcs = new Map();
    this.globals = { vars: new Map(), parent: null };
  }

  tick(line) {
    if (++this.steps > this.maxSteps) {
      throw new SynergyError(
        `BURNOUT: this memo exceeded ${this.maxSteps.toLocaleString('en-US')} action items ` +
        'without shipping. Mandatory PTO has been enforced.',
        line
      );
    }
  }

  findScope(env, name) {
    for (let e = env; e; e = e.parent) {
      if (e.vars.has(name)) return e;
    }
    return null;
  }

  lookup(env, name, line) {
    const scope = this.findScope(env, name);
    if (!scope) {
      throw new SynergyError(
        `STAKEHOLDER NOT FOUND: "${name}" was never onboarded (or has been taken offline). Please loop in HR.`,
        line
      );
    }
    return scope.vars.get(name);
  }

  execProgram(program) {
    this.execBlock(program.body, this.globals);
  }

  execBlock(stmts, env) {
    for (const stmt of stmts) this.execStatement(stmt, env);
  }

  execStatement(stmt, env) {
    this.tick(stmt.line);
    switch (stmt.type) {
      case 'onboard': {
        if (this.findScope(env, stmt.name)) {
          throw new SynergyError(
            `ALREADY ONBOARDED: "${stmt.name}" has been onboarded once and remembers it vividly. ` +
            'Use "align" to re-align an existing stakeholder.',
            stmt.line
          );
        }
        env.vars.set(stmt.name, this.evalExpr(stmt.expr, env));
        return;
      }
      case 'assign': {
        const scope = this.findScope(env, stmt.name);
        if (!scope) {
          throw new SynergyError(
            `STAKEHOLDER NOT FOUND: cannot align "${stmt.name}" — they were never onboarded.`,
            stmt.line
          );
        }
        scope.vars.set(stmt.name, this.evalExpr(stmt.expr, env));
        return;
      }
      case 'compound': {
        const current = this.lookup(env, stmt.name, stmt.line);
        const operand = this.evalExpr(stmt.expr, env);
        const scope = this.findScope(env, stmt.name);
        scope.vars.set(stmt.name, this.binOp(stmt.op, current, operand, stmt.line));
        return;
      }
      case 'print':
        this.output.push(display(this.evalExpr(stmt.expr, env)));
        return;
      case 'discard':
        this.evalExpr(stmt.expr, env); // evaluated, then tabled indefinitely
        return;
      case 'noop':
        return;
      case 'offboard': {
        const scope = this.findScope(env, stmt.name);
        if (!scope) {
          throw new SynergyError(
            `STAKEHOLDER NOT FOUND: cannot take "${stmt.name}" offline — they were never online.`,
            stmt.line
          );
        }
        scope.vars.delete(stmt.name);
        return;
      }
      case 'if': {
        if (this.evalCondition(stmt.cond, env)) this.execBlock(stmt.thenBody, env);
        else this.execBlock(stmt.elseBody, env);
        return;
      }
      case 'while': {
        for (;;) {
          this.tick(stmt.line);
          let go = this.evalCondition(stmt.cond, env);
          if (stmt.until) go = !go;
          if (!go) break;
          this.execBlock(stmt.body, env);
        }
        return;
      }
      case 'funcdef': {
        if (this.funcs.has(stmt.name)) {
          throw new SynergyError(
            `DOUBLE-BOOKED: a sync called "${stmt.name}" is already on the calendar.`,
            stmt.line
          );
        }
        this.funcs.set(stmt.name, stmt);
        return;
      }
      case 'callstmt':
        this.callSync(stmt.name, stmt.args, env, stmt.line);
        return;
      case 'return':
        throw new ReturnSignal(this.evalExpr(stmt.expr, env));
      default:
        throw new SynergyError(`INTERNAL RESTRUCTURING: unknown statement "${stmt.type}".`, stmt.line);
    }
  }

  callSync(name, argExprs, env, line) {
    const fn = this.funcs.get(name);
    if (!fn) {
      throw new SynergyError(
        `SYNC NOT FOUND: no sync called "${name}" is on anyone's calendar. Schedule it first.`,
        line
      );
    }
    if (argExprs.length !== fn.params.length) {
      throw new SynergyError(
        `CALENDAR CONFLICT: the sync "${name}" involves ${fn.params.length} stakeholder(s), ` +
        `but ${argExprs.length} were looped in.`,
        line
      );
    }
    if (++this.depth > this.maxDepth) {
      this.depth--;
      throw new SynergyError(
        `ORG CHART EXCEEDED: syncs nested more than ${this.maxDepth} levels deep. This is why nothing ships.`,
        line
      );
    }
    const local = { vars: new Map(), parent: this.globals };
    fn.params.forEach((p, k) => local.vars.set(p, this.evalExpr(argExprs[k], env)));
    try {
      this.execBlock(fn.body, local);
      return { hasValue: false, value: 0 };
    } catch (signal) {
      if (signal instanceof ReturnSignal) return { hasValue: true, value: signal.value };
      throw signal;
    } finally {
      this.depth--;
    }
  }

  evalCondition(cond, env) {
    const a = this.evalExpr(cond.left, env);
    const b = this.evalExpr(cond.right, env);
    switch (cond.op) {
      case '==': return a === b;
      case '!=': return a !== b;
      default: {
        if (typeof a !== 'number' || typeof b !== 'number') {
          throw new SynergyError(
            `APPLES TO OKRS: cannot compare ${describe(a)} with ${describe(b)} on a numeric axis.`,
            cond.line
          );
        }
        switch (cond.op) {
          case '>': return a > b;
          case '<': return a < b;
          case '>=': return a >= b;
          case '<=': return a <= b;
        }
      }
    }
  }

  binOp(op, a, b, line) {
    if (op === '+') {
      if (typeof a === 'string' || typeof b === 'string') return display(a) + display(b);
      return a + b;
    }
    if (typeof a !== 'number' || typeof b !== 'number') {
      throw new SynergyError(
        `ALIGNMENT ISSUE: this operation requires two numbers, but received ${describe(a)} and ${describe(b)}.`,
        line
      );
    }
    switch (op) {
      case '-': return a - b;
      case '*': return a * b;
      case '/':
        if (b === 0) {
          throw new SynergyError('BUDGET ERROR: attempted to split across zero. Finance has been looped in.', line);
        }
        return a / b;
      case '%':
        if (b === 0) {
          throw new SynergyError('BUDGET ERROR: attempted a modulo by zero. There is nothing left to redistribute.', line);
        }
        return a % b;
      default:
        throw new SynergyError(`INTERNAL RESTRUCTURING: unknown operator "${op}".`, line);
    }
  }

  evalExpr(expr, env) {
    switch (expr.type) {
      case 'num': return expr.value;
      case 'str': return expr.value;
      case 'var': return this.lookup(env, expr.name, expr.line);
      case 'bin':
        return this.binOp(expr.op, this.evalExpr(expr.left, env), this.evalExpr(expr.right, env), expr.line);
      case 'call': {
        const result = this.callSync(expr.name, expr.args, env, expr.line);
        if (!result.hasValue) {
          throw new SynergyError(
            `POINTLESS MEETING: the sync "${expr.name}" adjourned without a key takeaway, ` +
            'yet its outcome was expected. Relatable, but not executable.',
            expr.line
          );
        }
        return result.value;
      }
      default:
        throw new SynergyError(`INTERNAL RESTRUCTURING: unknown expression "${expr.type}".`, expr.line);
    }
  }
}

/* ------------------------------------------------------------------- api */

function run(source, options = {}) {
  const { title, body } = splitHeader(source);
  const tokens = tokenize(body);
  const program = new Parser(tokens).parseProgram();
  const interp = new Interpreter(options);
  try {
    interp.execProgram(program);
  } catch (signal) {
    if (signal instanceof ReturnSignal) {
      throw new SynergyError(
        'TAKEAWAY WITHOUT CONTEXT: "the key takeaway is" only means something inside a sync.'
      );
    }
    throw signal;
  }
  return {
    title,
    signoff: program.signoff,
    output: interp.output.join('\n'),
    steps: interp.steps,
  };
}

const SYNERGY = { run, tokenize, SynergyError };

if (typeof module !== 'undefined' && module.exports) module.exports = SYNERGY;
if (typeof globalThis !== 'undefined') globalThis.SYNERGY = SYNERGY;

/* ------------------------------------------------------------------- cli */

if (typeof require !== 'undefined' && typeof module !== 'undefined' && require.main === module) {
  const fs = require('fs');
  const file = process.argv[2];
  if (!file) {
    console.error('usage: node synergy.js <program.memo>');
    process.exit(2);
  }
  let source;
  try {
    source = fs.readFileSync(file, 'utf8');
  } catch (e) {
    console.error(`LOST IN THE SHUFFLE: could not open "${file}". Was it ever actually sent?`);
    process.exit(2);
  }
  try {
    const result = run(source);
    if (result.output) console.log(result.output);
  } catch (e) {
    if (e instanceof SynergyError) {
      console.error(`\n  📎 ${e.message}\n`);
      process.exit(1);
    }
    throw e;
  }
}
