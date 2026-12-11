import { formatCategory, getCategoryStyle } from '../utils/formatters';

export default function CategoryBadge({ category }) {
  const style = getCategoryStyle(category);
  return (
    <span className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-medium ${style.pill}`}>
      {formatCategory(category)}
    </span>
  );
}
