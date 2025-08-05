const config = require('./jest.config');
config.testRegex = ['\\.integration\\.test\\.js$']; // Overriding testRegex option
console.log('RUNNING INTEGRATION TESTS');
module.exports = config;
