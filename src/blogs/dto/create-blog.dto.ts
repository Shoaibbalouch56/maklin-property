import { IsIn, IsOptional, IsString, Matches, MinLength } from 'class-validator';

/*
 * Image ya to poora http(s) URL hoti hai (external), ya hamare apne
 * uploads folder ka relative path. Pehle sirf @IsUrl tha, is liye
 * edit ke waqt jab client wapas "/uploads/blogs/x.png" bhejta tha
 * to request 400 ke saath reject ho jati thi.
 */
export const BLOG_IMAGE_URL_PATTERN = /^(https?:\/\/\S+|\/uploads\/\S+)$/;

export class CreateBlogDto {
  @IsString()
  @MinLength(3)
  title!: string;

  @IsString()
  @MinLength(10)
  excerpt!: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  author?: string;

  @IsOptional()
  @Matches(BLOG_IMAGE_URL_PATTERN, {
    message: 'imageUrl must be an http(s) URL or an /uploads/... path',
  })
  imageUrl?: string;

  @IsOptional()
  @IsIn(['draft', 'published'])
  status?: string;
}
