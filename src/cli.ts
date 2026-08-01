#!/usr/bin/env -S node --experimental-strip-types
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { parseConversation } from './tokens.ts';
import { trimConversation } from './trim.ts';

export interface CliIo {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
}

export interface CliOptions {
  file: string;
  maxTokens: number;
  preserveSystem: boolean;
  pretty: boolean;
  help: boolean;
}

const USAGE = 'usage: ctrim <chat.json> --max-tokens <n> [--drop-system] [--pretty]';

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = { file: '', maxTokens: 0, preserveSystem: true, pretty: false, help: false };
  const rest: string[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--drop-system') {
      options.preserveSystem = false;
    } else if (arg === '--pretty') {
      options.pretty = true;
    } else if (arg === '--max-tokens') {
      const value = argv[index + 1];
      if (value === undefined) throw new Error('--max-tokens needs a value');
      options.maxTokens = Number(value);
      index += 1;
    } else if (arg.startsWith('--max-tokens=')) {
      options.maxTokens = Number(arg.slice('--max-tokens='.length));
    } else if (arg.startsWith('-')) {
      throw new Error(`unknown flag: ${arg}`);
    } else {
      rest.push(arg);
    }
  }
  if (options.help) return options;
  if (rest.length !== 1) throw new Error('expected one conversation file');
  if (!Number.isInteger(options.maxTokens) || options.maxTokens < 0) {
    throw new Error('--max-tokens must be a non-negative integer');
  }
  options.file = rest[0];
  return options;
}

const defaultIo: CliIo = {
  stdout: (text) => process.stdout.write(text),
  stderr: (text) => process.stderr.write(text),
};

export async function run(argv: string[], io: CliIo = defaultIo): Promise<number> {
  try {
    const options = parseArgs(argv);
    if (options.help) {
      io.stdout(`${USAGE}\n`);
      return 0;
    }
    const raw = await readFile(options.file, 'utf8');
    const conversation = parseConversation(JSON.parse(raw));
    const result = trimConversation(conversation, {
      maxTokens: options.maxTokens,
      preserveSystem: options.preserveSystem,
    });
    const output = options.pretty ? JSON.stringify(result.conversation, null, 2) : JSON.stringify(result.conversation);
    io.stdout(`${output}\n`);
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    io.stderr(`ctrim: ${message}\n`);
    return 1;
  }
}

const entry = process.argv[1];
if (entry !== undefined && import.meta.url === pathToFileURL(entry).href) {
  const code = await run(process.argv.slice(2));
  process.exitCode = code;
}
