export interface TweetOwner {
  _id?: string;
  username: string;
  avatar: { url: string };
  subscriberCount?: number;
}

export interface Tweet {
  _id: string;
  content: string;
  owner: string;
  createdAt: string;
  updatedAt: string;
  ownerDetails?: TweetOwner;
}

export interface TweetPage {
  docs: Tweet[];
  page: number;
  totalPages: number;
  hasNextPage: boolean;
}

export interface TweetQuery {
  page: number;
  limit: number;
  query?: string;
}
