# Email Automation Agent

Node.js agent that reads, replies to, and manages Gmail messages via the Gmail API.

## Project structure

```
email-automation-agent/
├── src/
│   └── index.js          # Entry point
├── services/
│   ├── auth.js           # OAuth2 flow + token management
│   └── gmailService.js   # getUnreadEmails / sendReply / markAsRead
├── utils/
│   └── validateEnv.js    # Environment variable validation
├── credentials.json      # ← you create this (see setup below)
├── token.json            # ← auto-generated on first run
├── .env                  # ← copy from .env.example
└── package.json
```

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Create a Google Cloud project and enable the Gmail API

1. Go to [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project (or select an existing one).
3. Navigate to **APIs & Services → Library**, search for **Gmail API**, and click **Enable**.

### 3. Create OAuth 2.0 credentials

1. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**.
2. If prompted, configure the OAuth consent screen first:
   - User type: **External**
   - Fill in the app name and your email, leave the rest blank.
   - Add the scope `https://mail.google.com/` (or the three granular scopes in `auth.js`).
   - Under **Test users**, add the Gmail address the agent will use.
3. Back in Create Credentials, choose **Application type: Desktop app**.
4. Download the JSON file and save it as **`credentials.json`** in the project root.

### 4. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` and add any agent-specific values (see `.env.example` for details).

### 5. Run the agent (first run)

```bash
npm start
```

On the first run the agent prints an authorization URL. Open it in your browser,
sign in with the Gmail account you added as a test user, and grant access.
The callback automatically saves `token.json` — subsequent runs skip the browser step.

## Available Gmail service functions

| Function | Description |
|---|---|
| `getUnreadEmails(maxResults?)` | Returns unread messages as Gmail Message objects |
| `sendReply(to, subject, body)` | Sends a plain-text email from the authenticated account |
| `markAsRead(messageId)` | Removes the UNREAD label from a message |

Import them from `services/gmailService.js` and wire them into `src/index.js`.

## Scripts

| Command | Description |
|---|---|
| `npm start` | Run the agent |
| `npm run dev` | Run with `--watch` (auto-restart on file changes) |

## Security notes

- `credentials.json` and `token.json` are in `.gitignore` — never commit them.
- Tokens are refreshed automatically; the browser flow only runs once.
- Use the narrowest OAuth scopes your use case requires (see `SCOPES` in `services/auth.js`).
