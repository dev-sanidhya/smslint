var GSM = '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿' + 'abcdefghijklmnopqrstuvwxyzäöñüà';
var GSM_EXT = '^{}\\[~]|€';
function classify(text) {
  var units = 0, bad = [];
  var chars = Array.from(String(text || ''));
  chars.forEach(function (c) { if (GSM.indexOf(c) > -1) units += 1; else if (GSM_EXT.indexOf(c) > -1) units += 2; else bad.push(c); });
  if (!bad.length) return { encoding: 'GSM-7', length: units, bad: [] };
  var u16 = 0; chars.forEach(function (c) { u16 += c.length; });
  var uniq = []; bad.forEach(function (c) { if (uniq.indexOf(c) < 0) uniq.push(c); });
  return { encoding: 'UCS-2', length: u16, bad: uniq };
}
function segments(c) {
  var single = c.encoding === 'GSM-7' ? 160 : 70, multi = c.encoding === 'GSM-7' ? 153 : 67;
  return c.length === 0 ? 0 : c.length <= single ? 1 : Math.ceil(c.length / multi);
}
function suggestFix(ch) { var m = { '‘': "'", '’': "'", '“': '"', '”': '"', '–': '-', '—': '-', '…': '...', ' ': ' ' }; return m[ch] || null; }
function quietHits(settings) {
  var t = /T(\d{2}):(\d{2})/.exec(settings.sendAtUtc || ''), h = t ? +t[1] + (+t[2]) / 60 : 12, qs = settings.quietStart == null ? 21 : settings.quietStart, qe = settings.quietEnd == null ? 8 : settings.quietEnd;
  return (settings.recipients || []).map(function (r) { var local = ((h + (r.utcOffset || 0)) % 24 + 24) % 24; return { name: r.name, local: local, quiet: local >= qs || local < qe }; });
}
function lint(message, settings) {
  var c = classify(message), seg = segments(c), recips = (settings.recipients || []).reduce(function (a, r) { return a + (r.count || 1); }, 0);
  var q = quietHits(settings), quiet = q.filter(function (x) { return x.quiet; });
  var flags = [];
  if (!/\b(stop|unsubscribe|opt.?out)\b/i.test(message)) flags.push({ sev: 'high', title: 'No opt-out instruction', text: 'Add a line such as "Reply STOP to opt out".' });
  if (c.encoding === 'UCS-2') flags.push({ sev: 'medium', title: 'Unicode characters force the expensive encoding', text: 'Characters: ' + c.bad.join(' ') + '. ' + c.bad.map(function (ch) { var f = suggestFix(ch); return f ? ch + ' -> ' + f : null; }).filter(Boolean).join(', ') });
  if (quiet.length) flags.push({ sev: 'high', title: quiet.length + ' recipient group(s) would be messaged in quiet hours', text: quiet.map(function (x) { return x.name + ' (' + x.local.toFixed(1).replace('.0', '') + ':00 local)'; }).join(', ') });
  if (/https?:\/\/(bit\.ly|tinyurl\.com|t\.co)\//i.test(message)) flags.push({ sev: 'medium', title: 'Public link shortener', text: 'Carriers often filter these. Use your own branded short domain.' });
  var letters = message.replace(/[^A-Za-z]/g, ''); if (letters.length > 20 && message.replace(/[^A-Z]/g, '').length / letters.length > 0.6) flags.push({ sev: 'low', title: 'Mostly capital letters', text: 'It reads as shouting and can trigger spam filters.' });
  var cost = seg * recips * (settings.pricePerSegment || 0);
  return { classification: c, segments: seg, recipients: recips, cost: cost, flags: flags, quiet: quiet.length };
}
function run(inputs) {
  var s; try { s = JSON.parse(inputs[1] || '{}'); } catch (e) { return { error: 'Settings must be valid JSON: ' + e.message }; }
  if (!inputs[0].trim()) return { error: 'Type a message.' };
  var r = lint(inputs[0], s);
  return {
    stats: [['encoding', r.classification.encoding], ['length', r.classification.length], ['segments billed', r.segments], ['recipients', r.recipients], ['campaign cost', (r.cost).toFixed(2)]],
    items: r.flags.length ? r.flags : [{ sev: 'ok', title: 'Ready to send', text: 'Single encoding, opt-out present, nobody in quiet hours.' }]
  };
}
var SAMPLE_INPUTS = ['Hi Sam – your table is booked for 7pm tonight. We’ll see you there! Manage your booking: https://bit.ly/3xYzAb', JSON.stringify({ sendAtUtc: '2026-12-02T03:30', quietStart: 21, quietEnd: 8, pricePerSegment: 0.0075, recipients: [{ name: 'New York', utcOffset: -5, count: 4200 }, { name: 'London', utcOffset: 0, count: 2600 }, { name: 'Mumbai', utcOffset: 5.5, count: 3100 }] }, null, 1)];
