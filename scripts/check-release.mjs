import assert from 'node:assert/strict';
const [old,next]=process.argv.slice(2);
assert.match(old,/^\d+\.\d+\.\d+$/);
const [a,b,c]=old.split('.').map(Number);
assert.equal(next,[a,b,c+1].join('.'),'Only the next patch can be automatically published');
