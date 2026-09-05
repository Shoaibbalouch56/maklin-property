import { Injectable, NotFoundException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateBlogDto } from './dto/create-blog.dto';

@Injectable()
export class BlogsService {
  private readonly uploadsDir = path.join(process.cwd(), 'uploads', 'blogs');

  constructor(private readonly prisma: PrismaService) {}

  async findPublished() {
    const posts = await this.prisma.blogPost.findMany({
      where: { status: 'published' },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    });

    return { count: posts.length, blogs: posts.map((post) => this.toPublic(post)) };
  }

  async findAll() {
    const posts = await this.prisma.blogPost.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return { count: posts.length, blogs: posts.map((post) => this.toPublic(post)) };
  }

  async create(dto: CreateBlogDto, image?: Express.Multer.File) {
    fs.mkdirSync(this.uploadsDir, { recursive: true });
    const imageUrl = image
      ? `/uploads/blogs/${Date.now()}-${randomUUID()}${path.extname(image.originalname).toLowerCase()}`
      : dto.imageUrl?.trim() || null;

    if (image && imageUrl) {
      fs.writeFileSync(path.join(process.cwd(), imageUrl), image.buffer);
    }

    const post = await this.prisma.blogPost.create({
      data: {
        title: dto.title.trim(),
        excerpt: dto.excerpt.trim(),
        content: dto.content?.trim() || dto.excerpt.trim(),
        category: dto.category?.trim() || 'Real Estate',
        author: dto.author?.trim() || 'Maklin Christman',
        imageUrl,
        status: dto.status || 'published',
        publishedAt: dto.status === 'draft' ? null : new Date(),
      },
    });

    return this.toPublic(post);
  }

  async remove(id: string) {
    try {
      await this.prisma.blogPost.delete({ where: { id } });
    } catch {
      throw new NotFoundException(`Blog ${id} not found`);
    }

    return { message: 'Blog deleted successfully', id };
  }

  private toPublic(post: any) {
    return {
      id: post.id,
      title: post.title,
      excerpt: post.excerpt,
      content: post.content,
      category: post.category,
      author: post.author,
      image_url: post.imageUrl,
      status: post.status,
      published_at: post.publishedAt?.toISOString() ?? null,
      created_at: post.createdAt.toISOString(),
      updated_at: post.updatedAt.toISOString(),
    };
  }
}
