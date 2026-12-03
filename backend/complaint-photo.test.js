const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

test('booking wizard requires complaint photos and sends attachment metadata to the assigned technician', () => {
  const html = fs.readFileSync(path.join(root, 'frontend', 'index.html'), 'utf8');
  const app = fs.readFileSync(path.join(root, 'frontend', 'js', 'app.js'), 'utf8');

  assert.match(html, /id="serviceMediaInput"[\s\S]*accept="image\/\*"[\s\S]*capture="environment"[\s\S]*multiple required/);
  assert.match(html, /Complaint photo \(required\)/);
  assert.match(html, /Complaint Details[\s\S]*complaint-details-grid[\s\S]*serviceProblemDescInput[\s\S]*serviceMediaInput/);
  assert.match(app, /Please take or select at least one complaint photo\./);
  assert.match(app, /files\.length > 5/);
  assert.match(app, /file\.size > 5 \* 1024 \* 1024/);
  assert.match(app, /complaintPhotos: state\.bookingDraft\.complaintPhotos/);
  assert.match(app, /Complaint photos sent to \${escapeHTML\(tech\.role\)}/);
  assert.match(app, /received \${state\.bookingDraft\.attachments\.length} complaint photo/);
});
