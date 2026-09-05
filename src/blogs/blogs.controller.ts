import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { AdminSecretGuard } from '../common/guards/admin-secret.guard';
import { CreateBlogDto } from './dto/create-blog.dto';
import { UpdateBlogDto } from './dto/update-blog.dto';
import { BlogsService } from './blogs.service';

/*
 * Routes bina 'api/' ke likhe hain. main.ts ka global prefix har route
 * ke aage /api laga deta hai — pehle yahan 'blogs' aur 'api/blogs' dono
 * likhe the, jis se /api/api/blogs jaisa duplicate route ban raha tha.
 */
const blogImageInterceptor = FileFieldsInterceptor(
  [{ name: 'image', maxCount: 1 }],
  {
    storage: memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 },
  },
);

@Controller()
export class BlogsController {
  constructor(private readonly blogsService: BlogsService) {}

  /** Public — website blog listing (sirf published) */
  @Get('blogs')
  findPublished() {
    return this.blogsService.findPublished();
  }

  /** Protected — admin listing, draft bhi (':id' se pehle hona zaroori hai) */
  @Get('admin/blogs')
  @UseGuards(AdminSecretGuard)
  findAll() {
    return this.blogsService.findAll();
  }

  /** Protected — edit form ke liye single blog */
  @Get('admin/blogs/:id')
  @UseGuards(AdminSecretGuard)
  findOneForAdmin(@Param('id') id: string) {
    return this.blogsService.findOne(id);
  }

  /** Public — blog detail page */
  @Get('blogs/:id')
  findOne(@Param('id') id: string) {
    return this.blogsService.findOne(id);
  }

  /** Protected — create (JSON ya multipart dono chalte hain) */
  @Post('admin/blogs')
  @UseGuards(AdminSecretGuard)
  @UseInterceptors(blogImageInterceptor)
  create(
    @Body() dto: CreateBlogDto,
    @UploadedFiles() files?: { image?: Express.Multer.File[] },
  ) {
    return this.blogsService.create(dto, files?.image?.[0]);
  }

  /** Protected — edit */
  @Put('admin/blogs/:id')
  @UseGuards(AdminSecretGuard)
  @UseInterceptors(blogImageInterceptor)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateBlogDto,
    @UploadedFiles() files?: { image?: Express.Multer.File[] },
  ) {
    return this.blogsService.update(id, dto, files?.image?.[0]);
  }

  /** Protected — delete (image file bhi hat jati hai) */
  @Delete('admin/blogs/:id')
  @UseGuards(AdminSecretGuard)
  remove(@Param('id') id: string) {
    return this.blogsService.remove(id);
  }
}
