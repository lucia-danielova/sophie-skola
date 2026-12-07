import assert from 'node:assert/strict';
import test from 'node:test';
import { parsePrivateProfile } from './privateProfileData';
import { STUDENT_PROFILE, PERIOD_TIMES, ALL_SOPHIA_SUBJECT_LIST, SOPHIA_TIMETABLE, SOPHIA_EDUPAGE_MAT_UNITS } from '../data/sophiaTimetable';

const sample = {
  version: 1, student: STUDENT_PROFILE, periods: PERIOD_TIMES, subjects: ALL_SOPHIA_SUBJECT_LIST,
  timetable: SOPHIA_TIMETABLE, units: SOPHIA_EDUPAGE_MAT_UNITS,
};

test('imports the sample school record without retaining unrelated fields', () => {
  assert.deepEqual(parsePrivateProfile({ ...sample, unrelated: 'not part of the profile' }), sample);
});

test('rejects unlinked subjects or periods before import', () => {
  assert.throws(() => parsePrivateProfile({ ...sample, subjects: [] }));
  assert.throws(() => parsePrivateProfile({ ...sample, periods: [] }));
});
