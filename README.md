# ctrim

Conversation Trimmer drops the oldest messages from a chat JSON file until the estimated token count is under a ceiling.

```sh
node --experimental-strip-types src/cli.ts chat.json --max-tokens 3000
```
