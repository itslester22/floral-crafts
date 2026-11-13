import React, { useState } from 'react';
import { X, Store as StoreIcon, UploadCloud, Loader2 } from 'lucide-react';
import { createStore, updateStore, type Store } from '../services/db';

interface CreateStoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStoreCreated: (store: Store) => void;
  activeUserId: string;
  initialStore?: Store;
}

export const CreateStoreModal: React.FC<CreateStoreModalProps> = ({
  isOpen,
  onClose,
  onStoreCreated,
  activeUserId,
  initialStore,
}) => {
  const isEditing = !!initialStore;
  const [name, setName] = useState(initialStore?.name || '');
  const [username, setUsername] = useState(initialStore?.username || '');
  const [category, setCategory] = useState(initialStore?.category || 'Flowers');
  const [description, setDescription] = useState(initialStore?.description || '');
  const [logoUrl, setLogoUrl] = useState(initialStore?.logoUrl || '');
  const [bannerUrl, setBannerUrl] = useState(initialStore?.bannerUrl || '');
  const [gcashNumber, setGcashNumber] = useState(initialStore?.gcashNumber || '');
  const [gcashQrUrl, setGcashQrUrl] = useState(initialStore?.gcashQrUrl || '');

  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [uploadingQr, setUploadingQr] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const uploadToCloudinary = async (file: File): Promise<string> => {
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '';
    const apiKey = import.meta.env.VITE_CLOUDINARY_API_KEY || '';
    const apiSecret = import.meta.env.VITE_CLOUDINARY_API_SECRET || '';
    const timestamp = Math.round(Date.now() / 1000).toString();
    const folder = 'floralcrafts_stores';
    const signatureStringToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const utf8 = new TextEncoder().encode(signatureStringToSign);
    const hashBuffer = await crypto.subtle.digest('SHA-1', utf8);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const signature = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', apiKey);
    formData.append('timestamp', timestamp);
    formData.append('folder', folder);
    formData.append('signature', signature);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.error?.message || 'Failed to upload image');
    }

    const data = await res.json();
    return data.secure_url;
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setError('');
    try {
      const url = await uploadToCloudinary(file);
      setLogoUrl(url);
    } catch (err: any) {
      setError('Logo upload failed. Please try again.');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBanner(true);
    setError('');
    try {
      const url = await uploadToCloudinary(file);
      setBannerUrl(url);
    } catch (err: any) {
      setError('Banner upload failed. Please try again.');
    } finally {
      setUploadingBanner(false);
    }
  };

  const handleQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingQr(true);
    setError('');
    try {
      const url = await uploadToCloudinary(file);
      setGcashQrUrl(url);
    } catch (err: any) {
      setError('QR code upload failed. Please try again.');
    } finally {
      setUploadingQr(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('Store Name is required');
    if (!username.trim()) return setError('Store handle/username is required');
    if (!description.trim()) return setError('Store Description is required');
    if (!activeUserId) return setError('You must be logged in to create a store');

    setSubmitting(true);
    setError('');

    try {
      const formattedHandle = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
      const defaultLogo = logoUrl.trim() || `https://api.dicebear.com/7.x/shapes/svg?seed=${name}`;
      
      if (isEditing && initialStore) {
        const updated = await updateStore(initialStore.id, {
          name: name.trim(),
          username: formattedHandle,
          logoUrl: defaultLogo,
          bannerUrl: bannerUrl.trim() || undefined,
          description: description.trim(),
          category,
          gcashNumber: gcashNumber.trim() || undefined,
          gcashQrUrl: gcashQrUrl.trim() || undefined,
        });
        onStoreCreated(updated);
      } else {
        const newStore = await createStore({
          name: name.trim(),
          username: formattedHandle,
          ownerId: activeUserId,
          logoUrl: defaultLogo,
          bannerUrl: bannerUrl.trim() || undefined,
          description: description.trim(),
          category,
          gcashNumber: gcashNumber.trim() || undefined,
          gcashQrUrl: gcashQrUrl.trim() || undefined,
        });
        onStoreCreated(newStore);
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create store.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="save-sheet-backdrop" style={{ zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }} onClick={onClose}>
      <div
        className="save-sheet animate-fade-in"
        style={{
          maxWidth: '520px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          borderRadius: '20px',
          padding: '24px',
          backgroundColor: 'var(--bg-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ backgroundColor: '#fff0f6', padding: '8px', borderRadius: '12px', color: 'var(--pinterest-red)' }}>
              <StoreIcon size={24} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 'bold' }}>{isEditing ? 'Edit Store' : 'Create a Store'}</h3>
              <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>{isEditing ? 'Update your store details & payment info' : 'Build your brand & post Pins as a store'}</span>
            </div>
          </div>
          <button type="button" className="pin-icon-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {error && (
          <div style={{ backgroundColor: '#fff5f5', color: '#fa5252', padding: '10px 14px', borderRadius: '10px', fontSize: '13px', marginBottom: '16px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Store Name */}
          <div className="form-group" style={{ margin: 0 }}>
            <label style={{ fontSize: '13px', fontWeight: 'bold' }}>Store Name <span style={{ color: '#fa5252' }}>*</span></label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. FloraCraft Studio"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          {/* Store Username / Handle */}
          <div className="form-group" style={{ margin: 0 }}>
            <label style={{ fontSize: '13px', fontWeight: 'bold' }}>Store Handle (@) <span style={{ color: '#fa5252' }}>*</span></label>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)', fontWeight: 'bold' }}>@</span>
              <input
                type="text"
                className="form-input"
                style={{ paddingLeft: '28px' }}
                placeholder="floracraft_studio"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Category */}
          <div className="form-group" style={{ margin: 0 }}>
            <label style={{ fontSize: '13px', fontWeight: 'bold' }}>Primary Category</label>
            <select
              className="form-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="Flowers">🌸 Flowers &amp; Bouquets</option>
              <option value="Crochet">🧶 Crochet &amp; Yarn Crafts</option>
              <option value="Plush">🧸 Teddy Bears &amp; Plush Toys</option>
              <option value="Candles">🕯️ Scented Candles &amp; Wax</option>
              <option value="Photography">📸 Photo Services &amp; Events</option>
              <option value="Art & Crafts">🎨 General Arts &amp; Crafts</option>
            </select>
          </div>

          {/* Description */}
          <div className="form-group" style={{ margin: 0 }}>
            <label style={{ fontSize: '13px', fontWeight: 'bold' }}>Store Bio / Description <span style={{ color: '#fa5252' }}>*</span></label>
            <textarea
              className="form-textarea"
              rows={3}
              placeholder="Tell customers about your handmade creations, materials, and turnaround time..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          {/* Logo & Banner Upload */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>Store Logo</label>
              <label style={{ border: '1px dashed var(--border-color)', borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', backgroundColor: 'var(--bg-secondary)', height: '90px' }}>
                {uploadingLogo ? (
                  <Loader2 size={20} className="animate-spin" style={{ color: 'var(--pinterest-red)' }} />
                ) : logoUrl ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                    <img src={logoUrl} alt="Logo" style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} />
                    <span style={{ fontSize: '10px', color: '#40c057' }}>✓ Uploaded</span>
                  </div>
                ) : (
                  <>
                    <UploadCloud size={20} style={{ color: 'var(--text-tertiary)' }} />
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>Upload Logo</span>
                  </>
                )}
                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleLogoUpload} disabled={uploadingLogo} />
              </label>
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>Cover Banner</label>
              <label style={{ border: '1px dashed var(--border-color)', borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', backgroundColor: 'var(--bg-secondary)', height: '90px' }}>
                {uploadingBanner ? (
                  <Loader2 size={20} className="animate-spin" style={{ color: 'var(--pinterest-red)' }} />
                ) : bannerUrl ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                    <img src={bannerUrl} alt="Banner" style={{ width: '60px', height: '30px', borderRadius: '6px', objectFit: 'cover' }} />
                    <span style={{ fontSize: '10px', color: '#40c057' }}>✓ Uploaded</span>
                  </div>
                ) : (
                  <>
                    <UploadCloud size={20} style={{ color: 'var(--text-tertiary)' }} />
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>Upload Banner</span>
                  </>
                )}
                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleBannerUpload} disabled={uploadingBanner} />
              </label>
            </div>
          </div>

          {/* Payment Info - GCash */}
          <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: '12px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '6px' }}>
              💳 Payment Info <span style={{ fontSize: '11px', fontWeight: 'normal', color: 'var(--text-tertiary)' }}>(optional)</span>
            </h4>
            <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-tertiary)', lineHeight: 1.4 }}>
              Add your GCash number or QR code so buyers can pay you directly.
            </p>
            <div className="form-group" style={{ margin: 0 }}>
              <label style={{ fontSize: '12px', fontWeight: 'bold' }}>GCash Mobile Number</label>
              <input
                type="tel"
                className="form-input"
                placeholder="09XX XXX XXXX"
                value={gcashNumber}
                onChange={(e) => setGcashNumber(e.target.value)}
              />
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>GCash QR Code</label>
              <label style={{ border: '1px dashed var(--border-color)', borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', backgroundColor: 'var(--bg-primary)', minHeight: '100px' }}>
                {uploadingQr ? (
                  <Loader2 size={20} className="animate-spin" style={{ color: 'var(--pinterest-red)' }} />
                ) : gcashQrUrl ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                    <img src={gcashQrUrl} alt="GCash QR" style={{ width: '80px', height: '80px', borderRadius: '8px', objectFit: 'contain' }} />
                    <span style={{ fontSize: '10px', color: '#40c057' }}>✓ QR uploaded</span>
                  </div>
                ) : (
                  <>
                    <UploadCloud size={20} style={{ color: 'var(--text-tertiary)' }} />
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>Upload QR Code</span>
                  </>
                )}
                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleQrUpload} disabled={uploadingQr} />
              </label>
            </div>
          </div>

          <button
            type="submit"
            className="primary"
            disabled={submitting || uploadingLogo || uploadingBanner || uploadingQr}
            style={{ width: '100%', padding: '14px', fontSize: '15px', marginTop: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
          >
            {submitting ? <Loader2 size={18} className="animate-spin" /> : <StoreIcon size={18} />}
            {submitting ? (isEditing ? 'Updating...' : 'Creating Store...') : (isEditing ? 'Update Store' : 'Create Store')}
          </button>
        </form>
      </div>
    </div>
  );
};
