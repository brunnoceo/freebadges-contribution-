import test from 'node:test';
import assert from 'node:assert/strict';
import {connectAccounts,availableMode} from '../docs/js/accounts.js';

function mock(calls) {
  return async (url,{headers})=>{
    const token=headers.Authorization.slice(7);
    const path=new URL(url).pathname;
    calls.push([path,token]);
    if(token==='invalid')return new Response(null,{status:401});
    return Response.json(path==='/user'?{login:token}:[{full_name:token+'/demo'}]);
  };
}

test('blank optional token skips secondary authentication and excludes only Pair',async()=>{
  const calls=[];
  const {accounts,repos}=await connectAccounts('alice','  ',mock(calls));
  assert.deepEqual(calls,[['/user','alice'],['/user/repos','alice']]);
  assert.equal(accounts.length,1);
  assert.equal(repos[0].full_name,'alice/demo');
  const modes=['quickdraw','pullshark','pair','yolo','galaxy'];
  assert.deepEqual(modes.filter(id=>availableMode(id,accounts[1]?.api)),['quickdraw','pullshark','yolo','galaxy']);
});

test('two accounts enable Pair and start with the primary repository list',async()=>{
  const {accounts,repos}=await connectAccounts('alice','bob',mock([]));
  assert.deepEqual(accounts.map(a=>a.user.login),['alice','bob']);
  assert.equal(availableMode('pair',accounts[1].api),true);
  assert.equal(repos[0].full_name,'alice/demo');
});

test('reject missing primary, duplicate account and invalid secondary token',async()=>{
  await assert.rejects(connectAccounts('','bob',mock([])),/AUTH_REQUIRED/);
  await assert.rejects(connectAccounts('alice','Alice',mock([])),/SAME_ACCOUNT/);
  await assert.rejects(connectAccounts('alice','invalid',mock([])),/INVALID_TOKEN/);
});
