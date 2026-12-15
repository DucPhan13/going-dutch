import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { canShowDonation, donationSettings } from '../src/lib/donation.js';

test('donation is shown only after the selected theme QR loads successfully', () => {
  assert.equal(canShowDonation(donationSettings, 'loading', 'light'), false);
  assert.equal(canShowDonation(donationSettings, 'error', 'dark'), false);
  assert.equal(canShowDonation(donationSettings, 'loaded', 'light'), true);
  assert.equal(canShowDonation(donationSettings, 'loaded', 'dark'), true);
  assert.equal(canShowDonation({ ...donationSettings, enabled: false }, 'loaded', 'light'), false);
  assert.equal(canShowDonation({ ...donationSettings, qrImagePaths: { ...donationSettings.qrImagePaths, dark: '' } }, 'loaded', 'dark'), false);
});
