import { Fragment } from 'react';
import { cn } from './cn';

export interface BreadcrumbItem {
  name: string;
  href: string;
}

/** On phones the trail stays on one line, so that it never pushes a game down. A long name is cut. */
export function Breadcrumbs({ items, label }: { items: BreadcrumbItem[]; label: string }) {
  return (
    <nav aria-label={label} className="-mb-3 sm:mb-0">
      <ol className="flex items-center gap-x-2 text-sm text-muted sm:flex-wrap">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <Fragment key={item.href}>
              <li
                className={cn(
                  'inline-flex min-h-[2.75rem] items-center',
                  last ? 'min-w-0' : 'shrink-0',
                )}
              >
                {last ? (
                  <span aria-current="page" className="truncate text-text">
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
