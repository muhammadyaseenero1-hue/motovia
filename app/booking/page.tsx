import { BookingPage } from "../components";
export default async function Page({ searchParams }: { searchParams: Promise<{ car?: string }> }) { const params = await searchParams; return <BookingPage initialCar={params.car} />; }
