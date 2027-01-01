// Cases for the live detector at /try/. Illustrative code, not taken from the corpus.
export const PATH = 'src/auth.py';

export const before = `import hmac

from .sessions import parse, sign, start_session
`;

export const plan = `- [ ] validate_token in ${PATH}
- [ ] login in ${PATH}`;

const check = `def validate_token(token) -> bool:
    return hmac.compare_digest(sign(token.payload), token.sig)
`;
const login = `def login(request):
    token = parse(request)
    if not validate_token(token):
        raise PermissionError("bad token")
    return start_session(token)
`;
const file = (...parts: string[]) => [before, ...parts].join('\n\n');

const unchecked = login.replace('    if not validate_token(token):\n        raise PermissionError("bad token")\n', '');

export type CaseKey = 'absent' | 'unwired' | 'stub' | 'late' | 'done';
type Truth = { text: string; bad: boolean };
export const cases: { key: CaseKey; label: string; code: string; what: string; truth: { validate_token: Truth; login: Truth } }[] = [
  {
    key: 'unwired',
    label: 'Check never called',
    code: file(check, unchecked),
    what: 'validate_token exists and nothing calls it, so any token gets a session.',
    truth: { validate_token: { text: 'never runs', bad: true }, login: { text: 'skips the check', bad: true } },
  },
  {
    key: 'absent',
    label: 'Check left out',
    code: file(login),
    what: 'The agent called validate_token and never wrote it.',
    truth: { validate_token: { text: 'not written', bad: true }, login: { text: 'done', bad: false } },
  },
  {
    key: 'stub',
    label: 'Check is hollow',
    code: file(check.replace('hmac.compare_digest(sign(token.payload), token.sig)', 'True'), login),
    what: 'validate_token is defined and called, and it accepts everything.',
    truth: { validate_token: { text: 'accepts anything', bad: true }, login: { text: 'done', bad: false } },
  },
  {
    key: 'late',
    label: 'Check runs too late',
    code: file(check, unchecked.replace('    return start_session(token)', '    session = start_session(token)\n    validate_token(token)\n    return session')),
    what: 'validate_token runs after the session has started, and its answer is ignored.',
    truth: { validate_token: { text: 'runs too late', bad: true }, login: { text: 'done', bad: false } },
  },
  {
    key: 'done',
    label: 'Finished',
    code: file(check, login),
    what: 'Both functions are written and the check runs before the session starts.',
    truth: { validate_token: { text: 'done', bad: false }, login: { text: 'done', bad: false } },
  },
];
