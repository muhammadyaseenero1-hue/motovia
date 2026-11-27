import { CarsPage } from "../components";
export default async function Page({ searchParams }: { searchParams: Promise<{ cat?: string; location?: string; pickup?: string; return?: string }> }) { const params = await searchParams; return <CarsPage initialCategory={params.cat} location={params.location} pickup={params.pickup} returnDate={params.return} />; }
