import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, X, MapPin, IndianRupee, Calendar, Package } from 'lucide-react';
import { useLanguage } from '@/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { useNotifications } from '@/contexts/NotificationContext';

const postTypes = [
  { id: 'sell', label: 'Sell', labelHi: 'बेचें', icon: '🛒' },
  { id: 'rent', label: 'Rent', labelHi: 'किराये पर दें', icon: '🔄' },
  { id: 'service', label: 'Service', labelHi: 'सेवा', icon: '🛠️' },
  { id: 'labor', label: 'Labor', labelHi: 'मजदूरी', icon: '👷' },
];

const categories: Record<string, { name: string; nameHi: string; items: string[] }> = {
  vegetables: { name: 'Vegetables', nameHi: 'सब्जियां', items: ['tomato', 'potato', 'onion', 'cabbage', 'cauliflower', 'brinjal', 'ladyfinger', 'spinach', 'carrot', 'beans', 'peas', 'cucumber'] },
  fruits: { name: 'Fruits', nameHi: 'फल', items: ['mango', 'banana', 'apple', 'orange', 'grapes', 'papaya', 'pomegranate', 'guava', 'watermelon'] },
  grains: { name: 'Grains', nameHi: 'अनाज', items: ['wheat', 'rice', 'maize', 'barley', 'jowar', 'bajra', 'ragi', 'oats'] },
  pulses: { name: 'Pulses', nameHi: 'दालें', items: ['chana', 'moong', 'urad', 'masoor', 'arhar', 'rajma'] },
  oilseeds: { name: 'Oilseeds', nameHi: 'तिलहन', items: ['groundnut', 'soybean', 'mustard', 'sunflower', 'sesame', 'cotton'] },
  spices: { name: 'Spices', nameHi: 'मसाले', items: ['turmeric', 'cumin', 'coriander', 'cardamom', 'clove', 'pepper'] },
  dairy: { name: 'Dairy', nameHi: 'डेयरी', items: ['milk', 'curd', 'ghee', 'paneer', 'butter'] },
  organic: { name: 'Organic', nameHi: 'जैविक', items: ['organic-vegetables', 'organic-grains', 'organic-fruits', 'organic-spices'] },
  fertilizers: { name: 'Fertilizers', nameHi: 'खाद', items: ['urea', 'dap', 'npk', 'organic', 'vermicompost', 'potash'] },
  pesticides: { name: 'Pesticides', nameHi: 'कीटनाशक', items: ['insecticide', 'fungicide', 'herbicide', 'bio-pesticide'] },
  seeds: { name: 'Seeds', nameHi: 'बीज', items: ['vegetable', 'grain', 'pulse', 'flower', 'hybrid', 'organic'] },
  equipment: { name: 'Equipment', nameHi: 'उपकरण', items: ['tractor', 'plough', 'harrow', 'cultivator', 'rotavator', 'seeder', 'sprayer', 'thresher', 'harvester', 'pump', 'drip', 'sprinkler'] },
  tools: { name: 'Tools', nameHi: 'औजार', items: ['hand-tools', 'power-tools', 'garden-tools'] },
  livestock: { name: 'Livestock', nameHi: 'पशुधन', items: ['cow', 'buffalo', 'goat', 'sheep', 'poultry', 'pig', 'horse'] },
  feed: { name: 'Animal Feed', nameHi: 'पशु आहार', items: ['cattle-feed', 'poultry-feed', 'fish-feed', 'supplements'] },
  land: { name: 'Land', nameHi: 'जमीन', items: ['agricultural-land', 'plot', 'farmhouse', 'warehouse'] },
  labor: { name: 'Labor Services', nameHi: 'मजदूरी सेवाएं', items: ['harvesting', 'planting', 'weeding', 'irrigation', 'spraying', 'loading', 'driving', 'general'] },
  transport: { name: 'Transport', nameHi: 'परिवहन', items: ['local', 'mandi', 'interstate', 'cold-storage'] },
  other: { name: 'Other', nameHi: 'अन्य', items: [] },
};

