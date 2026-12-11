import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { agentLines } from '../site/lib/agent-lines';

const urls = { mcpb: 'https://example.test/x.mcpb', mcpUrl: 'http://127.0.0.1:1/mcp' };
const line = (cmd: { command: string; args: string[] }, platform: string, id: string) => agentLines(cmd, platform, urls).find((l) => l.id === id)!;

// A small PowerShell-style parser: single-quoted words with '' for a quote, split on spaces between them.
const parsePs = (s: string) => [...s.matchAll(/'((?:[^']|'')*)'/g)].map((m) => m[1].replaceAll("''", "'"));

test('a Windows command with a quote in its path round-trips', () => {
  const cmd = { command: "C:\\Users\\Ann O'Brien\\AppData\\Local\\Mera News\\current\\node\\node.exe", args: ["C:\\Users\\Ann O'Brien\\AppData\\Local\\Mera News\\current\\server\\server.cjs", 'mcp'] };
  const text = line(cmd, 'win32', 'codex').text;
  assert.deepEqual(parsePs(text.slice(text.indexOf('-- ') + 3)), [cmd.command, ...cmd.args]);
});

test('a POSIX command with a quote and a space round-trips through sh', { skip: process.platform === 'win32' }, () => {
  const cmd = { command: "/Users/ann o'brien/.mera-news/mera-news", args: ['mcp'] };
  const text = line(cmd, 'darwin', 'claude-code').text;
  const L = text.slice(text.indexOf('-- ') + 3);
  const out = execFileSync('/bin/sh', ['-c', 'printf "%s\\n" ' + L], { encoding: 'utf8' });
  assert.deepEqual(out.trimEnd().split('\n'), [cmd.command, ...cmd.args]);
});

test('the Cursor text is the config as JSON', () => {
  const cmd = { command: '/a b/mera-news', args: ['mcp'] };
  assert.deepEqual(JSON.parse(line(cmd, 'linux', 'cursor').text), { mcpServers: { 'mera-news': cmd } });
});

test('without a command only the lines that need none remain, and none carries a token', () => {
  const ls = agentLines(null, 'linux', urls);
  assert.deepEqual(ls.map((l) => l.id), ['desktop', 'other']);
  assert.ok(ls.every((l) => !/Bearer [^<]/.test(l.text)));
});
