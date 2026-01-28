#!/usr/bin/env node
/**
 * skylily-changelog v1.0.0
 * Generate changelog from git commits
 */

import { execSync } from 'child_process';
import { writeFileSync, existsSync, readFileSync } from 'fs';

const c = { reset: '\x1b[0m', bright: '\x1b[1m', dim: '\x1b[2m', green: '\x1b[32m', cyan: '\x1b[36m', magenta: '\x1b[35m' };

interface Commit {
  hash: string;
  type: string;
  scope: string;
  message: string;
  date: string;
}

function getCommits(since?: string): Commit[] {
  const range = since ? `${since}..HEAD` : 'HEAD~50..HEAD';
  const format = '%H|%s|%ad';
  
  try {
    const log = execSync(`git log ${range} --pretty=format:"${format}" --date=short`, { encoding: 'utf8' });
    return log.trim().split('\n').filter(Boolean).map(line => {
      const [hash, subject, date] = line.split('|');
      const match = subject.match(/^(\w+)(?:\(([^)]+)\))?: (.+)$/);
      if (match) {
        return { hash: hash.slice(0, 7), type: match[1], scope: match[2] || '', message: match[3], date };
      }
      return { hash: hash.slice(0, 7), type: 'other', scope: '', message: subject, date };
    });
  } catch {
    return [];
  }
}

function generateChangelog(commits: Commit[], version: string): string {
  const groups: Record<string, Commit[]> = {
    feat: [], fix: [], docs: [], refactor: [], test: [], chore: [], other: []
  };
  
  for (const c of commits) {
    const key = groups[c.type] ? c.type : 'other';
    groups[key].push(c);
  }
  
  const titles: Record<string, string> = {
    feat: '✨ Features', fix: '🐛 Bug Fixes', docs: '📚 Documentation',
    refactor: '♻️ Refactoring', test: '🧪 Tests', chore: '🔧 Chores', other: '📝 Other'
  };
  
  let md = `# Changelog\n\n## [${version}] - ${new Date().toISOString().split('T')[0]}\n\n`;
  
  for (const [type, title] of Object.entries(titles)) {
    if (groups[type]?.length > 0) {
      md += `### ${title}\n\n`;
      for (const c of groups[type]) {
        const scope = c.scope ? `**${c.scope}:** ` : '';
        md += `- ${scope}${c.message} (${c.hash})\n`;
      }
      md += '\n';
    }
  }
  
  return md;
}

function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--version') || args.includes('-V')) {
    console.log('sky-changelog v1.0.0');
    process.exit(0);
  }
  
  if (args.includes('--help') || args.includes('-h')) {
    console.log(`\n${c.magenta}📝 sky-changelog${c.reset}\n\nUsage:\n  sky-changelog [version]           Generate changelog\n  sky-changelog --since <tag>       Since specific tag\n  sky-changelog --output FILE       Write to file\n`);
    process.exit(0);
  }
  
  const sinceIdx = args.indexOf('--since');
  const since = sinceIdx >= 0 ? args[sinceIdx + 1] : undefined;
  const outIdx = args.indexOf('--output');
  const output = outIdx >= 0 ? args[outIdx + 1] : undefined;
  const version = args.find(a => !a.startsWith('-')) || '1.0.0';
  
  console.log(`\n${c.bright}${c.magenta}📝 sky-changelog${c.reset}\n`);
  
  const commits = getCommits(since);
  console.log(`${c.dim}Found ${commits.length} commits${c.reset}\n`);
  
  const changelog = generateChangelog(commits, version);
  
  if (output) {
    writeFileSync(output, changelog);
    console.log(`${c.green}✓${c.reset} Written to ${output}\n`);
  } else {
    console.log(changelog);
  }
}

main();
