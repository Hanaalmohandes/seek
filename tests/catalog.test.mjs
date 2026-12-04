import assert from 'node:assert/strict';
import test from 'node:test';
import { isFacility, isNotice } from '../src/features/facilities/services/catalogValidation.ts';
test('catalog rejects malformed records before screens read them', () => {
  assert.equal(isFacility({id:'x',name:1,services:[]}),false);
  assert.equal(isNotice({id:'x',date:'2026-12-04',en:{title:'Hi'},ar:{title:'Hi'}}),false);
  assert.equal(isFacility({id:'library',name:'Library',category:'Library',building:'9',locationId:'library',description:'Study',hours:'9–5',services:['Books']}),true);
  assert.equal(isNotice({id:'n',facilityId:'library',date:'2026-12-04',type:'Hours',en:{title:'Hours',body:'Updated'},ar:{title:'Hours',body:'Updated'}}),true);
});
