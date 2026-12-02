import { errorCode, joinedRoom, makeWorld, snap } from './testkit.ts';

describe('POST /account/signup', () => {
  it('requires the 13+ confirmation and never stores it', async () => {
    const w = makeWorld();
    const g = w.caller('g');
    const res = await w.call(g, 'POST', '/account/signup', { email: 'g@x.com', password: 'longpass1', nickname: 'Gus', over13: false });
    expect(errorCode(res)).toBe('AGE_NOT_CONFIRMED');
    expect(w.accounts.users.get('g')!.email).toBeNull();
  });

  it('converts the guest in place (same uid) and saves the nickname', async () => {
    const w = makeWorld();
    const g = w.caller('g');
    const res = await w.call(g, 'POST', '/account/signup', { email: 'g@x.com', password: 'longpass1', nickname: 'Gus', over13: true });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ needsConfirmation: true });
    expect(w.accounts.users.get('g')!.email).toBe('g@x.com');
    expect(w.accounts.nicknames.get('g')).toBe('Gus');
    expect(JSON.stringify(w.accounts.users.get('g'))).not.toContain('over13');
  });

  it('validates email, password, nickname and duplicates', async () => {
    const w = makeWorld();
    w.accounts.addAccount('other', 'taken@x.com', 'pw123456');
    const g = w.caller('g');
    const base = { email: 'g@x.com', password: 'longpass1', nickname: 'Gus', over13: true };
    expect(errorCode(await w.call(g, 'POST', '/account/signup', { ...base, email: 'nope' }))).toBe('BAD_EMAIL');
    expect(errorCode(await w.call(g, 'POST', '/account/signup', { ...base, password: 'short' }))).toBe('WEAK_PASSWORD');
    expect(errorCode(await w.call(g, 'POST', '/account/signup', { ...base, nickname: '' }))).toBe('BAD_NICKNAME');
    expect(errorCode(await w.call(g, 'POST', '/account/signup', { ...base, email: 'taken@x.com' }))).toBe('EMAIL_TAKEN');
    expect(errorCode(await w.call(w.caller('acc', false), 'POST', '/account/signup', base))).toBe('NOT_GUEST');
  });
});

describe('POST /account/password-reset', () => {
  it('always answers 200 but only mails confirmed accounts', async () => {
    const w = makeWorld();
    w.accounts.addAccount('a', 'a@x.com', 'pw123456', true);
    w.accounts.addAccount('b', 'b@x.com', 'pw123456', false);
    const p = w.caller('p');
    for (const email of ['a@x.com', 'b@x.com', 'nobody@x.com', 'bad']) {
      expect((await w.call(p, 'POST', '/account/password-reset', { email })).status).toBe(200);
    }
    expect(w.accounts.resetsSent).toEqual(['a@x.com']);
  });

  it('sends the player to the set-a-new-password screen', async () => {
    const w = makeWorld();
    w.accounts.addAccount('a', 'a@x.com', 'pw123456', true);
    await w.call(w.caller('p'), 'POST', '/account/password-reset', { email: 'a@x.com' });
    expect(w.accounts.resetRedirects).toHaveLength(1);
    expect(w.accounts.resetRedirects[0]).toMatch(/\/account\/reset$/);
  });
});

describe('GET /me and PUT /me/nickname', () => {
  it('guests get a minimal view; accounts get stats and history', async () => {
    const w = makeWorld();
    expect((await w.call(w.caller('g'), 'GET', '/me')).body).toMatchObject({ kind: 'guest', emailConfirmed: false });
    w.accounts.addAccount('a', 'a@x.com', 'pw123456', true);
    w.accounts.nicknames.set('a', 'Ana');
    const me = (await w.call(w.caller('a', false), 'GET', '/me')).body;
    expect(me).toMatchObject({ kind: 'account', email: 'a@x.com', emailConfirmed: true, nickname: 'Ana', stats: { played: 0 }, history: [] });
  });

  it('only accounts can set a nickname, and it is validated', async () => {
    const w = makeWorld();
    expect(errorCode(await w.call(w.caller('g'), 'PUT', '/me/nickname', { nickname: 'Gus' }))).toBe('NOT_ACCOUNT');
    w.accounts.addAccount('a', 'a@x.com', 'pw123456');
    const a = w.caller('a', false);
    expect(errorCode(await w.call(a, 'PUT', '/me/nickname', { nickname: '' }))).toBe('BAD_NICKNAME');
    expect((await w.call(a, 'PUT', '/me/nickname', { nickname: 'Ana' })).status).toBe(200);
    expect(w.accounts.nicknames.get('a')).toBe('Ana');
  });
});

describe('DELETE /me', () => {
  it('refuses guests and wrong passwords, rate limits, then deletes after leaving rooms', async () => {
    const w = makeWorld();
    expect(errorCode(await w.call(w.caller('g'), 'DELETE', '/me', { password: 'x' }))).toBe('NOT_ACCOUNT');

    w.accounts.addAccount('host-uid', 'ana@x.com', 'rightpass1', true);
    const { roomId, host } = await joinedRoom(w);
    const me = { ...host, isAnonymous: false };
    expect(errorCode(await w.call(me, 'DELETE', '/me', { password: 'wrong' }))).toBe('WRONG_PASSWORD');
    expect(w.accounts.deleted).toEqual([]);

    const res = await w.call(me, 'DELETE', '/me', { password: 'rightpass1' });
    expect(res.status).toBe(204);
    expect(w.accounts.deleted).toEqual(['host-uid']);
    expect(snap({ status: 200, body: { snapshot: w.broadcaster.sent.at(-1)!.snapshot } })).toMatchObject({ roomId, status: 'closed' });
  });

  it('rate limits password attempts', async () => {
    const w = makeWorld();
    w.accounts.addAccount('a', 'a@x.com', 'rightpass1');
    const a = w.caller('a', false);
    for (let i = 0; i < 5; i++) expect(errorCode(await w.call(a, 'DELETE', '/me', { password: 'nope' }))).toBe('WRONG_PASSWORD');
    expect(errorCode(await w.call(a, 'DELETE', '/me', { password: 'rightpass1' }))).toBe('RATE_LIMITED');
  });
});
