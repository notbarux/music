import { execFileSync, spawnSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const packagePath = resolve(projectRoot, 'package.json')

const git = (args, options = {}) =>
  execFileSync('git', args, {
    cwd: projectRoot,
    stdio: 'inherit',
    ...options,
  })

// The release build and its commit are intentionally restricted to main.
const currentBranch = execFileSync('git', ['branch', '--show-current'], {
  cwd: projectRoot,
  encoding: 'utf8',
}).trim()
if (currentBranch !== 'main') {
  throw new Error(`npm run build must be run on main (current branch: "${currentBranch || 'detached HEAD'}").`)
}

const packageJson = JSON.parse(await readFile(packagePath, 'utf8'))
const currentVersion = packageJson.version
const versionParts = currentVersion.match(/^(\d+)\.(\d+)\.(\d+)$/)

if (!versionParts) {
  throw new Error(`Invalid package version "${currentVersion}". Expected x.y.z.`)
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

// Discard any staged, unstaged or build-generated change to this file.
git(['restore', '--source=HEAD', '--staged', '--worktree', '--', 'docs/CNAME'])

// Stage every other change (including generated build output), but never docs/CNAME.
git(['add', '--all', '--', '.', ':(exclude)docs/CNAME'])

const commitTitle = `feat: new version ${nextVersion}`
console.log(`\nCreating commit: ${commitTitle}\n`)

const commit = spawnSync('git', ['commit', '-m', commitTitle], {
  cwd: projectRoot,
  stdio: 'inherit',
})

if (commit.error) throw commit.error
if (commit.status !== 0) {
  throw new Error('Build succeeded, but the commit failed. Check the staged changes and Git identity.')
}

console.log(`\\nCreated: ${commitTitle}`)