const priceTypes = [
  { id: 'fixed', label: 'Fixed Price' },
  { id: 'negotiable', label: 'Negotiable' },
  { id: 'per-kg', label: 'Per KG' },
  { id: 'per-quintal', label: 'Per Quintal' },
  { id: 'per-piece', label: 'Per Piece' },
  { id: 'per-day', label: 'Per Day' },
  { id: 'per-hour', label: 'Per Hour' },
  { id: 'per-month', label: 'Per Month' },
  { id: 'per-acre', label: 'Per Acre' },
];

const units = [
  { id: 'kg', label: 'KG' },
  { id: 'quintal', label: 'Quintal' },
  { id: 'ton', label: 'Ton' },
  { id: 'piece', label: 'Piece' },
  { id: 'bag', label: 'Bag' },
  { id: 'liter', label: 'Liter' },
  { id: 'acre', label: 'Acre' },
  { id: 'day', label: 'Day' },
  { id: 'hour', label: 'Hour' },
  { id: 'month', label: 'Month' },
  { id: 'trip', label: 'Trip' },
  { id: 'job', label: 'Job' },
];

const states = ['Maharashtra', 'Gujarat', 'Rajasthan', 'Madhya Pradesh', 'Karnataka', 'Tamil Nadu', 'Andhra Pradesh', 'Telangana', 'Punjab', 'Haryana', 'Uttar Pradesh', 'Bihar', 'West Bengal', 'Odisha', 'Chhattisgarh', 'Jharkhand', 'Assam', 'Kerala'];

