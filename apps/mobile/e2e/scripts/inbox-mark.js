// Remembers the newest email to EMAIL in Mailpit before a new code is sent (FC-44), so otp.js
// can wait for a newer one: flows run one after another for the same shopper, and the code
// from an earlier flow is already used.
/* global http, json, output, EMAIL, MAILPIT_URL */
const base = typeof MAILPIT_URL === 'undefined' ? 'http://127.0.0.1:54324' : MAILPIT_URL;

const search = http.get(base + '/api/v1/search?query=' + encodeURIComponent('to:' + EMAIL));
if (!search.ok) throw new Error('Mailpit search failed with ' + search.status);

// Newest first; none yet is fine.
const messages = json(search.body).messages || [];
output.lastMailId = messages.length === 0 ? 'none' : messages[0].ID;
