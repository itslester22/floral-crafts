import React from 'react';

interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  borderRadius?: string | number;
  className?: string;
  style?: React.CSSProperties;
}

/** Generic shimmer block — use for rectangles, images, cards, etc. */
export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 16,
  borderRadius = 8,
  className = '',
  style = {},
}) => (
  <span
    className={`skeleton ${className}`}
    style={{ width, height, borderRadius, display: 'block', ...style }}
  />
);

/** Circular shimmer — for avatars */
export const SkeletonCircle: React.FC<{ size?: number; style?: React.CSSProperties }> = ({
  size = 40,
  style = {},
}) => (
  <span
    className="skeleton-circle"
    style={{ width: size, height: size, display: 'block', flexShrink: 0, ...style }}
  />
);

/** Short text line shimmer */
export const SkeletonText: React.FC<{ width?: string | number; style?: React.CSSProperties }> = ({
  width = '70%',
  style = {},
}) => (
  <span
    className="skeleton-text"
    style={{ width, display: 'block', ...style }}
  />
);

/* ─── COMPOSED SKELETONS PER SCREEN ─── */

/** Masonry pin card skeleton */
export const PinCardSkeleton: React.FC<{ height?: number }> = ({ height = 200 }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
    <Skeleton height={height} borderRadius={16} />
    <SkeletonText width="75%" />
    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
      <SkeletonCircle size={20} />
      <SkeletonText width="50%" style={{ height: 10 }} />
    </div>
  </div>
);

/** Masonry grid skeleton — 2 columns of varied-height cards */
export const MasonrySkeletonLoader: React.FC<{ count?: number }> = ({ count = 8 }) => {
  const heights = [180, 240, 160, 280, 220, 190, 250, 170];
  const leftCol = Array.from({ length: Math.ceil(count / 2) }, (_, i) => heights[i % heights.length]);
  const rightCol = Array.from({ length: Math.floor(count / 2) }, (_, i) => heights[(i + 1) % heights.length]);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', padding: '0 0 16px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {leftCol.map((h, i) => <PinCardSkeleton key={i} height={h} />)}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {rightCol.map((h, i) => <PinCardSkeleton key={i} height={h} />)}
      </div>
    </div>
  );
};

/** Profile page header skeleton */
export const ProfileHeaderSkeleton: React.FC = () => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
    {/* Cover */}
    <Skeleton width="100%" height={140} borderRadius={0} />
    {/* Avatar — overlaps cover */}
    <div style={{ marginTop: -56, zIndex: 1 }}>
      <SkeletonCircle size={96} style={{ border: '3px solid white' }} />
    </div>
    {/* Name */}
    <SkeletonText width={140} style={{ height: 18 }} />
    {/* Handle */}
    <SkeletonText width={100} style={{ height: 12 }} />
    {/* Stats row */}
    <div style={{ display: 'flex', gap: '24px', marginTop: '4px' }}>
      {[80, 90, 70].map((w, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
          <SkeletonText width={36} style={{ height: 16 }} />
          <SkeletonText width={w} style={{ height: 10 }} />
        </div>
      ))}
    </div>
  </div>
);

/** Pin detail skeleton */
export const PinDetailSkeleton: React.FC = () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '16px' }}>
    {/* Image */}
    <Skeleton height={340} borderRadius={16} />
    {/* Title */}
    <SkeletonText width="80%" style={{ height: 20 }} />
    {/* Description lines */}
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <SkeletonText width="100%" />
      <SkeletonText width="90%" />
      <SkeletonText width="60%" />
    </div>
    {/* Creator row */}
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '8px' }}>
      <SkeletonCircle size={44} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '5px' }}>
        <SkeletonText width="50%" style={{ height: 13 }} />
        <SkeletonText width="35%" style={{ height: 10 }} />
      </div>
      <Skeleton width={72} height={32} borderRadius={24} />
      <Skeleton width={72} height={32} borderRadius={24} />
    </div>
    {/* Action card */}
    <Skeleton height={140} borderRadius={16} />
  </div>
);

/** Notification / inbox item skeleton */
export const NotifItemSkeleton: React.FC = () => (
  <div style={{ display: 'flex', gap: '12px', alignItems: 'center', padding: '10px 0' }}>
    <SkeletonCircle size={42} />
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <SkeletonText width="65%" style={{ height: 12 }} />
      <SkeletonText width="45%" style={{ height: 10 }} />
    </div>
    <Skeleton width={42} height={42} borderRadius={8} />
  </div>
);

/** Chat list item skeleton */
export const ChatItemSkeleton: React.FC = () => (
  <div style={{ display: 'flex', gap: '12px', alignItems: 'center', padding: '12px', borderRadius: '12px', border: '1px solid var(--border-color)', marginBottom: '8px' }}>
    <SkeletonCircle size={44} />
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <SkeletonText width="55%" style={{ height: 13 }} />
      <SkeletonText width="75%" style={{ height: 10 }} />
    </div>
  </div>
);

/** Cart item skeleton */
export const CartItemSkeleton: React.FC = () => (
  <div style={{ display: 'flex', gap: '12px', alignItems: 'center', padding: '12px', borderRadius: '12px', border: '1px solid var(--border-color)', marginBottom: '10px' }}>
    <Skeleton width={72} height={72} borderRadius={10} />
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <SkeletonText width="70%" style={{ height: 13 }} />
      <SkeletonText width="40%" style={{ height: 11 }} />
      <SkeletonText width="30%" style={{ height: 14 }} />
    </div>
  </div>
);

/** Order item skeleton */
export const OrderItemSkeleton: React.FC = () => (
  <div style={{ display: 'flex', gap: '12px', alignItems: 'center', padding: '14px', borderRadius: '14px', border: '1px solid var(--border-color)', marginBottom: '10px' }}>
    <Skeleton width={64} height={64} borderRadius={10} />
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '7px' }}>
      <SkeletonText width="75%" style={{ height: 13 }} />
      <SkeletonText width="45%" style={{ height: 11 }} />
      <Skeleton width={80} height={22} borderRadius={10} />
    </div>
  </div>
);
