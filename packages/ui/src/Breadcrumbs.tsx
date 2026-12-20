import { Fragment } from 'react';

export interface BreadcrumbItem {
  name: string;
  href: string;
}

export function Breadcrumbs({ items, label }: { items: BreadcrumbItem[]; label: string }) {
  return (
    <nav aria-label={label}>
      <ol className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <Fragment key={item.href}>
              <li className="inline-flex min-h-[2.75rem] items-center">
                {last ? (
                  <span aria-current="page" className="text-text">
                    {item.name}
                  </span>
                ) : (
                  <a href={item.href} className="inline-flex min-h-[2.75rem] items-center">
                    {item.name}
                  </a>
                )}
              </li>
              {!last && (
                <li aria-hidden="true" className="text-faint">
                  /
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
