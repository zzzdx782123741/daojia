import { DAOJIA_REPOSITORY } from './daojia.repository';
import { InMemoryDaojiaRepository } from './in-memory-daojia.repository';
import { PrismaDaojiaRepository } from './prisma-daojia.repository';
import { createDaojiaRepositoryProvider } from './repository-provider';

describe('Daojia repository provider', () => {
  const originalProvider = process.env.DAOJIA_REPOSITORY_PROVIDER;

  afterEach(() => {
    if (originalProvider === undefined) {
      delete process.env.DAOJIA_REPOSITORY_PROVIDER;
    } else {
      process.env.DAOJIA_REPOSITORY_PROVIDER = originalProvider;
    }
  });

  it('uses the in-memory repository by default', () => {
    delete process.env.DAOJIA_REPOSITORY_PROVIDER;

    const provider = createDaojiaRepositoryProvider();
    const repository = provider.useFactory({} as never);

    expect(provider.provide).toBe(DAOJIA_REPOSITORY);
    expect(repository).toBeInstanceOf(InMemoryDaojiaRepository);
  });

  it('uses the Prisma repository when explicitly configured', () => {
    process.env.DAOJIA_REPOSITORY_PROVIDER = 'prisma';
    const prismaService = {} as never;

    const provider = createDaojiaRepositoryProvider();
    const repository = provider.useFactory(prismaService);

    expect(repository).toBeInstanceOf(PrismaDaojiaRepository);
  });
});
