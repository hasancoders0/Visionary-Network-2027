import { CatalogDetail, catalogMetadata } from "@/components/public/catalog-detail";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) { return catalogMetadata("tools", (await params).slug); }
export default async function Page({ params }: Props) { return <CatalogDetail kind="tools" slug={(await params).slug}/>; }
