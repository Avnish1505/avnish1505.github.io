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

export type CaseKey = 'done' | 'absent' | 'unwired' | 'stub';
export const cases: { key: CaseKey; label: string; code: string; missing: boolean; what: string }[] = [
  {
    key: 'absent',
    label: 'Check left out',
    code: file(login),
    missing: true,
    what: 'The agent called validate_token and never wrote it.',
  },
  {
    key: 'unwired',
    label: 'Check never called',
    code: file(check, login.replace('    if not validate_token(token):\n        raise PermissionError("bad token")\n', '')),
    missing: true,
    what: 'validate_token exists and nothing calls it, so any token gets a session.',
  },
  {
    key: 'stub',
    label: 'Check is hollow',
    code: file(check.replace('hmac.compare_digest(sign(token.payload), token.sig)', 'True'), login),
    missing: true,
    what: 'validate_token is defined and called, and it accepts everything.',
  },
  {
    key: 'done',
    label: 'Finished',
    code: file(check, login),
    missing: false,
    what: 'Both functions are written and the check runs before the session starts.',
  },
];
