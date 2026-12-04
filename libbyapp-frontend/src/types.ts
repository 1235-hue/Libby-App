export type PublicationKind = "Book" | "Article" | "Research";

export interface Publication {
  id: string;
  title: string;
  author: string;
  authorId: string;
  kind: PublicationKind;
  category: string;
  language: string;
  minutes: number;
  price: "Free" | "Premium";
  description: string;
  cover: string;
  progress?: number;
}

export interface Author {
  id: string;
  name: string;
  role: string;
  followers: string;
  bio: string;
  avatar: string;
  category: string;
}

export interface ReadingPlaylist {
  id: string;
  name: string;
  description: string;
  items: string[];
  private: boolean;
}

export interface ReadingComment {
  id: string;
  author: string;
  message: string;
  createdAt: string;
}

export interface ReadingClub {
  id: string;
  name: string;
  topic: string;
  tone: string;
  memberCount: number;
  private: boolean;
}
