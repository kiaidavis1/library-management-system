import { BorrowRequestsModule } from './borrow-requests/borrow-requests.module';
import { BookingsModule } from './bookings/bookings.module';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { GenresModule } from './genres/genres.module';
import { BooksModule } from './books/books.module';
import { AuthModule } from './auth/auth.module';
import { StudyCirclesModule } from './study-circles/study-circles.module';

@Module({
  imports: [
  ConfigModule.forRoot({ isGlobal: true }),
  PrismaModule,
  GenresModule,
  BooksModule,
  AuthModule,
  BorrowRequestsModule,
  BookingsModule,
  StudyCirclesModule
],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
