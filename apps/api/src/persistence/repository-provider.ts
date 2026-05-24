import { PrismaService } from '../prisma.service';
import { DAOJIA_REPOSITORY, DaojiaRepository } from './daojia.repository';
import { createSeededInMemoryDaojiaRepository } from './in-memory-daojia.repository';
import { PrismaDaojiaRepository } from './prisma-daojia.repository';

export interface DaojiaRepositoryProvider {
  provide: typeof DAOJIA_REPOSITORY;
  inject: [typeof PrismaService];
  useFactory: (prismaService: PrismaService) => DaojiaRepository;
}

export function createDaojiaRepositoryProvider(): DaojiaRepositoryProvider {
  return {
    provide: DAOJIA_REPOSITORY,
    inject: [PrismaService],
    useFactory: (prismaService: PrismaService) => {
      if (process.env.DAOJIA_REPOSITORY_PROVIDER === 'prisma') {
        return new PrismaDaojiaRepository(prismaService);
      }
      return createSeededInMemoryDaojiaRepository();
    },
  };
}
