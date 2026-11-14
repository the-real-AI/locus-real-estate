export interface Listing {
  id: number;
  title: string;
  price: number;
  district: string;
  address: string;
  rooms: number;
  imageUrl?: string;
  photoUrl?: string;
  ownerId?: string;
  createdAt: string;
  canEdit?: boolean;
}

export interface ListingRequest {
  title: string;
  price: number;
  rooms: number;
  district: string;
  address: string;
  districtId?: number;
  imageUrl?: string;
}

export interface PagedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
