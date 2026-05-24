import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { DaojiaService } from './daojia.service';
import { createDaojiaRepositoryProvider } from './persistence/repository-provider';
import { PrismaService } from './prisma.service';

@Module({
  controllers: [AppController],
  providers: [
    PrismaService,
    DaojiaService,
    createDaojiaRepositoryProvider(),
  ],
})
export class AppModule {}
