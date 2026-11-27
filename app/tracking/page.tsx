import { TrackingPage } from "../components";
export default async function Page({ searchParams }: { searchParams: Promise<{ id?: string }> }) { const params = await searchParams; return <TrackingPage initialId={params.id} />; }
