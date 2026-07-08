import type { ReactNode } from "react";
import { BackLink } from "@/components/back-link";
import { ThemeToggle } from "@/components/theme-toggle";
import { eyebrow, pageSubtitle, pageTitle } from "@/lib/ui";

type PageHeaderProps = {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  back?: boolean;
};

// Encabezado coherente para todas las páginas: flecha de volver (arriba a la
// izquierda), marca, título, subtítulo y una zona de acciones a la derecha.
export function PageHeader({
  title,
  subtitle,
  actions,
  back = true,
}: PageHeaderProps) {
  return (
    <header className="mb-8">
      <div className="mb-5 flex items-center justify-between gap-3">
        {back ? <BackLink /> : <span aria-hidden="true" />}
        <ThemeToggle />
      </div>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <p className={eyebrow}>Madera-Mark</p>
          <h1 className={`mt-2 ${pageTitle}`}>{title}</h1>
          {subtitle ? <p className={pageSubtitle}>{subtitle}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}
