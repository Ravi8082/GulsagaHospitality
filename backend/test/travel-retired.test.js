import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appSource = fs.readFileSync(path.join(__dirname, '../src/app.js'), 'utf8');

test('retired travel-agent API mounts return 410 FEATURE_RETIRED instead of active routers', () => {
  assert.match(appSource, /retiredTravelHandler/);
  assert.match(appSource, /410/);
  assert.match(appSource, /FEATURE_RETIRED/);
  assert.match(appSource, /app\.use\('\/api\/public\/travel',\s*retiredTravelHandler\)/);
  assert.match(appSource, /app\.use\('\/api\/agent',\s*retiredTravelHandler\)/);
  assert.match(appSource, /app\.use\('\/api\/community\/travel',\s*retiredTravelHandler\)/);
  assert.match(appSource, /app\.use\('\/api\/admin\/travel',\s*retiredTravelHandler\)/);
  assert.doesNotMatch(appSource, /createTravelAgentRouter\(/);
  assert.doesNotMatch(appSource, /createPublicTravelRouter\(/);
  assert.doesNotMatch(appSource, /createAdminTravelRouter\(/);
  assert.doesNotMatch(appSource, /createMemberTravelRouter\(/);
});

test('hotel availability and partner APIs remain mounted', () => {
  assert.match(appSource, /app\.use\('\/api\/public\/hotel-availability',\s*createHotelAvailabilityRouter/);
  assert.match(appSource, /app\.use\('\/api\/partner',\s*createPartnerRouter/);
  assert.match(appSource, /app\.use\('\/api\/community\/experiences',\s*createExperienceRouter/);
});
