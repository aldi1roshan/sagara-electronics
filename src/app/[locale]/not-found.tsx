import { SearchX } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <main className="grid min-h-dvh place-content-center">
      <EmptyState icon={SearchX} title={t("title")} description={t("description")}
        action={<div className="flex flex-wrap justify-center gap-3"><Button asChild><Link href="/products">{t("products")}</Link></Button><Button asChild variant="outline"><Link href="/">{t("home")}</Link></Button></div>} />
    </main>
  );
}
