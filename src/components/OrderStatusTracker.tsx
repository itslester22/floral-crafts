import React from 'react';
import { Check, Clock, Truck, CheckCircle2, XCircle, CalendarCheck, Wrench } from 'lucide-react';
import type { Order } from '../services/db';

interface OrderStatusTrackerProps {
  order: Order;
}

const productSteps = [
  { key: 'pending', label: 'Pending', icon: Clock },
  { key: 'confirmed', label: 'Confirmed', icon: Check },
  { key: 'shipped', label: 'Shipped', icon: Truck },
  { key: 'delivered', label: 'Delivered', icon: CheckCircle2 },
] as const;

const serviceSteps = [
  { key: 'pending', label: 'Pending', icon: Clock },
  { key: 'confirmed', label: 'Confirmed', icon: Check },
  { key: 'in_progress', label: 'In Progress', icon: Wrench },
  { key: 'completed', label: 'Completed', icon: CheckCircle2 },
] as const;

const statusOrder: Record<string, number> = {
  pending: 0,
  confirmed: 1,
  shipped: 2,
  in_progress: 2,
  delivered: 3,
  completed: 3,
  cancelled: -1,
};

const formatDate = (dateStr?: string) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export const OrderStatusTracker: React.FC<OrderStatusTrackerProps> = ({ order }) => {
  const steps = order.itemType === 'service' ? serviceSteps : productSteps;
  const currentIdx = statusOrder[order.status] ?? 0;
  const isCancelled = order.status === 'cancelled';

  if (isCancelled) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '12px 16px',
        borderRadius: '12px',
        backgroundColor: '#fff5f5',
        border: '1px solid #ffc9c9',
      }}>
        <XCircle size={20} color="#e03131" />
        <div>
          <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#e03131' }}>Order Cancelled</div>
          {order.cancelReason && (
            <div style={{ fontSize: '11px', color: '#868e96', marginTop: '2px' }}>Reason: {order.cancelReason}</div>
          )}
          {order.cancelledAt && (
            <div style={{ fontSize: '10px', color: '#adb5bd', marginTop: '2px' }}>{formatDate(order.cancelledAt)}</div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '4px 0' }}>
      {/* Step indicators */}
      <div style={{ display: 'flex', alignItems: 'flex-start', position: 'relative' }}>
        {steps.map((step, idx) => {
          const isCompleted = idx < currentIdx;
          const isCurrent = idx === currentIdx;
          const StepIcon = step.icon;

          // Timestamp for this step
          let stepDate = order.createdAt || '';
          if (step.key === 'confirmed') stepDate = order.confirmedAt || '';
          if (step.key === 'shipped') stepDate = order.shippedAt || '';
          if (step.key === 'in_progress') stepDate = order.confirmedAt || '';
          if (step.key === 'delivered') stepDate = order.deliveredAt || '';
          if (step.key === 'completed') stepDate = order.completedAt || '';

          return (
            <div key={step.key} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', zIndex: 1 }}>
              {/* Circle */}
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: isCompleted || isCurrent ? 'var(--pinterest-red)' : '#e9ecef',
                color: isCompleted || isCurrent ? '#fff' : '#adb5bd',
                transition: 'all 0.3s',
                boxShadow: isCurrent ? '0 0 0 4px rgba(230, 0, 35, 0.15)' : 'none',
              }}>
                <StepIcon size={16} />
              </div>
              {/* Label */}
              <div style={{
                fontSize: '10px',
                fontWeight: isCurrent ? 'bold' : 'normal',
                color: isCompleted || isCurrent ? 'var(--text-primary)' : 'var(--text-tertiary)',
                marginTop: '6px',
                textAlign: 'center',
                lineHeight: 1.2,
              }}>
                {step.label}
              </div>
              {/* Date */}
              {stepDate && (isCompleted || isCurrent) && (
                <div style={{ fontSize: '9px', color: 'var(--text-tertiary)', marginTop: '2px', textAlign: 'center' }}>
                  {formatDate(stepDate)}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Connector lines */}
      <div style={{ display: 'flex', marginTop: '-24px', padding: '0 16px', position: 'relative', zIndex: 0 }}>
        {steps.slice(0, -1).map((_, idx) => {
          const isCompleted = idx < currentIdx;
          return (
            <div key={idx} style={{ flex: 1, height: '2px', marginLeft: idx === 0 ? '16px' : '0', marginRight: idx === steps.length - 2 ? '16px' : '0', backgroundColor: isCompleted ? 'var(--pinterest-red)' : '#e9ecef', transition: 'background-color 0.3s' }} />
          );
        })}
      </div>

      {/* Tracking number */}
      {order.trackingNumber && (
        <div style={{
          marginTop: '12px',
          padding: '8px 12px',
          backgroundColor: 'var(--bg-secondary)',
          borderRadius: '8px',
          fontSize: '11px',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
        }}>
          <Truck size={14} color="var(--pinterest-red)" />
          <span style={{ color: 'var(--text-secondary)' }}>Tracking:</span>
          <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>{order.trackingNumber}</span>
        </div>
      )}

      {/* Booking slot */}
      {order.bookingSlot && (
        <div style={{
          marginTop: '12px',
          padding: '8px 12px',
          backgroundColor: 'var(--bg-secondary)',
          borderRadius: '8px',
          fontSize: '11px',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
        }}>
          <CalendarCheck size={14} color="var(--pinterest-red)" />
          <span style={{ color: 'var(--text-secondary)' }}>Booked:</span>
          <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>{order.bookingSlot}</span>
        </div>
      )}
    </div>
  );
};
