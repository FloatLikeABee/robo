import { Box } from '@mui/material';

export default function BentoMasterRail({ items, selectedId, onSelect, loading, empty }) {
  const list = items || [];
  const showSkeleton = Boolean(loading) && list.length === 0;

  return (
    <Box className="bento-master-rail" sx={{ width: '100%', minHeight: 0, overflow: 'auto' }}>
      {showSkeleton ? (
        <Box className="bento-skeleton" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <Box key={i} className="bento-master-skeleton-tile" />
          ))}
        </Box>
      ) : list.length === 0 ? (
        empty || null
      ) : (
        list.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`bento-master-tile${selectedId === item.id ? ' is-selected' : ''}`}
            onClick={() => onSelect(item.id)}
          >
            <span className="bento-master-primary">{item.primary}</span>
            {item.secondary ? <span className="bento-master-secondary">{item.secondary}</span> : null}
          </button>
        ))
      )}
    </Box>
  );
}
