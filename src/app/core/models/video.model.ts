export interface VideoMedia {
  url: string;
}

export interface VideoOwner {
  _id?: string;
  username: string;
  avatar: VideoMedia;
  subscriberCount?: number;
}

export interface PublishedVideo {
  _id: string;
  title: string;
  description: string;
  videoFile: VideoMedia;
  thumbnail: VideoMedia;
  duration: number;
  views: number;
  isPublished?: boolean;
  createdAt: string;
  ownerDetails: VideoOwner;
}

export interface VideoDetails {
  _id: string;
  title: string;
  description: string;
  videoFile: VideoMedia;
  thumbnail: VideoMedia;
  duration: number;
  views: number;
  createdAt: string;
  ownerDetails?: VideoOwner;
}

export interface VideoUploadInput {
  title: string;
  description: string;
  videoFile: File;
  thumbnail: File;
}

export interface VideoUpdateInput {
  title?: string;
  description?: string;
  thumbnail?: File;
}

export interface VideoPage {
  docs: PublishedVideo[];
  page: number;
  totalPages: number;
  hasNextPage: boolean;
}

export type VideoSortBy = 'createdAt' | 'views';

export interface PublishedVideoQuery {
  page: number;
  limit: number;
  query?: string;
  userId?: string;
  sortBy: VideoSortBy;
  sortType: 'desc';
}
