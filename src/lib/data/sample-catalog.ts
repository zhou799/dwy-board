export interface SampleCategory {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
}

export interface SampleProduct {
  id: string;
  name: string;
  categoryId: string;
  spec: string;
  ecoGrade: string;
  unit: string;
  price: string | null;
  description: string;
  imageUrl: string | null;
  imagePath: string | null;
  isPublished: boolean;
}

export const SAMPLE_CATEGORIES: SampleCategory[] = [
  { id: "cat_eco", name: "生态板 / 免漆板", slug: "eco-board", sortOrder: 1 },
  { id: "cat_senxin", name: "森芯健康板", slug: "senxin-board", sortOrder: 2 },
  { id: "cat_plywood", name: "多层实木板", slug: "plywood", sortOrder: 3 },
  { id: "cat_block", name: "细木工板", slug: "blockboard", sortOrder: 4 },
  { id: "cat_veneer", name: "饰面板 / 集成材", slug: "veneer", sortOrder: 5 },
  { id: "cat_gypsum", name: "石膏板及辅材", slug: "gypsum-accessories", sortOrder: 6 },
];

export const SAMPLE_PRODUCTS: SampleProduct[] = [
  {
    id: "prod_eco_enf_walnut",
    name: "大王椰 ENF 级无醛生态免漆板 · 浅胡桃木",
    categoryId: "cat_eco",
    spec: "1220×2440×18mm",
    ecoGrade: "ENF级",
    unit: "张",
    price: "238.00",
    description:
      "甄选优质实木芯材，采用无醛添加环保胶粘剂与高精度三聚氰胺饰面工艺，表面耐磨耐划、纹理自然温润，适用于定制衣柜、书柜与电视背景柜。",
    imageUrl: null,
    imagePath: null,
    isPublished: true,
  },
  {
    id: "prod_eco_antibacterial_oak",
    name: "大王椰净醛抗菌生态板 · 奶油白橡",
    categoryId: "cat_eco",
    spec: "1220×2440×18mm",
    ecoGrade: "ENF级",
    unit: "张",
    price: "258.00",
    description:
      "主打净醛抗菌双效防护，低饱和奶油木纹契合现代简约与原木风家居，适合儿童房、主卧衣柜等高环保要求空间。",
    imageUrl: null,
    imagePath: null,
    isPublished: true,
  },
  {
    id: "prod_senxin_door_panel",
    name: "大王椰森芯健康板 · 门墙柜一体专用基材",
    categoryId: "cat_senxin",
    spec: "1220×2750×18mm",
    ecoGrade: "ENF级",
    unit: "张",
    price: "298.00",
    description:
      "科学定向结构压制，具备卓越抗变形与高平整度表现，支持一门到顶大尺寸柜门定制，握钉力与稳定性兼备。",
    imageUrl: null,
    imagePath: null,
    isPublished: true,
  },
  {
    id: "prod_plywood_moisture",
    name: "大王椰十一层实木多层板 · 防潮橱柜专用",
    categoryId: "cat_plywood",
    spec: "1220×2440×18mm",
    ecoGrade: "ENF级",
    unit: "张",
    price: "215.00",
    description:
      "全桉纵横交错单板热压成型，防潮抗压抗弯强度突出，特别适合厨房地柜、浴室柜及南方潮湿环境柜体。",
    imageUrl: null,
    imagePath: null,
    isPublished: true,
  },
  {
    id: "prod_plywood_9mm",
    name: "大王椰实木多层背板 · 9mm",
    categoryId: "cat_plywood",
    spec: "1220×2440×9mm",
    ecoGrade: "E0级",
    unit: "张",
    price: "118.00",
    description:
      "轻薄高韧性结构，用于衣柜背板、抽屉底板与吊顶基层，防潮防霉、安装便捷。",
    imageUrl: null,
    imagePath: null,
    isPublished: true,
  },
  {
    id: "prod_block_cedar",
    name: "大王椰香杉木细木工板（大芯板）",
    categoryId: "cat_block",
    spec: "1220×2440×18mm",
    ecoGrade: "E0级",
    unit: "张",
    price: "188.00",
    description:
      "天然香杉木条机拼实芯，质地轻盈、吃钉力强、加工不易崩边，适合木工现场打制造型、门套与基层。",
    imageUrl: null,
    imagePath: null,
    isPublished: true,
  },
  {
    id: "prod_veneer_teak",
    name: "大王椰天然木皮饰面板 · 缅甸柚木",
    categoryId: "cat_veneer",
    spec: "1220×2440×3mm",
    ecoGrade: "E0级",
    unit: "张",
    price: "145.00",
    description:
      "精选天然实木薄片贴面，呈现细腻立体木质肌理，适合高端护墙板、造型背景墙与实木感装饰面。",
    imageUrl: null,
    imagePath: null,
    isPublished: true,
  },
  {
    id: "prod_gypsum_damp",
    name: "大王椰防潮纸面石膏板",
    categoryId: "cat_gypsum",
    spec: "1200×2400×9.5mm",
    ecoGrade: "国家A级不燃",
    unit: "张",
    price: "42.00",
    description:
      "高纯度脱硫石膏芯材配防潮护面纸，兼具隔音、防火与抗下陷能力，广泛用于客餐厅吊顶与轻质隔墙。",
    imageUrl: null,
    imagePath: null,
    isPublished: true,
  },
];
