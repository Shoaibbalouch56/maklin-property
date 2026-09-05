import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { AdminSecretGuard } from '../common/guards/admin-secret.guard';
import { CreateBlogDto } from './dto/create-blog.dto';
import { BlogsService } from './blogs.service';

@Controller()
export class BlogsController {
  constructor(private readonly blogsService: BlogsService) {}

  @Get(['blogs', 'api/blogs'])
  findPublished() {
    return this.blogsService.findPublished();
  }

  @Get(['admin/blogs', 'api/admin/blogs'])
  @UseGuards(AdminSecretGuard)
  findAll() {
    return this.blogsService.findAll();
  }

  @Post(['admin/blogs', 'api/admin/blogs'])
  @UseGuards(AdminSecretGuard)
  @UseInterceptors(
    FileFieldsInterceptor([{ name: 'image', maxCount: 1 }], {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  create(@Body() dto: CreateBlogDto, @UploadedFiles() files?: { image?: Express.Multer.File[] }) {
    return this.blogsService.create(dto, files?.image?.[0]);
  }

  @Delete(['admin/blogs/:id', 'api/admin/blogs/:id'])
  @UseGuards(AdminSecretGuard)
  remove(@Param('id') id: string) {
    return this.blogsService.remove(id);
  }
}
