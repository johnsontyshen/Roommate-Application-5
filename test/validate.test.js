const assert = require('assert');
const { validate, checkEmployerPhone } = require('../public/validate.js');
const rooms = [{ id: '1', available: true }, { id: '2', available: false }];
const ok = { room:'1', rent:'900', moveIn:'2027-01-01', moveOut:'2027-12-31', fullName:'A B', dob:'1995-05-05', phone:'604-555-1234', email:'a@b.co',
  smoke:'never', drugs:'never', currentAddress:'x', reasonLeaving:'y', schoolStatus:'none', employmentStatus:'none',
  landlordRef:'cannot', landlordExplain:'first rental', employerRef:'cannot', employerExplain:'unemployed', agree:true, signDate:'2026-12-06', signature:'A B' };
assert.deepStrictEqual(validate(ok, rooms), {});
assert.ok(validate({}, rooms).room);
assert.ok(validate({ ...ok, room:'2' }, rooms).room);                       // unavailable room
assert.ok(validate({ ...ok, landlordExplain:'' }, rooms).landlordExplain);  // explanation required
assert.ok(validate({ ...ok, schoolStatus:'student' }, rooms).school);
const emp = { ...ok, employerRef:'provide', employerName:'n', employerTitle:'t', employerCompany:'c', employerPhone:'604-555-9999', employerPersonalConfirm:true };
assert.deepStrictEqual(validate(emp, rooms), {});
assert.ok(validate({ ...emp, employerPhone:'1-800-555-1234' }, rooms).employerPhone);
assert.ok(validate({ ...emp, employerPhone:'604-555-9999 ext 22' }, rooms).employerPhone);
assert.ok(validate({ ...emp, employerPersonalConfirm:false }, rooms).employerPersonalConfirm);
assert.strictEqual(checkEmployerPhone('(604) 555-1234'), '');
const { shortStay } = require('../public/validate.js');
assert.ok(validate({ ...ok, rent:'' }, rooms).rent);
assert.ok(validate({ ...ok, rent:'abc' }, rooms).rent);
assert.ok(shortStay('2027-01-01', '2027-05-01'));
assert.ok(!shortStay('2027-01-01', '2027-07-01'));
assert.deepStrictEqual(validate({ ...ok, moveOut:'2027-03-01' }, rooms), {}); // short stay is not an error
console.log('all validation tests passed');
