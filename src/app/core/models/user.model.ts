export interface UserMedia {
  url: string;
  public_id?: string;
  resource_type?: string;
}

export interface RegisteredUser {
  _id: string;
  username: string;
  email: string;
  fullname: string;
  avatar: UserMedia;
  coverImage?: UserMedia | null;
}

export interface ChannelDetails {
  _id: string;
  username: string;
  fullname: string;
  avatar: UserMedia;
  coverImage?: UserMedia | null;
  subscribersCount: number;
  subscribedToCount: number;
  isSubscribed: boolean;
}
