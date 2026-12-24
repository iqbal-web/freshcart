// Reads the newest sign-in code sent to EMAIL from local Supabase's Mailpit (FC-29, ADR-042).
// Maestro runs this on the CI host, where Mailpit listens on 127.0.0.1:54324. AFTER is the id
// inbox-mark.js saw before the code was sent (FC-44): until a newer email arrives this throws,
// and the flow's retry asks again.
// Globals from Maestro's JavaScript runtime and the flow's env.
/* global http, json, output, EMAIL, AFTER, MAILPIT_URL */
const base = typeof MAILPIT_URL === 'undefined' ? 'http://127.0.0.1:54324' : MAILPIT_URL;
const after = typeof AFTER === 'undefined' ? 'none' : AFTER;

const search = http.get(base + '/api/v1/search?query=' + encodeURIComponent('to:' + EMAIL));
if (!search.ok) throw new Error('Mailpit search failed with ' + search.status);

// Newest first.
const messages = json(search.body).messages || [];
if (messages.length === 0 || messages[0].ID === after) {
  throw new Error('No new email for ' + EMAIL + ' yet');
}

const message = http.get(base + '/api/v1/message/' + messages[0].ID);
if (!message.ok) throw new Error('Mailpit message read failed with ' + message.status);

const code = (json(message.body).Text || '').match(/\b(\d{6})\b/);
if (!code) throw new Error('No 6-digit code in the newest email for ' + EMAIL);
output.otp = code[1];
