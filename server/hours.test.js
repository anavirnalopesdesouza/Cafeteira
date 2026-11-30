import test from 'node:test';
import assert from 'node:assert/strict';
import { serviceStatus } from '../src/serviceHours.js';
test('business and delivery hours use Fortaleza time and exact closing boundaries',()=>{
  assert.deepEqual(serviceStatus(new Date('2026-11-13T11:59:00Z')),{open:false,delivery:false});
  assert.deepEqual(serviceStatus(new Date('2026-11-13T12:00:00Z')),{open:true,delivery:true});
  assert.deepEqual(serviceStatus(new Date('2026-11-13T21:30:00Z')),{open:true,delivery:false});
  assert.deepEqual(serviceStatus(new Date('2026-11-13T22:00:00Z')),{open:false,delivery:false});
  assert.deepEqual(serviceStatus(new Date('2026-11-15T15:00:00Z')),{open:false,delivery:false});
});
