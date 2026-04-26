import React, { useState, useEffect } from 'react';
import { Search, Star, Phone, MapPin, Video, Languages, UserPlus, MessageCircle, ExternalLink, Stethoscope, FileText, Upload } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useNotifications } from '@/contexts/NotificationContext';
import { API_CONFIG, mockDoctors } from '@/services/api';

const STORAGE_KEY = 'cropconnect_doctors';

const DoctorConsultation: React.FC = () => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();
  const { addNotification } = useNotifications();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [registerOpen, setRegisterOpen] = useState(false);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [contactDialog, setContactDialog] = useState<any>(null);
  const [consultationDialog, setConsultationDialog] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [regForm, setRegForm] = useState({
    name: '', specialty: '', experience: '', consultationFee: '', location: '', languages: '', description: '', phone: ''
  });
  const [consultForm, setConsultForm] = useState({
    cropType: '', problem: '', imageUrl: ''
  });

  useEffect(() => { fetchDoctors(); }, []);

  const fetchDoctors = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_CONFIG.BASE_URL}/doctors`);
      const data = await res.json();
      if (data.success && data.doctors?.length > 0) {
        setDoctors(data.doctors);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data.doctors));
      } else throw new Error('No data');
    } catch {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try { setDoctors(JSON.parse(stored)); } catch { setDoctors(mockDoctors); }
      } else {
        setDoctors(mockDoctors);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!regForm.name || !regForm.specialty) {
      toast({ title: 'Missing Fields', description: 'Please fill name and specialty', variant: 'destructive' });
      return;
    }

    // For local update before refetch (optimistic or fallback)
    const newDoctorIdx = {
      id: Date.now().toString(),
      name: regForm.name,
      specialty: regForm.specialty,
      experience: regForm.experience || '1 year',
      rating: 5.0,
      consultationFee: Number(regForm.consultationFee) || 200,
      available: true,
      location: regForm.location || 'India',
      languages: regForm.languages ? regForm.languages.split(',').map(l => l.trim()) : ['Hindi'],
      phone: regForm.phone || '',
    };

    try {
      const token = localStorage.getItem('cropconnect_token');
      const res = await fetch(`${API_CONFIG.BASE_URL}/doctors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: regForm.name,
          specialty: regForm.specialty,
          experience: regForm.experience || '1 year',
          consultationFee: Number(regForm.consultationFee) || 200,
          location: regForm.location || 'India',
          languages: regForm.languages ? regForm.languages.split(',').map(l => l.trim()) : ['Hindi'],
          phone: regForm.phone || '',
        }),
      });
      const data = await res.json();
      if (data.success && data.doctor) {
        setDoctors(prev => [data.doctor, ...prev]);
        addNotification({ type: 'system', title: 'Doctor Registered', description: `${data.doctor.name} is now listed as a doctor` });
      } else {
        // Fallback if API fails but we want to show it in UI (mock mode)
        setDoctors(prev => [newDoctorIdx, ...prev]);
      }
    } catch {
      setDoctors(prev => [newDoctorIdx, ...prev]);
    }

    setRegisterOpen(false);
    setRegForm({ name: '', specialty: '', experience: '', consultationFee: '', location: '', languages: '', description: '', phone: '' });
    toast({ title: 'Registered!', description: 'Your doctor profile is now live' });
  };

  const toggleAvailability = (id: string) => {
    setDoctors(prev => {
      const updated = prev.map(d => d.id === id ? { ...d, available: !d.available } : d);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const openWhatsApp = (doctor: any) => {
    const phone = (doctor.phone || '').replace(/[^0-9]/g, '');
    const msg = encodeURIComponent(`Hi ${doctor.name}, I'd like to book a consultation on CropConnect. Are you available?`);
    window.open(`https://wa.me/${phone}?text=${msg}`, '_blank');
  };

  const startChat = (doctor: any) => {
    navigate(`/chat?userId=${doctor.user || doctor.id}&userName=${encodeURIComponent(doctor.name)}&phone=${encodeURIComponent(doctor.phone || '')}`);
  };

  const handleConsultationRequest = async () => {
    if (!consultForm.cropType || !consultForm.problem) {
      toast({ title: 'Missing Information', description: 'Please describe the problem and specify the crop.', variant: 'destructive' });
      return;
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem('cropconnect_token');
      const response = await fetch(`${API_CONFIG.BASE_URL}/consultations/request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          doctorId: consultationDialog._id || consultationDialog.id,
          cropType: consultForm.cropType,
          problem: consultForm.problem,
          imageUrl: consultForm.imageUrl
        })
      });

      const data = await response.json();

      if (data.success) {
        toast({ title: 'Request Sent', description: 'The doctor has been notified of your consultation request.' });
        addNotification({
          type: 'system',
          title: 'Consultation Requested',
          description: `Request sent to ${consultationDialog.name}`,
          link: '/dashboard'
        });
        setConsultationDialog(null);
        setConsultForm({ cropType: '', problem: '', imageUrl: '' });
      } else {
        throw new Error(data.message || 'Failed to send request');
      }
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredDoctors = doctors.filter(doctor =>
    doctor.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    doctor.specialty.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-bold">{t('doctorConsultation')}</h1>
        <Dialog open={registerOpen} onOpenChange={setRegisterOpen}>
          <DialogTrigger asChild>
            <Button variant="farmer"><UserPlus size={18} className="mr-2" />Register as Doctor</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Register as Agriculture Doctor</DialogTitle></DialogHeader>
            <div className="space-y-4 mt-4">
              <div><Label>Full Name *</Label><Input placeholder="Dr. Your Name" value={regForm.name} onChange={e => setRegForm({ ...regForm, name: e.target.value })} /></div>
              <div><Label>Specialty *</Label>
                <Select value={regForm.specialty} onValueChange={val => setRegForm({ ...regForm, specialty: val })}>
                  <SelectTrigger><SelectValue placeholder="Select specialty" /></SelectTrigger>
                  <SelectContent className="bg-background">
                    <SelectItem value="Crop Diseases">Crop Diseases</SelectItem>
                    <SelectItem value="Soil Health">Soil Health</SelectItem>
                    <SelectItem value="Pest Management">Pest Management</SelectItem>
                    <SelectItem value="Livestock">Livestock</SelectItem>
                    <SelectItem value="Horticulture">Horticulture</SelectItem>
                    <SelectItem value="General Agriculture">General Agriculture</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Experience</Label><Input placeholder="e.g., 5 years" value={regForm.experience} onChange={e => setRegForm({ ...regForm, experience: e.target.value })} /></div>
                <div><Label>Fee (₹)</Label><Input type="number" placeholder="300" value={regForm.consultationFee} onChange={e => setRegForm({ ...regForm, consultationFee: e.target.value })} /></div>
              </div>
              <div><Label>Location</Label><Input placeholder="City, State" value={regForm.location} onChange={e => setRegForm({ ...regForm, location: e.target.value })} /></div>
              <div><Label>Phone (with country code)</Label><Input type="tel" placeholder="+91 XXXXX XXXXX" value={regForm.phone} onChange={e => setRegForm({ ...regForm, phone: e.target.value })} /></div>
              <div><Label>Languages (comma separated)</Label><Input placeholder="Hindi, Marathi, English" value={regForm.languages} onChange={e => setRegForm({ ...regForm, languages: e.target.value })} /></div>
              <Button variant="farmer" className="w-full" onClick={handleRegister}>Register</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
        <Input placeholder={t('search') + '...'} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-12" />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map(i => <Card key={i} className="animate-pulse"><CardContent className="p-5 h-48 bg-muted/50" /></Card>)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredDoctors.map(doctor => (
            <Card key={doctor.id} className="overflow-hidden">
              <CardContent className="p-5">
                <div className="flex items-start gap-4 mb-4">
                  <Avatar className="h-16 w-16 border-2 border-primary/20">
                    <AvatarFallback className="bg-primary/10 text-primary text-xl">
                      {doctor.name.split(' ').pop()?.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <h3 className="font-bold text-lg">{doctor.name}</h3>
                    <p className="text-sm text-primary font-medium">{doctor.specialty}</p>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                      <MapPin size={14} /><span>{doctor.location}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <Badge variant={doctor.available ? 'default' : 'secondary'} className={doctor.available ? 'bg-green-600' : ''}>
                      {doctor.available ? 'Online' : 'Offline'}
                    </Badge>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-sm mb-4">
                  <div className="flex items-center gap-1">
                    <Star size={16} className="text-yellow-500 fill-yellow-500" /><span className="font-medium">{doctor.rating}</span>
                  </div>
                  <span className="text-muted-foreground">{doctor.experience}</span>
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <Languages size={14} /><span>{(doctor.languages || []).join(', ')}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between mb-4">
                  <span className="text-2xl font-bold text-primary">₹{doctor.consultationFee}</span>
                  <span className="text-sm text-muted-foreground">per consultation</span>
                </div>

                <div className="flex gap-2">
                  <Button variant="farmer" className="flex-1" disabled={!doctor.available} onClick={() => setConsultationDialog(doctor)}>
                    <Stethoscope size={16} className="mr-1" /> Request Consultation
                  </Button>
                  <Button variant="outline" size="icon" onClick={() => openWhatsApp(doctor)}>
                    <ExternalLink size={16} />
                  </Button>
                  <Button variant="outline" size="icon" onClick={() => startChat(doctor)}>
                    <MessageCircle size={16} />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!loading && filteredDoctors.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <p className="text-lg">No doctors found</p>
          <p className="text-sm">Try adjusting your search</p>
        </div>
      )}

      {/* Consultation Request Dialog */}
      <Dialog open={!!consultationDialog} onOpenChange={() => setConsultationDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Consultation with {consultationDialog?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="bg-muted p-2 rounded">
                <span className="text-muted-foreground">Fee:</span> <span className="font-bold">₹{consultationDialog?.consultationFee}</span>
              </div>
              <div className="bg-muted p-2 rounded">
                <span className="text-muted-foreground">Wait time:</span> <span className="font-bold">~30 mins</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Crop Name / Type</Label>
              <Input
                placeholder="e.g. Wheat, Tomato, Cotton"
                value={consultForm.cropType}
                onChange={(e) => setConsultForm({ ...consultForm, cropType: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Describe the Issue</Label>
              <Textarea
                placeholder="Describe the symptoms, how long you've seen them, etc."
                className="min-h-[100px]"
                value={consultForm.problem}
                onChange={(e) => setConsultForm({ ...consultForm, problem: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Image URL (Optional)</Label>
              <Input
                placeholder="https://..."
                value={consultForm.imageUrl}
                onChange={(e) => setConsultForm({ ...consultForm, imageUrl: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">Upload feature coming soon. Please paste an image link if available.</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConsultationDialog(null)}>Cancel</Button>
            <Button variant="default" onClick={handleConsultationRequest} disabled={submitting}>
              {submitting ? 'Sending...' : 'Send Request'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DoctorConsultation;
