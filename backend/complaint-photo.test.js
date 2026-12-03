const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

test('booking wizard requires photos and sends their metadata with the persisted assigned booking', () => {
  const html = fs.readFileSync(path.join(root, 'frontend', 'index.html'), 'utf8');
  const app = fs.readFileSync(path.join(root, 'frontend', 'js', 'app.js'), 'utf8');

  assert.match(html, /id="serviceMediaInput"[\s\S]*accept="image\/\*"[\s\S]*capture="environment"[\s\S]*multiple required/);
  assert.match(html, /Complaint photo \(required\)/);
  assert.match(html, /Complaint Details[\s\S]*complaint-details-grid[\s\S]*serviceProblemDescInput[\s\S]*serviceMediaInput/);
  assert.match(app, /Please take or select at least one complaint photo\./);
  assert.match(app, /files\.length > 5/);
  assert.match(app, /file\.size > 5 \* 1024 \* 1024/);
  assert.match(app, /complaintPhotos: state\.bookingDraft\.complaintPhotos/);
  assert.match(app, /authApiRequest\('\/api\/bookings'/);
  assert.match(app, /authApiRequest\('\/api\/technician\/bookings'/);
  assert.match(app, /booking\.complaintPhotos\.map\(photo => escapeHTML\(photo\.name\)\)/);
});
