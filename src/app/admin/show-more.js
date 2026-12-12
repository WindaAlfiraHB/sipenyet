"use client";

import { useState } from "react";

export default function ShowMore({ items, renderItem, renderMore, pageSize = 10 }) {
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const visibleItems = items.slice(0, visibleCount);
  const isExpanded = visibleItems.length === items.length;

  return (
    <>
      {visibleItems.map(renderItem)}
      {items.length > pageSize && renderMore(
        items.length - visibleItems.length,
        () => setVisibleCount((count) => isExpanded ? pageSize : Math.min(count + pageSize, items.length)),
        isExpanded,
      )}
    </>
  );
}
