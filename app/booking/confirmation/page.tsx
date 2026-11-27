import { ConfirmationPage } from "../../components";
export default async function Page({ searchParams }: { searchParams: Promise<{ id?: string }> }) { const params = await searchParams; return <ConfirmationPage initialId={params.id} />; }
