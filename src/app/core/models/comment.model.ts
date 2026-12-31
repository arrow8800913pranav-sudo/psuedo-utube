export interface CommentOwner {
  _id: string;
  username: string;
  avatar: { url: string };
}

export interface CommentRecord {
  _id: string;
  content: string;
  video?: string;
  tweet?: string;
  owner: CommentOwner | null;
  createdAt: string;
  updatedAt: string;
}

export interface CommentPage {
  docs: CommentRecord[];
  page: number;
  totalPages: number;
  hasNextPage: boolean;
}

export type CommentTargetType = 'video' | 'tweet';
