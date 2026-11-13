import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, UploadCloud, Loader2, CheckCircle2, Plus, User as UserIcon, Film, Image as ImageIcon } from 'lucide-react';
import { usePins, useStores } from '../services/db';
import { CreateStoreModal } from '../components/CreateStoreModal';

export const CreatePin: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialStoreId = searchParams.get('storeId') || '';

  const activeUserId = localStorage.getItem('profile_active_uid') || '';
  const { addPin, pins: existingPins } = usePins();
  const reusablePhotoPins = existingPins.filter((pin: any) =>
    pin.sellerId === activeUserId && pin.imageUrl && pin.mediaType !== 'video'
  );
  const { stores, refreshStores } = useStores(activeUserId);

  const [selectedStoreId, setSelectedStoreId] = useState<string>(initialStoreId);
  const [showCreateStoreModal, setShowCreateStoreModal] = useState(false);

  useEffect(() => {
    if (initialStoreId) {
      setSelectedStoreId(initialStoreId);
    }
  }, [initialStoreId]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  
  // Media State
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [imageUrl, setImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [existingPhotoPinId, setExistingPhotoPinId] = useState('');

  const [category, setCategory] = useState<string>('Flowers');
  const [customCategory, setCustomCategory] = useState('');

  // Marketplace modes — can be toggled independently
  const [isSellable, setIsSellable] = useState(false);   // "Buy Now" physical product
  const [isBookable, setIsBookable] = useState(false);   // "Book Appointment" service

  // Sell settings
  const [sellPrice, setSellPrice] = useState('');
  const [stockCount, setStockCount] = useState('10');

  // Booking settings (price is optional)
  const [bookingPrice, setBookingPrice] = useState('');
  const [bookingSlotsText, setBookingSlotsText] = useState('');

  const [errors, setErrors] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  const uploadToCloudinary = async (file: File, isVideo = false): Promise<string> => {
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '';
    const apiKey = import.meta.env.VITE_CLOUDINARY_API_KEY || '';
    const apiSecret = import.meta.env.VITE_CLOUDINARY_API_SECRET || '';
    const timestamp = Math.round(Date.now() / 1000).toString();
    const folder = 'floralcrafts';
    const signatureStringToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const utf8 = new TextEncoder().encode(signatureStringToSign);
    const hashBuffer = await crypto.subtle.digest('SHA-1', utf8);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const signature = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', apiKey);
    formData.append('timestamp', timestamp);
    formData.append('folder', folder);
    formData.append('signature', signature);

    const resourceType = isVideo ? 'video' : 'image';
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.error?.message || 'Failed to upload media to Cloudinary');
    }

    const data = await res.json();
    return data.secure_url;
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExistingPhotoPinId('');
    setUploading(true);
    setErrors([]);
    try {
      const isVid = file.type.startsWith('video/') || mediaType === 'video';
      const url = await uploadToCloudinary(file, isVid);
      if (isVid) {
        setVideoUrl(url);
        setMediaType('video');
        if (!imageUrl) {
          setImageUrl('https://images.unsplash.com/photo-1563241527-3004b7be0ffd?auto=format&fit=crop&w=600&q=80');
        }
      } else {
        setImageUrl(url);
        setMediaType('image');
      }
    } catch (err: any) {
      console.error(err);
      setErrors([err.message || 'Media upload failed. Please try again.']);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const currentErrors: string[] = [];

    if (!title.trim()) currentErrors.push('Title is required');
    if (!description.trim()) currentErrors.push('Description is required');
    if (mediaType === 'image' && !imageUrl.trim()) currentErrors.push('Please upload a Pin image');
    if (mediaType === 'video' && !videoUrl.trim()) currentErrors.push('Please upload a Pin video');
    if (!isSellable && !isBookable) currentErrors.push('Please enable at least one of: Sell or Book Appointment');

    const finalCategory = category === 'Custom' ? customCategory.trim() : category;
    if (category === 'Custom' && !customCategory.trim()) {
      currentErrors.push('Custom category name is required');
    }

    // Sell price is required when "Sell" is checked
    if (isSellable) {
      const parsed = parseFloat(sellPrice);
      if (isNaN(parsed) || parsed <= 0) currentErrors.push('A valid selling price (₱) is required');
    }

    if (currentErrors.length > 0) {
      setErrors(currentErrors);
      return;
    }

    setErrors([]);

    const itemType = isBookable ? 'service' : 'product';

    const finalPrice = isSellable
      ? parseFloat(sellPrice)
      : bookingPrice ? parseFloat(bookingPrice) : 0;

    const slots = isBookable
      ? bookingSlotsText.split(',').map(s => s.trim()).filter(Boolean)
      : undefined;

    addPin({
      title,
      description,
      imageUrl: imageUrl.trim() || videoUrl.trim(),
      videoUrl: videoUrl.trim() || undefined,
      mediaType,
      category: finalCategory,
      isShoppable: isSellable || isBookable,
      isSellable,
      price: finalPrice,
      bookingStartingRate: isBookable && bookingPrice ? parseFloat(bookingPrice) : undefined,
      isBookable,
      itemType,
      stockCount: isSellable && !isBookable ? parseInt(stockCount, 10) : undefined,
      bookingSlots: slots,
      ...(selectedStoreId ? { storeId: selectedStoreId } : {}),
    });

    const activeStore = stores.find(s => s.id === selectedStoreId);
    alert(activeStore ? `Pin published as ${activeStore.name}!` : 'Pin published successfully!');
    
    if (mediaType === 'video') {
      navigate('/watch');
    } else if (selectedStoreId) {
      navigate(`/store/${selectedStoreId}`);
    } else {
      navigate('/');
    }
  };

  return (
    <div className="page-content">
      <div className="create-container animate-fade-in">
        <h2 style={{ fontSize: '20px', fontWeight: 'bold', margin: '8px 0 16px', textAlign: 'center' }}>
          Create a Pin
        </h2>

        {errors.length > 0 && (
          <div style={{ backgroundColor: '#fff5f5', color: '#fa5252', padding: '12px', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '8px' }}>
            {errors.map((err, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
                <AlertCircle size={14} />
                {err}
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

          {/* Post As Selector */}
          <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '14px 16px', borderRadius: '14px', border: '1px solid var(--border-color)' }}>
            <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block', marginBottom: '8px' }}>
              Post As
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              {/* Personal Profile Option */}
              <button
                type="button"
                onClick={() => setSelectedStoreId('')}
                style={{
                  padding: '8px 14px',
                  borderRadius: '20px',
                  border: selectedStoreId === '' ? '2px solid var(--pinterest-red)' : '1px solid var(--border-color)',
                  backgroundColor: selectedStoreId === '' ? '#fff0f6' : 'var(--bg-primary)',
                  color: selectedStoreId === '' ? 'var(--pinterest-red)' : 'var(--text-primary)',
                  fontWeight: selectedStoreId === '' ? 'bold' : 'normal',
                  fontSize: '13px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
              >
                <UserIcon size={15} />
                Personal Account
              </button>

              {/* Store Options */}
              {stores.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedStoreId(s.id)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '20px',
                    border: selectedStoreId === s.id ? '2px solid var(--pinterest-red)' : '1px solid var(--border-color)',
                    backgroundColor: selectedStoreId === s.id ? '#fff0f6' : 'var(--bg-primary)',
                    color: selectedStoreId === s.id ? 'var(--pinterest-red)' : 'var(--text-primary)',
                    fontWeight: selectedStoreId === s.id ? 'bold' : 'normal',
                    fontSize: '13px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                >
                  <img src={s.logoUrl} alt={s.name} style={{ width: '18px', height: '18px', borderRadius: '50%', objectFit: 'cover' }} />
                  🏪 {s.name}
                </button>
              ))}

              {/* Create Store Button */}
              <button
                type="button"
                onClick={() => setShowCreateStoreModal(true)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '20px',
                  border: '1px dashed var(--pinterest-red)',
                  backgroundColor: 'transparent',
                  color: 'var(--pinterest-red)',
                  fontSize: '13px',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  cursor: 'pointer',
                }}
              >
                <Plus size={15} />
                Create Store
              </button>
            </div>
            {selectedStoreId && (
              <p style={{ fontSize: '11px', color: '#1971c2', margin: '8px 0 0', display: 'flex', alignItems: 'center', gap: '4px' }}>
                ℹ️ This Pin will be posted as store <strong>{stores.find(s => s.id === selectedStoreId)?.name}</strong>.
              </p>
            )}
          </div>

          {/* Media Type Format Selector */}
          <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '12px 16px', borderRadius: '14px', border: '1px solid var(--border-color)' }}>
            <label style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block', marginBottom: '8px' }}>
              Media Format
            </label>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                className={mediaType === 'image' ? 'primary' : 'secondary'}
                style={{ flex: 1, padding: '10px', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                onClick={() => setMediaType('image')}
              >
                <ImageIcon size={16} />
                Photo Pin
              </button>
              <button
                type="button"
                className={mediaType === 'video' ? 'primary' : 'secondary'}
                style={{ flex: 1, padding: '10px', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                onClick={() => setMediaType('video')}
              >
                <Film size={16} />
                Video Pin (Reel)
              </button>
            </div>
          </div>

          {/* Media Upload */}
          <div className="form-group">
            <label style={{ fontWeight: '600', marginBottom: '8px', display: 'block' }}>
              {mediaType === 'video' ? 'Video File (MP4, WEBM, MOV)' : 'Pin Image'}
            </label>
            {mediaType === 'image' ? (
              !imageUrl ? (
                <label
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    border: '2px dashed var(--border-color)',
                    borderRadius: '16px',
                    padding: '32px 20px',
                    cursor: uploading ? 'not-allowed' : 'pointer',
                    backgroundColor: 'var(--bg-secondary)',
                    transition: 'border-color 0.2s',
                  }}
                  htmlFor="pin-media-upload"
                >
                  {uploading ? (
                    <>
                      <Loader2 size={28} style={{ animation: 'spin 1s linear infinite', color: 'var(--pinterest-red)' }} />
                      <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Uploading image to Cloudinary...</span>
                    </>
                  ) : (
                    <>
                      <UploadCloud size={28} style={{ color: 'var(--text-tertiary)' }} />
                      <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-primary)' }}>Click to upload image</span>
                      <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>JPG, PNG, WEBP supported</span>
                    </>
                  )}
                  <input
                    id="pin-media-upload"
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleFileChange}
                    disabled={uploading}
                  />
                </label>
              ) : (
                <div style={{ position: 'relative' }}>
                  <img
                    src={imageUrl}
                    alt="Pin preview"
                    style={{ width: '100%', borderRadius: '12px', objectFit: 'cover', maxHeight: '300px' }}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '8px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                    <CheckCircle2 size={14} color="#40c057" />
                    {existingPhotoPinId ? 'Photo selected from your listings' : 'Image uploaded successfully'}
                    <button
                      type="button"
                      style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'var(--pinterest-red)', cursor: 'pointer', fontSize: '12px' }}
                      onClick={() => {
                        setImageUrl('');
                        setExistingPhotoPinId('');
                      }}
                    >
                      Change
                    </button>
                  </div>
                </div>
              )
            ) : (
              !videoUrl ? (
                <label
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    border: '2px dashed var(--border-color)',
                    borderRadius: '16px',
                    padding: '32px 20px',
                    cursor: uploading ? 'not-allowed' : 'pointer',
                    backgroundColor: 'var(--bg-secondary)',
                    transition: 'border-color 0.2s',
                  }}
                  htmlFor="pin-video-upload"
                >
                  {uploading ? (
                    <>
                      <Loader2 size={28} style={{ animation: 'spin 1s linear infinite', color: 'var(--pinterest-red)' }} />
                      <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Uploading video to Cloudinary...</span>
                    </>
                  ) : (
                    <>
                      <Film size={28} style={{ color: 'var(--pinterest-red)' }} />
                      <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-primary)' }}>Click to upload video</span>
                      <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>MP4, WEBM, MOV supported (vertical 9:16 recommended)</span>
                    </>
                  )}
                  <input
                    id="pin-video-upload"
                    type="file"
                    accept="video/*"
                    style={{ display: 'none' }}
                    onChange={handleFileChange}
                    disabled={uploading}
                  />
                </label>
              ) : (
                <div style={{ position: 'relative' }}>
                  <video
                    src={videoUrl}
                    controls
                    style={{ width: '100%', borderRadius: '12px', maxHeight: '350px', backgroundColor: '#000' }}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '8px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                    <CheckCircle2 size={14} color="#40c057" />
                    Video uploaded successfully
                    <button
                      type="button"
                      style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'var(--pinterest-red)', cursor: 'pointer', fontSize: '12px' }}
                      onClick={() => setVideoUrl('')}
                    >
                      Change Video
                    </button>
                  </div>
                </div>
              )
            )}

            {mediaType === 'image' && reusablePhotoPins.length > 0 && (
              <div className="form-group" style={{ marginTop: '12px' }}>
                <label htmlFor="reuse-pin-photo">Or reuse a photo from your listings</label>
                <select
                  id="reuse-pin-photo"
                  className="form-select"
                  value={existingPhotoPinId}
                  onChange={(e) => {
                    const pinId = e.target.value;
                    setExistingPhotoPinId(pinId);
                    const selectedPin = reusablePhotoPins.find((pin: any) => pin.id === pinId);
                    if (selectedPin) {
                      setImageUrl(selectedPin.imageUrl);
                      setVideoUrl('');
                    }
                  }}
                >
                  <option value="">Choose an existing photo</option>
                  {reusablePhotoPins.map((pin: any) => (
                    <option key={pin.id} value={pin.id}>{pin.title}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Title */}
          <div className="form-group">
            <label htmlFor="pin-title">Title</label>
            <input
              type="text"
              id="pin-title"
              className="form-input"
              placeholder="Add a catchy title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          {/* Description */}
          <div className="form-group">
            <label htmlFor="pin-desc">Description</label>
            <textarea
              id="pin-desc"
              className="form-textarea"
              placeholder="What is this Pin about? Materials, sizing, notes..."
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          {/* Category */}
          <div className="form-group">
            <label htmlFor="pin-cat">Category</label>
            <select
              id="pin-cat"
              className="form-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="Flowers">Flowers</option>
              <option value="Crochet">Crochet</option>
              <option value="Plush">Teddy Bears &amp; Plush</option>
              <option value="Candles">Candles &amp; Craft</option>
              <option value="Photography">Photo Services</option>
              <option value="Custom">Custom...</option>
            </select>
          </div>

          {category === 'Custom' && (
            <div className="form-group animate-fade-in">
              <label htmlFor="custom-cat">Custom Category Name</label>
              <input
                type="text"
                id="custom-cat"
                className="form-input"
                placeholder="e.g. Woodwork, Jewelry, Knitting..."
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
              />
            </div>
          )}

          {/* Marketplace Features */}
          <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '16px', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Marketplace Features
            </span>
            <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', margin: '-6px 0 0' }}>
              You can enable one or both options. They work independently.
            </p>

            {/* Sell checkbox */}
            <div style={{ border: '1px solid var(--border-color)', borderRadius: '10px', padding: '12px', backgroundColor: isSellable ? 'var(--bg-primary)' : 'transparent', transition: 'background 0.2s' }}>
              <div className="form-checkbox-group">
                <input
                  type="checkbox"
                  id="check-sellable"
                  checked={isSellable}
                  onChange={(e) => setIsSellable(e.target.checked)}
                />
                <label htmlFor="check-sellable" style={{ fontSize: '13px', fontWeight: 'bold', cursor: 'pointer' }}>
                  🛍️ Sell Product — "Buy Now"
                </label>
              </div>
              <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginLeft: '22px', marginTop: '2px' }}>
                Buyers can purchase this item directly and check out.
              </p>

              {isSellable && (
                <div className="animate-fade-in" style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label htmlFor="sell-price" style={{ fontSize: '12px' }}>Selling Price (₱) <span style={{ color: '#fa5252' }}>*</span></label>
                    <input
                      type="number"
                      id="sell-price"
                      className="form-input"
                      placeholder="e.g. 500"
                      step="0.01"
                      min="1"
                      value={sellPrice}
                      onChange={(e) => setSellPrice(e.target.value)}
                    />
                  </div>
                  {!isBookable && (
                    <div className="form-group" style={{ margin: 0 }}>
                      <label htmlFor="pin-stock" style={{ fontSize: '12px' }}>Stock Quantity</label>
                      <input
                        type="number"
                        id="pin-stock"
                        className="form-input"
                        value={stockCount}
                        min="1"
                        onChange={(e) => setStockCount(e.target.value)}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Book Appointment checkbox */}
            <div style={{ border: '1px solid var(--border-color)', borderRadius: '10px', padding: '12px', backgroundColor: isBookable ? 'var(--bg-primary)' : 'transparent', transition: 'background 0.2s' }}>
              <div className="form-checkbox-group">
                <input
                  type="checkbox"
                  id="check-bookable"
                  checked={isBookable}
                  onChange={(e) => setIsBookable(e.target.checked)}
                />
                <label htmlFor="check-bookable" style={{ fontSize: '13px', fontWeight: 'bold', cursor: 'pointer' }}>
                  📅 Book Appointment — "Book Now"
                </label>
              </div>
              <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginLeft: '22px', marginTop: '2px' }}>
                Clients can request an appointment — you'll be notified to confirm via chat.
              </p>

              {isBookable && (
                <div className="animate-fade-in" style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label htmlFor="booking-price" style={{ fontSize: '12px' }}>
                      Starting Rate (₱) <span style={{ color: 'var(--text-tertiary)' }}>— optional</span>
                    </label>
                    <input
                      type="number"
                      id="booking-price"
                      className="form-input"
                      placeholder="Leave blank if pricing is discussed via chat"
                      step="0.01"
                      min="0"
                      value={bookingPrice}
                      onChange={(e) => setBookingPrice(e.target.value)}
                    />
                    {bookingPrice && (
                      <span style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '4px', display: 'block' }}>
                        Buyers will see: "Rates start at ₱{parseFloat(bookingPrice || '0').toFixed(2)}"
                      </span>
                    )}
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label htmlFor="booking-slots" style={{ fontSize: '12px' }}>
                      Available Time Slots <span style={{ color: 'var(--text-tertiary)' }}>— comma-separated, optional</span>
                    </label>
                    <textarea
                      id="booking-slots"
                      className="form-textarea"
                      placeholder="e.g. Aug 1 10:00 AM, Aug 2 2:00 PM, Aug 3 4:00 PM"
                      rows={2}
                      style={{ fontSize: '12px' }}
                      value={bookingSlotsText}
                      onChange={(e) => setBookingSlotsText(e.target.value)}
                    />
                    <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                      Leave blank if you prefer to arrange schedule through chat.
                    </span>
                  </div>
                </div>
              )}
            </div>

            {isSellable && isBookable && (
              <div style={{ fontSize: '12px', color: '#1971c2', backgroundColor: '#e7f5ff', padding: '8px 12px', borderRadius: '8px', display: 'flex', gap: '6px' }}>
                <span>ℹ️</span>
                <span>Both modes are on. Buyers can purchase the product directly, <strong>and</strong> clients can book an appointment — independently.</span>
              </div>
            )}
          </div>

          <button type="submit" className="primary" style={{ width: '100%', padding: '14px', fontSize: '15px' }}>
            Publish Pin
          </button>
        </form>
      </div>

      <CreateStoreModal
        isOpen={showCreateStoreModal}
        onClose={() => setShowCreateStoreModal(false)}
        onStoreCreated={(newStore) => {
          refreshStores();
          setSelectedStoreId(newStore.id);
        }}
        activeUserId={activeUserId}
      />
    </div>
  );
};
