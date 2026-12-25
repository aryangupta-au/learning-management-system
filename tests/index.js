'use strict';

// Entry point so `node --test tests/` works on Node versions that resolve
// the directory to its index file. `npm test` runs the *.test.js files
// directly; both paths execute the same suite exactly once.
require('./auth.test.js');
require('./courses.test.js');
require('./enrolments-progress.test.js');
require('./quizzes-assignments.test.js');
require('./certificates-discussion.test.js');
require('./analytics-api.test.js');
require('./validation.test.js');
