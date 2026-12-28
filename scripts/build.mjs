import { execFileSync, spawnSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const packagePath = resolve(projectRoot, 'package.json')

const packageJson = JSON.parse(await readFile(packagePath, 'utf8'))
const currentVersion = packageJson.version
const versionParts = packageJson.version.match(/^(\d+)\.(\d+)\.(\d+)$/)

if (!versionParts) {
  throw new Error(`Invalid package version "${packageJson.version}". Expected x.y.z.`)
}

const [major, minor, patch] = versionParts.slice(1).map(Number)
const nextVersion = `${major}.${minor}.${patch + 1}`
packageJson.version = nextVersion

await writeFile(packagePath, `${JSON.stringify(packageJson, null, 2)}\n`, 'utf8')
console.log(`\nVersion: ${currentVersion} -> ${nextVersion}\n`)

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const build = spawnSync(npmCommand, ['run', 'build:app'], {
  cwd: projectRoot,
  stdio: 'inherit',
  shell: process.platform === 'win32',
})

if (build.error) throw build.error
if (build.status !== 0) {
  process.exit(build.status ?? 1)
}

const commitTitle = `feat: new version ${nextVersion}`
console.log(`\nCommit title: ${commitTitle}`)

try {
  execFileSync('git', ['rev-parse', '--is-inside-work-tree'], {
    cwd: projectRoot,
    stdio: 'ignore',
  })
} catch {
  console.warn('Git repository not detected; version was updated but no commit was created.')
  process.exit(0)
}

if (process.env.CI === 'true') {
  console.log('CI environment detected; automatic local commit skipped.')
  process.exit(0)
}

const currentBranch = execFileSync('git', ['branch', '--show-current'], {
  cwd: projectRoot,
  encoding: 'utf8',
}).trim()

if (currentBranch !== 'main') {
  throw new Error(`Version commits are allowed only on main (current branch: "${currentBranch || 'detached HEAD'}").`)
}

const commit = spawnSync(
  'git',
  ['commit', '--only', '-m', commitTitle, '--', 'package.json'],
  { cwd: projectRoot, stdio: 'inherit' },
)

if (commit.error) throw commit.error
if (commit.status !== 0) {
  throw new Error('Build succeeded, but the version commit failed. Check your Git identity and repository state.')
}
