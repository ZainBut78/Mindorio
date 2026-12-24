import { Fragment } from 'react';
import { cn } from './cn';

export interface BreadcrumbItem {
  name: string;
  href: string;
}

/** On phones the trail ends before the current page: its name is the heading right below. */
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
                  'min-h-[2.75rem] items-center',
                  last ? 'hidden sm:inline-flex' : 'inline-flex',
                )}
              >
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
                <li
                  aria-hidden="true"
                  className={cn('text-faint', i === items.length - 2 && 'hidden sm:block')}
                >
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
