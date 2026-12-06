// Shared by the browser (public/app.js) and the server (api/apply.js).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AppValidate = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const TOLL_FREE = ['800', '888', '877', '866', '855', '844', '833'];

  function digitsOf(p) { return String(p || '').replace(/\D/g, ''); }

  // Returns a message if the number looks invalid or like a business line, else ''.
  function checkEmployerPhone(raw) {
    const s = String(raw || '').trim();
    if (/\b(ext\.?|extension|x)\s*\.?\s*\d+/i.test(s) || /#\s*\d+\s*$/.test(s))
      return 'This number has an extension, which suggests a business line. Please provide the employer’s personal phone number (e.g. their cell), not the business phone number.';
    let d = digitsOf(s);
    if (d.length === 11 && d[0] === '1') d = d.slice(1);
    if (d.length !== 10) return 'Please enter a valid 10-digit phone number.';
    if (TOLL_FREE.includes(d.slice(0, 3)))
      return 'This is a toll-free number, which is a business line. Please provide the employer’s personal phone number, not the business phone number.';
    return '';
  }

  function validPhone(raw) {
    let d = digitsOf(raw);
    if (d.length === 11 && d[0] === '1') d = d.slice(1);
    return d.length === 10;
  }

  // True when move-out is earlier than 6 months after move-in (a note, never an error).
  function shortStay(moveIn, moveOut) {
    if (!moveIn || !moveOut) return false;
    const a = new Date(moveIn + 'T00:00:00'), b = new Date(moveOut + 'T00:00:00');
    if (isNaN(a) || isNaN(b) || b <= a) return false;
    const min = new Date(a); min.setMonth(min.getMonth() + 6);
    return b < min;
  }

  const req = (v) => String(v == null ? '' : v).trim() !== '';
  const checked = (v) => v === true || v === 'true';

  function validate(d, rooms) {
    const e = {};
    const need = (k, msg) => { if (!req(d[k])) e[k] = msg || 'This field is required.'; };

    // Room & dates
    need('room', 'Please select a room.');
    if (req(d.room) && rooms && !rooms.some((r) => r.id === d.room && r.available))
      e.room = 'That room is no longer available. Please choose another.';
    need('rent', 'Please enter the monthly rent.'); need('moveIn'); need('moveOut');
    if (req(d.rent) && !(Number(String(d.rent).replace(/[$,\s]/g, '')) > 0)) e.rent = 'Please enter a valid monthly rent amount.';
    if (req(d.moveIn) && req(d.moveOut) && d.moveOut <= d.moveIn)
      e.moveOut = 'Move-out date must be after the move-in date.';

    // Personal
    need('fullName'); need('dob'); need('phone'); need('email');
    if (req(d.dob)) {
      const age = (Date.now() - new Date(d.dob).getTime()) / 31557600000;
      if (!(age >= 18 && age < 110)) e.dob = 'Please enter a valid date of birth (must be 18+).';
    }
    if (req(d.phone) && !validPhone(d.phone)) e.phone = 'Please enter a valid 10-digit phone number.';
    if (req(d.email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(d.email).trim())) e.email = 'Please enter a valid email address.';
    need('smoke', 'Please select an option.'); need('drugs', 'Please select an option.');
    need('currentAddress'); need('reasonLeaving');

    // School
    need('schoolStatus', 'Please select an option.');
    if (d.schoolStatus === 'student') { need('school'); need('fieldOfStudy'); need('completionDate'); }

    // Work
    need('employmentStatus', 'Please select an option.');
    if (d.employmentStatus === 'employed') { need('company'); need('workTitle'); need('workLength'); }

    // Landlord reference
    need('landlordRef', 'Please select an option.');
    if (d.landlordRef === 'provide') {
      need('landlordName'); need('landlordPhone');
      if (req(d.landlordPhone) && !validPhone(d.landlordPhone)) e.landlordPhone = 'Please enter a valid 10-digit phone number.';
    } else if (d.landlordRef === 'cannot') need('landlordExplain', 'Please explain why you cannot provide a landlord reference.');

    // Employer reference
    need('employerRef', 'Please select an option.');
    if (d.employerRef === 'provide') {
      need('employerName'); need('employerTitle'); need('employerCompany'); need('employerPhone');
      if (req(d.employerPhone)) { const m = checkEmployerPhone(d.employerPhone); if (m) e.employerPhone = m; }
      if (!checked(d.employerPersonalConfirm))
        e.employerPersonalConfirm = 'Please confirm this is the employer’s personal number, not a business line.';
    } else if (d.employerRef === 'cannot') need('employerExplain', 'Please explain why you cannot provide an employer reference.');

    // Authorization
    if (!checked(d.agree)) e.agree = 'You must agree to the statement to submit.';
    need('signDate'); need('signature', 'Please type your full name as your signature.');
    return e;
  }

  return { validate, checkEmployerPhone, validPhone, shortStay };
});
