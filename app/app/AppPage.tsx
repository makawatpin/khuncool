import type { ReactNode } from "react";

/**
 * Page frame inside the app shell: a heading on desktop (phones show it in the
 * top bar). `hideTitle` for apps that already render their own <h1>.
 */
export default function AppPage({
  title,
  hideTitle = false,
  children,
}: {
  title: string;
  hideTitle?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="w-full px-3 py-4 md:px-6 md:py-6 lg:px-3 lg:py-7 xl:px-8">
      {!hideTitle && (
        <h1 className="m-0 mb-4 hidden font-anuphan text-[24px] font-bold leading-tight text-ink lg:block">
          {title}
        </h1>
      )}
      {children}
    </div>
  );
}
