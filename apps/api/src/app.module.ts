import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { DaojiaService } from './daojia.service';
import { DAOJIA_REPOSITORY } from './persistence/daojia.repository';
import { createSeededInMemoryDaojiaRepository } from './persistence/in-memory-daojia.repository';

@Module({
  controllers: [AppController],
  providers: [
    DaojiaService,
    {
      provide: DAOJIA_REPOSITORY,
      useFactory: createSeededInMemoryDaojiaRepository,
    },
  ],
})
export class AppModule {}
