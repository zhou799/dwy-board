export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  productCount?: number;
}

export interface ProductDTO {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  spec: string;
  ecoGrade: string;
  unit: string;
  price: string | null;
  description: string | null;
  imageUrl: string | null;
  imagePath: string | null;
  isPublished: boolean;
  updatedAt: string;
}

export interface CatalogResult<T> {
  data: T;
  source: "database" | "sample";
}
