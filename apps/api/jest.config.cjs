module.exports = {
  displayName: 'api',
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: '../..',
  testMatch: ['<rootDir>/apps/api/src/**/*spec.ts'],
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { tsconfig: '<rootDir>/apps/api/tsconfig.json' }]
  },
  moduleNameMapper: {
    '^@daojia/shared$': '<rootDir>/packages/shared/src/index.ts'
  }
};
