/** GitHub as far as the two functions ask it, for the emulators. Its accounts and tokens are made up. */
import http from 'node:http';

export const PORT = 5393;
export const SECRET = 'made-up-for-the-emulator';
/** A sign-in's code is the account's word here; its token is that with `ghu_stand_in_` before it. */
const ACCOUNTS: Record<string, { id: number; login: string }> = { owner: { id: 7, login: 'owner' }, second: { id: 9, login: 'second' }, stranger: { id: 8, login: 'stranger' } };
const TOKEN = 'ghu_stand_in_';

const account = (token: unknown) => (typeof token === 'string' && token.startsWith(TOKEN) ? ACCOUNTS[token.slice(TOKEN.length)] : undefined);

export function standInGitHub(clientId: string): http.Server {
  const basic = `Basic ${Buffer.from(`${clientId}:${SECRET}`).toString('base64')}`;
  return http.createServer(async (request, response) => {
    let text = '';
    for await (const part of request) text += part;
    const body = JSON.parse(text || '{}') as { client_secret?: string; code?: string; access_token?: string };
    const send = (status: number, answer: unknown) => { response.writeHead(status, { 'Content-Type': 'application/json' }); response.end(JSON.stringify(answer)); };
    const what = `${request.method} ${request.url}`;
    if (what === 'POST /login/oauth/access_token') return send(200, body.client_secret === SECRET && ACCOUNTS[body.code ?? ''] ? { access_token: TOKEN + body.code, expires_in: 28800 } : { error: 'bad_verification_code' });
    if (what === 'GET /user') {
      const user = account(request.headers.authorization?.replace(/^Bearer /, ''));
      return user ? send(200, user) : send(401, {});
    }
    if (request.url !== `/applications/${clientId}/token`) return send(404, {});
    if (request.headers.authorization !== basic) return send(401, {});
    if (request.method === 'DELETE') return void response.writeHead(204).end();
    const user = account(body.access_token);
    return user ? send(200, { user }) : send(404, {});
  });
}
