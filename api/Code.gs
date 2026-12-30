// Google Sheet > Extensions > Apps Script. Sheet "users": username, salt, hash, days, updated.
function doPost(e) {
  const q = JSON.parse(e.postData.contents);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return reply(handle(q)); } finally { lock.releaseLock(); }
}

function handle(q) {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = book.getSheetByName('users');
  if (!sheet) {
    sheet = book.insertSheet('users');
    sheet.appendRow(['Username', 'Salt', 'Hash', 'Days', 'Updated']);
  }
  const rows = sheet.getDataRange().getValues();
  const find = name => rows.findIndex((r, i) => i && String(r[0]).toLowerCase() === name);

  if (q.action === 'sync') {
    const [user, expires, sign] = String(q.token).split('|');
    const i = find(user);
    if (i < 0 || sign !== mac(user + '|' + expires) || Date.now() > Number(expires)) return { error: 'auth' };
    const days = new Set(JSON.parse(rows[i][3] || '[]'));
    const changes = Object.entries(q.changes || {});
    changes.forEach(([key, on]) => {
      const day = Number(key);
      if (!Number.isInteger(day) || day < 1 || day > 365) return;
      if (on) days.add(day); else days.delete(day);
    });
    if (changes.length) sheet.getRange(i + 1, 4, 1, 2).setValues([[JSON.stringify([...days]), new Date()]]);
    return { days: [...days] };
  }

  const user = String(q.user || '').toLowerCase();
  const pass = String(q.pass || '');
  if (!/^[a-z][a-z0-9_.]{2,19}$/.test(user) || pass.length < 8) return { error: 'input' };
  const i = find(user);

  if (q.action === 'signup') {
    if (i >= 0) return { error: 'taken' };
    const salt = Utilities.getUuid();
    sheet.appendRow([user, salt, hash(pass, salt), '[]', new Date()]);
  } else {
    const cache = CacheService.getScriptCache();
    const fails = Number(cache.get('fail:' + user) || 0);
    if (fails >= 5) return { error: 'wait' };
    if (i < 0 || hash(pass, rows[i][1]) !== rows[i][2]) {
      cache.put('fail:' + user, String(fails + 1), 900);
      return { error: 'wrong' };
    }
    cache.remove('fail:' + user);
  }
  const body = user + '|' + (Date.now() + 90 * 864e5);
  return { user: user, token: body + '|' + mac(body) };
}

function mac(text) {
  const props = PropertiesService.getScriptProperties();
  let secret = props.getProperty('SECRET');
  if (!secret) {
    secret = Utilities.getUuid() + Utilities.getUuid();
    props.setProperty('SECRET', secret);
  }
  return Utilities.base64Encode(Utilities.computeHmacSha256Signature(text, secret, Utilities.Charset.UTF_8));
}

function hash(pass, salt) {
  let h = pass;
  for (let n = 0; n < 200; n++) h = mac(salt + h);
  return 'h:' + h;
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
