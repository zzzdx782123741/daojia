module.exports = {
  displayName: 'shared',
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: '../..',
  testMatch: ['<rootDir>/packages/shared/src/**/*.spec.ts'],
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { tsconfig: '<rootDir>/packages/shared/tsconfig.json' }]
  },
  moduleNameMapper: {
    '^@daojia/shared$': '<rootDir>/packages/shared/src/index.ts'
  }
};