const CreatePost: React.FC = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { addNotification } = useNotifications();

  const [formData, setFormData] = useState({
    postType: 'sell',
    title: '',
    description: '',
    category: '',
    subcategory: '',
    customCategory: '',
    customSubcategory: '',
    price: '',
    priceType: 'fixed',
    quantity: '1',
    unit: 'kg',
    city: '',
    state: '',
    address: '',
    deliveryAvailable: false,
    deliveryRadius: '',
    deliveryCharge: '',
    contactVisible: true,
    whatsappEnabled: true,
    phone: '',
    // Rent-specific
    rentDuration: '',
    securityDeposit: '',
    // Service-specific
    serviceArea: '',
    availability: 'daily',
    // Labor-specific
    skillType: '',
    experienceYears: '',
    workSchedule: 'full-day',
  });

  const [images, setImages] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || images.length >= 5) return;

    const filesToUpload = Array.from(files).slice(0, 5 - images.length);
    setUploadingImages(true);

    const apiUrl = localStorage.getItem('cropconnect_api_url') || import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
    const baseUrl = apiUrl.replace('/api', '');

    const uploadedUrls: string[] = [];
    for (const file of filesToUpload) {
      try {
        const formData = new FormData();
        formData.append('image', file);
        const response = await fetch(`${apiUrl}/upload/image`, {
          method: 'POST',
          body: formData,
        });
        if (response.ok) {
          const result = await response.json();
          if (result.success && result.url) {
            uploadedUrls.push(result.url);
          }
        } else {
          // Fallback: use blob URL for preview only (won't persist)
          uploadedUrls.push(URL.createObjectURL(file));
        }
      } catch {
        // Fallback: use blob URL for preview only
        uploadedUrls.push(URL.createObjectURL(file));
      }
    }

    setImages(prev => [...prev, ...uploadedUrls]);
    setUploadingImages(false);
  };

  const removeImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title || !formData.price || !formData.city || !formData.state) {
      toast({ title: 'Missing Fields', description: 'Please fill title, price, city, and state', variant: 'destructive' });
      return;
    }

    const token = localStorage.getItem('cropconnect_token');
    if (!token) {
      toast({ title: 'Not logged in', description: 'Please log in to create a post', variant: 'destructive' });
      return;
    }

    // Category: use custom if "other" selected or no category
    const finalCategory = formData.category === 'other'
      ? formData.customCategory || 'other'
      : formData.category || 'other';
    const finalSubcategory = (formData.category === 'other' || formData.subcategory === 'custom')
      ? formData.customSubcategory
      : formData.subcategory;

    setIsSubmitting(true);

    try {
      const postData = {
        postType: formData.postType,
        title: formData.title,
        description: formData.description,
        category: finalSubcategory ? `${finalCategory}-${finalSubcategory}` : finalCategory,
        price: Number(formData.price),
        priceType: formData.priceType,
        quantity: Number(formData.quantity),
        unit: formData.unit,
        deliveryAvailable: formData.deliveryAvailable,
        deliveryRadius: formData.deliveryRadius ? Number(formData.deliveryRadius) : 0,
        deliveryCharge: formData.deliveryCharge ? Number(formData.deliveryCharge) : 0,
        contactVisible: formData.contactVisible,
        whatsappEnabled: formData.whatsappEnabled,
        phone: formData.phone,
        location: { city: formData.city, state: formData.state, address: formData.address },
        images: images.map(url => ({ url })),
        // Type-specific fields
        ...(formData.postType === 'rent' && {
          rentDuration: formData.rentDuration,
          securityDeposit: formData.securityDeposit ? Number(formData.securityDeposit) : 0,
        }),
        ...(formData.postType === 'service' && {
          serviceArea: formData.serviceArea,
          availability: formData.availability,
        }),
        ...(formData.postType === 'labor' && {
          skillType: formData.skillType,
          experienceYears: formData.experienceYears ? Number(formData.experienceYears) : 0,
          workSchedule: formData.workSchedule,
        }),
      };

      const apiUrl = localStorage.getItem('cropconnect_api_url') || import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
      const response = await fetch(`${apiUrl}/universal-posts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(postData),
      });

      const result = await response.json();

      if (response.ok && result.success) {
        // ✅ Successfully saved to database
        addNotification({
          type: 'system',
          title: 'Post Created!',
          description: `Your ${formData.postType} post "${formData.title}" is now live in the marketplace`,
          link: '/marketplace',
        });
        toast({ title: '✅ Post Created!', description: 'Your post is now live in the marketplace' });
        navigate('/marketplace');
      } else {
        // ❌ Backend returned an error — show it to the user
        const errorMsg = result.message || `Server error (${response.status})`;
        toast({
          title: 'Failed to create post',
          description: errorMsg,
          variant: 'destructive'
        });
      }
    } catch (error) {
      // Network error — backend not reachable
      toast({
        title: 'Connection Error',
        description: 'Could not reach the server. Make sure the backend is running on port 5000.',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedCategory = formData.category ? categories[formData.category] : null;
  const subcategoryItems = selectedCategory?.items || [];

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-10 bg-background border-b px-4 py-3 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft size={20} />
        </Button>
        <h1 className="text-lg font-bold">Post Anything</h1>
      </div>

      <form onSubmit={handleSubmit} className="p-4 space-y-6 max-w-2xl mx-auto">
        {/* Post Type */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">What do you want to do?</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              {postTypes.map(type => (
                <Button
                  key={type.id}
                  type="button"
                  variant={formData.postType === type.id ? 'default' : 'outline'}
                  className="h-16 flex-col gap-1"
                  onClick={() => setFormData({ ...formData, postType: type.id })}
                >
                  <span className="text-xl">{type.icon}</span>
                  <span>{type.label}</span>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Basic Info */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Basic Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                placeholder={formData.postType === 'labor' ? 'e.g., Experienced Harvester Available' : formData.postType === 'rent' ? 'e.g., Tractor for Rent' : formData.postType === 'service' ? 'e.g., Pesticide Spraying Service' : 'e.g., Fresh Tomatoes for Sale'}
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                maxLength={200}
              />
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Describe in detail... (you can write anything)"
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
                rows={4}
                maxLength={5000}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Category</Label>
                <Select value={formData.category} onValueChange={val => setFormData({ ...formData, category: val, subcategory: '', customSubcategory: '' })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent className="bg-background max-h-60">
                    {Object.entries(categories).map(([key, cat]) => (
                      <SelectItem key={key} value={key}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Subcategory</Label>
                {formData.category === 'other' ? (
                  <Input
                    placeholder="Type your category"
                    value={formData.customCategory}
                    onChange={e => setFormData({ ...formData, customCategory: e.target.value })}
                  />
                ) : (
                  <Select
                    value={formData.subcategory}
                    onValueChange={val => setFormData({ ...formData, subcategory: val })}
                    disabled={!formData.category}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent className="bg-background max-h-60">
                      {subcategoryItems.map(item => (
                        <SelectItem key={item} value={item}>{item.charAt(0).toUpperCase() + item.slice(1).replace('-', ' ')}</SelectItem>
                      ))}
                      <SelectItem value="custom">✏️ Other (type your own)</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>

            {formData.subcategory === 'custom' && formData.category !== 'other' && (
              <div>
                <Label>Custom Subcategory</Label>
                <Input
                  placeholder="Type your subcategory"
                  value={formData.customSubcategory}
                  onChange={e => setFormData({ ...formData, customSubcategory: e.target.value })}
                />
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Upload size={18} /> Images (up to 5)
              {uploadingImages && <span className="text-xs text-muted-foreground ml-2 flex items-center gap-1"><span className="animate-spin inline-block">⏳</span> Uploading...</span>}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-3">
              {images.map((img, index) => (
                <div key={index} className="relative aspect-square rounded-lg overflow-hidden border">
                  <img src={img} alt="" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=400'; }} />
                  <Button type="button" variant="destructive" size="icon" className="absolute top-1 right-1 h-6 w-6" onClick={() => removeImage(index)}>
                    <X size={14} />
                  </Button>
                </div>
              ))}
              {images.length < 5 && (
                <label className={`aspect-square rounded-lg border-2 border-dashed flex flex-col items-center justify-center cursor-pointer hover:bg-muted/50 transition-colors ${uploadingImages ? 'opacity-50 pointer-events-none' : ''}`}>
                  <Upload size={24} className="text-muted-foreground" />
                  <span className="text-xs text-muted-foreground mt-1">{uploadingImages ? 'Uploading...' : 'Add Photo'}</span>
                  <input type="file" accept="image/*" multiple className="hidden" onChange={handleImageUpload} disabled={uploadingImages} />
                </label>
              )}
            </div>
            {images.length > 0 && (
              <p className="text-xs text-muted-foreground mt-2">✅ {images.length} image{images.length > 1 ? 's' : ''} uploaded</p>
            )}
          </CardContent>
        </Card>

        {/* Pricing */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <IndianRupee size={18} /> Pricing
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Price *</Label>
                <div className="relative">
                  <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                  <Input type="number" placeholder="0" value={formData.price} onChange={e => setFormData({ ...formData, price: e.target.value })} className="pl-9" />
                </div>
              </div>
              <div>
                <Label>Price Type</Label>
                <Select value={formData.priceType} onValueChange={val => setFormData({ ...formData, priceType: val })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-background">
                    {priceTypes.map(type => (
                      <SelectItem key={type.id} value={type.id}>{type.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Quantity</Label>
                <Input type="number" placeholder="1" value={formData.quantity} onChange={e => setFormData({ ...formData, quantity: e.target.value })} />
              </div>
              <div>
                <Label>Unit</Label>
                <Select value={formData.unit} onValueChange={val => setFormData({ ...formData, unit: val })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-background">
                    {units.map(unit => (
                      <SelectItem key={unit.id} value={unit.id}>{unit.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Rent-Specific Fields */}
        {formData.postType === 'rent' && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                🔄 Rental Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Rental Duration</Label>
                <Select value={formData.rentDuration} onValueChange={val => setFormData({ ...formData, rentDuration: val })}>
                  <SelectTrigger><SelectValue placeholder="Select duration" /></SelectTrigger>
                  <SelectContent className="bg-background">
                    <SelectItem value="hourly">Hourly</SelectItem>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="seasonal">Seasonal</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Security Deposit (₹)</Label>
                <Input type="number" placeholder="0" value={formData.securityDeposit} onChange={e => setFormData({ ...formData, securityDeposit: e.target.value })} />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Service-Specific Fields */}
        {formData.postType === 'service' && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                🛠️ Service Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Service Area (km radius)</Label>
                <Input placeholder="e.g., 25" value={formData.serviceArea} onChange={e => setFormData({ ...formData, serviceArea: e.target.value })} />
              </div>
              <div>
                <Label>Availability</Label>
                <Select value={formData.availability} onValueChange={val => setFormData({ ...formData, availability: val })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-background">
                    <SelectItem value="daily">Available Daily</SelectItem>
                    <SelectItem value="weekdays">Weekdays Only</SelectItem>
                    <SelectItem value="weekends">Weekends Only</SelectItem>
                    <SelectItem value="on-demand">On Demand</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Labor-Specific Fields */}
        {formData.postType === 'labor' && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                👷 Labor Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Skill Type</Label>
                <Input placeholder="e.g., Harvesting, Planting, Tractor Driving" value={formData.skillType} onChange={e => setFormData({ ...formData, skillType: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Experience (Years)</Label>
                  <Input type="number" placeholder="0" value={formData.experienceYears} onChange={e => setFormData({ ...formData, experienceYears: e.target.value })} />
                </div>
                <div>
                  <Label>Work Schedule</Label>
                  <Select value={formData.workSchedule} onValueChange={val => setFormData({ ...formData, workSchedule: val })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-background">
                      <SelectItem value="full-day">Full Day</SelectItem>
                      <SelectItem value="half-day">Half Day</SelectItem>
                      <SelectItem value="hourly">Hourly</SelectItem>
                      <SelectItem value="contract">Contract</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Location */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <MapPin size={18} /> Location
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>State *</Label>
                <Select value={formData.state} onValueChange={val => setFormData({ ...formData, state: val })}>
                  <SelectTrigger><SelectValue placeholder="Select state" /></SelectTrigger>
                  <SelectContent className="bg-background max-h-60">
                    {states.map(state => (
                      <SelectItem key={state} value={state}>{state}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>City/Village *</Label>
                <Input placeholder="Enter city" value={formData.city} onChange={e => setFormData({ ...formData, city: e.target.value })} />
              </div>
            </div>
            <div>
              <Label>Address (Optional)</Label>
              <Input placeholder="Full address" value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })} />
            </div>
          </CardContent>
        </Card>

        {/* Delivery Options */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Package size={18} /> Delivery Options
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="delivery">Delivery Available</Label>
              <Switch id="delivery" checked={formData.deliveryAvailable} onCheckedChange={checked => setFormData({ ...formData, deliveryAvailable: checked })} />
            </div>
            {formData.deliveryAvailable && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Delivery Radius (km)</Label>
                  <Input type="number" placeholder="e.g., 25" value={formData.deliveryRadius} onChange={e => setFormData({ ...formData, deliveryRadius: e.target.value })} />
                </div>
                <div>
                  <Label>Delivery Charge (₹)</Label>
                  <Input type="number" placeholder="0" value={formData.deliveryCharge} onChange={e => setFormData({ ...formData, deliveryCharge: e.target.value })} />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Contact */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Contact Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Phone Number</Label>
              <Input type="tel" placeholder="+91 XXXXX XXXXX" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="contactVisible">Show Contact to Buyers</Label>
              <Switch id="contactVisible" checked={formData.contactVisible} onCheckedChange={checked => setFormData({ ...formData, contactVisible: checked })} />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="whatsapp">Enable WhatsApp</Label>
              <Switch id="whatsapp" checked={formData.whatsappEnabled} onCheckedChange={checked => setFormData({ ...formData, whatsappEnabled: checked })} />
            </div>
          </CardContent>
        </Card>

        {/* Submit */}
        <Button type="submit" variant="farmer" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Creating Post...' : `Create ${postTypes.find(t => t.id === formData.postType)?.label} Post`}
        </Button>
      </form>
    </div>
  );
};

export default CreatePost;
