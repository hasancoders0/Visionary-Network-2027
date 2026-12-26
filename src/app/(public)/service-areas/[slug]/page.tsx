import { CatalogDetail, catalogMetadata } from "@/components/public/catalog-detail";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) { return catalogMetadata("service-areas", (await params).slug); }
export default async function Page({ params }: Props) { return <CatalogDetail kind="service-areas" slug={(await params).slug}/>; }
