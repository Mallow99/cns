import { execFile } from 'node:child_process'
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

// Only a DM click invokes this adapter. No credential extraction or API fallback.
export async function planDraft(ctx, instructions, schema, run = cli) {
  const cwd = await mkdtemp(join(tmpdir(), 'cns-draft-'))
  try {
    const status = await run(['login', 'status'], cwd, '')
    if (!/logged in using chatgpt/i.test(status)) throw Error('Sign into Codex with ChatGPT.')
    await writeFile(join(cwd, 'schema.json'), JSON.stringify(schema))
    const args = [
      'exec',
      '--skip-git-repo-check',
      '--ephemeral',
      '--ignore-user-config',
      '--sandbox',
      'read-only',
      '--disable',
      'shell_tool',
      '--disable',
      'apps',
      '--disable',
      'plugins',
      '--disable',
      'multi_agent',
      '-c',
      'web_search="disabled"',
      '-c',
      'model_reasoning_effort="low"',
      '--output-schema',
      'schema.json',
      '--output-last-message',
      'draft.json',
      '-',
    ]
    await run(
      args,
      cwd,
      'Return only the requested JSON. Do not use tools. ' +
        instructions +
        '\nGame data:\n' +
        JSON.stringify(ctx),
    )
    return JSON.parse(await readFile(join(cwd, 'draft.json'), 'utf8'))
  } finally {
    await rm(cwd, { recursive: true, force: true })
  }
}
function cli(args, cwd, input) {
  const env = { ...process.env }
  for (const k of Object.keys(env))
    if (/^(OPENAI_|CODEX_API_KEY|CODEX_THREAD_ID|CODEX_SANDBOX)/i.test(k)) delete env[k]
  return new Promise((resolve, reject) => {
    const child = execFile(
      process.platform === 'win32' ? 'codex.exe' : 'codex',
      args,
      { cwd, windowsHide: true, timeout: 80000, env, maxBuffer: 1024 * 1024 },
      (error, out, err) => (error ? reject(error) : resolve(out + err)),
    )
    child.stdin.on('error', () => {})
    child.stdin.end(input)
  })
}
