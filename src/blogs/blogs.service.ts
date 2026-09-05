import { Injectable, NotFoundException } from '@nestjs/common';
import { BlogPost, Prisma } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateBlogDto } from './dto/create-blog.dto';
import { UpdateBlogDto } from './dto/update-blog.dto';

@Injectable()
export class BlogsService {
  private readonly uploadsDir = path.join(process.cwd(), 'uploads', 'blogs');

  constructor(private readonly prisma: PrismaService) {
    fs.mkdirSync(this.uploadsDir, { recursive: true });
  }

  async findPublished() {
    const posts = await this.prisma.blogPost.findMany({
      where: { status: 'published' },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    });

    return {
      count: posts.length,
      blogs: posts.map((post) => this.toPublic(post)),
    };
  }

  async findAll() {
    const posts = await this.prisma.blogPost.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return {
      count: posts.length,
      blogs: posts.map((post) => this.toPublic(post)),
    };
  }

  async findOne(id: string) {
    return this.toPublic(await this.getOrFail(id));
  }

  async create(dto: CreateBlogDto, image?: Express.Multer.File) {
    const uploadedUrl = this.saveImage(image);
    const status = dto.status || 'published';

    const post = await this.prisma.blogPost.create({
      data: {
        title: dto.title.trim(),
        excerpt: dto.excerpt.trim(),
        content: dto.content?.trim() || dto.excerpt.trim(),
        category: dto.category?.trim() || 'Real Estate',
        author: dto.author?.trim() || 'Maklin Christman',
        imageUrl: uploadedUrl ?? (dto.imageUrl?.trim() || null),
        status,
        publishedAt: status === 'draft' ? null : new Date(),
      },
    });

    return this.toPublic(post);
  }

  async update(id: string, dto: UpdateBlogDto, image?: Express.Multer.File) {
    const existing = await this.getOrFail(id);

    const data: Prisma.BlogPostUpdateInput = {};

    if (dto.title !== undefined) {
      data.title = dto.title.trim();
    }

    if (dto.excerpt !== undefined) {
      data.excerpt = dto.excerpt.trim();
    }

    if (dto.content !== undefined) {
      data.content = dto.content.trim();
    }

    if (dto.category !== undefined) {
      data.category = dto.category.trim();
    }

    if (dto.author !== undefined) {
      data.author = dto.author.trim();
    }

    /*
     * Naya upload sabse pehle. Agar file nahi aayi to sirf tab image
     * badlo jab client ne imageUrl field bheji ho — warna undefined
     * chhod do taake purani image jaise ki waise rahe.
     */
    const uploadedUrl = this.saveImage(image);
    const nextImageUrl =
      uploadedUrl ??
      (dto.imageUrl !== undefined ? dto.imageUrl.trim() || null : undefined);

    if (nextImageUrl !== undefined) {
      data.imageUrl = nextImageUrl;
    }

    if (dto.status !== undefined) {
      data.status = dto.status;

      /*
       * Draft karne par publish time hata do. Publish karte waqt agar
       * pehle se time set hai to wahi rehne do, warna abhi ka time.
       */
      data.publishedAt =
        dto.status === 'draft' ? null : (existing.publishedAt ?? new Date());
    }

    const post = await this.prisma.blogPost.update({ where: { id }, data });

    if (
      nextImageUrl !== undefined &&
      existing.imageUrl &&
      existing.imageUrl !== nextImageUrl
    ) {
      this.tryDeleteLocalFile(existing.imageUrl);
    }

    return this.toPublic(post);
  }

  async remove(id: string) {
    const existing = await this.getOrFail(id);

    await this.prisma.blogPost.delete({ where: { id } });

    /*
     * Row delete hone ke baad hi file hatao, warna DB delete fail hone
     * par image bewajah gum ho jati.
     */
    if (existing.imageUrl) {
      this.tryDeleteLocalFile(existing.imageUrl);
    }

    return { message: 'Blog deleted successfully', id };
  }

  private async getOrFail(id: string): Promise<BlogPost> {
    const post = await this.prisma.blogPost.findUnique({ where: { id } });

    if (!post) {
      throw new NotFoundException(`Blog ${id} not found`);
    }

    return post;
  }

  private saveImage(image?: Express.Multer.File): string | null {
    if (!image) {
      return null;
    }

    fs.mkdirSync(this.uploadsDir, { recursive: true });

    const ext = path.extname(image.originalname).toLowerCase() || '.jpg';
    const filename = `${Date.now()}-${randomUUID()}${ext}`;

    fs.writeFileSync(path.join(this.uploadsDir, filename), image.buffer);

    return `/uploads/blogs/${filename}`;
  }

  private tryDeleteLocalFile(publicPath: string) {
    if (!publicPath.startsWith('/uploads/blogs/')) {
      return;
    }

    const absolute = path.join(process.cwd(), publicPath.replace(/^\//, ''));

    if (fs.existsSync(absolute)) {
      fs.unlinkSync(absolute);
    }
  }

  private toPublic(post: BlogPost) {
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
