import { PrismaClient } from "@prisma/client";
import { SAMPLE_CATEGORIES, SAMPLE_PRODUCTS } from "../src/lib/data/sample-catalog";

const prisma = new PrismaClient();

async function main() {
  for (const cat of SAMPLE_CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, sortOrder: cat.sortOrder },
      create: {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        sortOrder: cat.sortOrder,
      },
    });
  }

  for (const prod of SAMPLE_PRODUCTS) {
    await prisma.product.upsert({
      where: { id: prod.id },
      update: {
        name: prod.name,
        categoryId: prod.categoryId,
        spec: prod.spec,
        ecoGrade: prod.ecoGrade,
        unit: prod.unit,
        price: prod.price,
        description: prod.description,
        isPublished: prod.isPublished,
      },
      create: {
        id: prod.id,
        name: prod.name,
        categoryId: prod.categoryId,
        spec: prod.spec,
        ecoGrade: prod.ecoGrade,
        unit: prod.unit,
        price: prod.price,
        description: prod.description,
        imageUrl: prod.imageUrl,
        imagePath: prod.imagePath,
        isPublished: prod.isPublished,
      },
    });
  }

  console.log(
    `Seeded ${SAMPLE_CATEGORIES.length} categories and ${SAMPLE_PRODUCTS.length} products.`
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
