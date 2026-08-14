import test from 'node:test';
import assert from 'node:assert/strict';
import { sequelize } from '../src/config/db.js';
import { isOrderEligibleForVincuPoints } from '../src/services/vincuPointsSyncService.js';

test.after(() => sequelize.close());

test('only a paid, delivered customer order is eligible for Vincu points', () => {
  const eligible = {
    userId: 42,
    status: 'delivered',
    paymentStatus: 'verified',
    orderPrice: '85.50',
  };

  assert.equal(isOrderEligibleForVincuPoints(eligible), true);
  assert.equal(isOrderEligibleForVincuPoints({ ...eligible, userId: null }), false);
  assert.equal(isOrderEligibleForVincuPoints({ ...eligible, status: 'on_the_way' }), false);
  assert.equal(isOrderEligibleForVincuPoints({ ...eligible, paymentStatus: 'pending' }), false);
  assert.equal(isOrderEligibleForVincuPoints({ ...eligible, orderPrice: 0 }), false);
});
