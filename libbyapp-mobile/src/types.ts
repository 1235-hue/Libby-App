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
  by: string;
  ids: string[];
  color: "lilac" | "forest" | "amber";
  description?: string;
}
