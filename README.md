# ctrim

Conversation Trimmer drops the oldest messages from a chat JSON file until the estimated token count is under a ceiling. It keeps system messages by default and uses a word/character heuristic so it works without a tokenizer dependency.

Run it with Node 22 and the built-in TypeScript stripper:

```sh
node --experimental-strip-types src/cli.ts chat.json --max-tokens 3000
```

Pass `--drop-system` to allow system messages to be removed and `--pretty` to indent the JSON output.
