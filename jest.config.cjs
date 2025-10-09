module.exports = {
  testEnvironment: 'jsdom',
  collectCoverage: true,
  collectCoverageFrom: [
    'src/js/**/*.js'
  ],
  coverageThreshold: {
    global: {
      branches: 52,
      functions: 90,
      lines: 75,
      statements: 73
    }
  },
  transform: {
    '^.+\\.js$': 'babel-jest'
  }
  ,
  setupFiles: ["<rootDir>/tests/jest.setup.js"]
};

