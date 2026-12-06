const nodemailer = require('nodemailer');
const { validate, shortStay } = require('../public/validate.js');
const roomsData = require('../public/rooms.json');

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clean = (s) => String(s == null ? '' : s).replace(/[\r\n]+/g, ' ').trim().slice(0, 500);
const long = (s) => String(s == null ? '' : s).trim().slice(0, 4000);
const LONG_FIELDS = ['currentAddress', 'reasonLeaving', 'landlordExplain', 'employerExplain'];
const yes = (v) => (v === true || v === 'true' ? 'Yes' : 'No');
const label = { never: 'Never', occasionally: 'Occasionally', regularly: 'Regularly' };

function buildEmail(d, room) {
  const sections = [
    ['Room & Dates', [
      ['Room', room.label], ['Monthly rent (entered by applicant)', '$' + String(d.rent).replace(/^\$/, '')],
      ['Move-in date', d.moveIn], ['Move-out date', d.moveOut],
      ...(shortStay(d.moveIn, d.moveOut) ? [['NOTE', 'Stay is shorter than the 6-month minimum - review / approve verbally']] : [])]],
    ['Personal Information', [
      ['Name', d.fullName], ['Date of birth', d.dob], ['Phone', d.phone], ['Email', d.email],
      ['Smoking', label[d.smoke]], ['Marijuana / other drugs', label[d.drugs]],
      ['Current address', d.currentAddress], ['Reason for leaving', d.reasonLeaving]]],
    ['School', d.schoolStatus === 'student'
      ? [['Status', 'Currently a student'], ['School', d.school], ['Field of study', d.fieldOfStudy], ['Date of completion', d.completionDate]]
      : [['Status', 'Not in school']]],
    ['Employment', d.employmentStatus === 'employed'
      ? [['Status', 'Employed'], ['Company', d.company], ['Work title', d.workTitle], ['Length of time', d.workLength]]
      : [['Status', 'Not employed']]],
    ['Previous Landlord Reference', d.landlordRef === 'provide'
      ? [['Name', d.landlordName], ['Phone', d.landlordPhone]]
      : [['Reference not provided - explanation', d.landlordExplain]]],
    ['Employer Reference', d.employerRef === 'provide'
      ? [['Name', d.employerName], ['Title', d.employerTitle], ['Company', d.employerCompany],
         ['Personal phone', d.employerPhone], ['Confirmed personal (not business) number', yes(d.employerPersonalConfirm)]]
      : [['Reference not provided - explanation', d.employerExplain]]],
    ['Authorization', [
      ['Agreed to truth statement & reference release', yes(d.agree)], ['Signature (typed)', d.signature], ['Date', d.signDate]]],
  ];
  const text = `Roommate Application - ${d.fullName}\n\n` +
    sections.map(([t, rows]) => `== ${t} ==\n` + rows.map(([k, v]) => `${k}: ${v}`).join('\n')).join('\n\n');
  const html = `<div style="font-family:Arial,sans-serif;max-width:640px"><h2>Roommate Application - ${esc(d.fullName)}</h2>` +
    sections.map(([t, rows]) => `<h3 style="background:#e8f3e8;padding:6px 10px;margin:18px 0 6px">${esc(t)}</h3><table cellpadding="4" style="border-collapse:collapse">` +
      rows.map(([k, v]) => `<tr><td style="vertical-align:top;color:#555;padding-right:14px"><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>`).join('') + '</table>').join('') + '</div>';
  return { text, html };
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  let d = req.body;
  if (typeof d === 'string') { try { d = JSON.parse(d); } catch { d = null; } }
  if (!d || typeof d !== 'object') return res.status(400).json({ error: 'Invalid request.' });
  if (d.website) return res.status(200).json({ ok: true }); // honeypot: pretend success to bots

  for (const k of Object.keys(d)) {
    if (typeof d[k] === 'boolean') continue;
    d[k] = LONG_FIELDS.includes(k) ? long(d[k]) : clean(d[k]);
  }

  const errors = validate(d, roomsData.rooms);
  if (Object.keys(errors).length) return res.status(422).json({ error: 'Please correct the highlighted fields.', errors });

  const user = process.env.GMAIL_USER, pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) return res.status(500).json({ error: 'Email is not configured on the server.' });

  const room = roomsData.rooms.find((r) => r.id === d.room);
  const { text, html } = buildEmail(d, room);
  try {
    const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user, pass } });
    await transporter.sendMail({ from: user, to: user, replyTo: d.email, subject: `5 - Roommate Application - ${d.fullName}`, text, html });
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('sendMail failed:', err && err.message);
    return res.status(502).json({ error: 'We could not send your application. Please try again in a moment.' });
  }
};
