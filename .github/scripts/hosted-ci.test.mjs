import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const workflow=readFileSync(new URL('../workflows/checks.yml',import.meta.url),'utf8');
test('CI always uses standard hosted runners with read-only, non-persisted credentials',()=>{
 assert.deepEqual([...workflow.matchAll(/^\s+runs-on:\s*(.+)$/gm)].map(x=>x[1]),['ubuntu-latest','ubuntu-latest','ubuntu-latest']);
 assert.match(workflow,/^permissions:\n  contents: read$/m);
 assert.doesNotMatch(workflow,/self-hosted|ditrois-ci-ovh|pull_request_target|secrets\./);
 assert.equal([...workflow.matchAll(/uses: actions\/checkout@/g)].length,[...workflow.matchAll(/persist-credentials: false/g)].length);
 for(const use of workflow.matchAll(/uses: [^\s]+@([^\s]+)/g))assert.match(use[1],/^[a-f0-9]{40}$/);
});
test('all application checks and unsuppressed dependency audit remain required',()=>{
 for(const command of ['npm ci','npm audit','npm run lint','npm run typecheck','npm test','npm run export:web','npm run test:e2e'])assert.ok(workflow.includes(command),command);
 assert.doesNotMatch(workflow,/audit-level|continue-on-error|npm audit.*\|\|/);
});
