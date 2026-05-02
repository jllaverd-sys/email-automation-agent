/**
 * Google OAuth2 authentication for the Gmail API.
 *
 * SETUP — do this once before running the agent:
 *
 * 1. Go to https://console.cloud.google.com/
 * 2. Create a project (or select an existing one).
 * 3. Enable the Gmail API:
 *      APIs & Services → Enable APIs → search "Gmail API" → Enable
 * 4. Create OAuth credentials:
 *      APIs & Services → Credentials → Create Credentials → OAuth client ID
 *      Application type: Desktop app
 *      Download the JSON and save it as "credentials.json" in the project root.
 * 5. Add your Gmail address as a test user (while the app is in Testing mode):
 *      APIs & Services → OAuth consent screen → Test users → Add users
 * 6. Run the agent once — it will print a URL, open it in your browser,
 *    grant access, and the callback will save token.json automatically.
 *
 * After the first run, token.json is reused and auto-refreshed.
 */

import { google } from 'googleapis';
import { readFile, writeFile } from 'fs/promises';
import { createServer } from 'http';
import { URL } from 'url';

const CREDENTIALS_PATH = 'credentials.json';
const TOKEN_PATH = 'token.json';
const REDIRECT_PORT = 3000;
const REDIRECT_URI = `http://localhost:${REDIRECT_PORT}`;

// Scopes required by the three Gmail service functions.
// Widen only if you add new operations.
const SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.modify',
];

/**
 * Returns an authenticated OAuth2 client.
 * Loads saved tokens from token.json when available;
 * otherwise runs the browser-based consent flow.
 */
export async function getAuthenticatedClient() {
  let credentials;
  try {
    credentials = JSON.parse(await readFile(CREDENTIALS_PATH, 'utf-8'));
  } catch {
    throw new Error(
      'credentials.json not found. See setup instructions in services/auth.js.'
    );
  }

  const { client_id, client_secret } =
    credentials.installed ?? credentials.web ?? {};

  if (!client_id || !client_secret) {
    throw new Error(
      'credentials.json is malformed. Download it again from Google Cloud Console.'
    );
  }

  const oauth2Client = new google.auth.OAuth2(
    client_id,
    client_secret,
    REDIRECT_URI
  );

  // Persist refreshed tokens automatically so the agent never re-authenticates
  oauth2Client.on('tokens', async (fresh) => {
    let saved = {};
    try {
      saved = JSON.parse(await readFile(TOKEN_PATH, 'utf-8'));
    } catch { /* token.json may not exist yet */ }
    await saveTokens({ ...saved, ...fresh });
  });

  try {
    const saved = JSON.parse(await readFile(TOKEN_PATH, 'utf-8'));
    oauth2Client.setCredentials(saved);
    return oauth2Client;
  } catch {
    return runConsentFlow(oauth2Client);
  }
}

async function runConsentFlow(oauth2Client) {
  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent', // force refresh_token to be returned every time
  });

  console.log('\nOpen the following URL in your browser to authorize the agent:\n');
  console.log(authUrl);
  console.log(`\nWaiting for OAuth callback on http://localhost:${REDIRECT_PORT} ...\n`);

  const code = await waitForAuthCode();
  const { tokens } = await oauth2Client.getToken(code);
  oauth2Client.setCredentials(tokens);
  await saveTokens(tokens);
  console.log('Authorization complete. Tokens saved to token.json.\n');
  return oauth2Client;
}

function waitForAuthCode() {
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      const parsed = new URL(req.url, `http://localhost:${REDIRECT_PORT}`);
      const code = parsed.searchParams.get('code');
      const error = parsed.searchParams.get('error');

      if (code) {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end('<h2>Authorization successful — you can close this tab.</h2>');
        server.close();
        resolve(code);
      } else {
        res.writeHead(400, { 'Content-Type': 'text/html' });
        res.end(`<h2>Authorization failed: ${error ?? 'unknown error'}</h2>`);
        server.close();
        reject(new Error(`OAuth error: ${error ?? 'unknown'}`));
      }
    });

    server.listen(REDIRECT_PORT);
    server.on('error', reject);
  });
}

async function saveTokens(tokens) {
  await writeFile(TOKEN_PATH, JSON.stringify(tokens, null, 2));
}
