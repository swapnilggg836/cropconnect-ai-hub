import React, { useState, useEffect } from 'react';
import { Search, Star, Phone, MapPin, Filter, Check, MessageCircle, ExternalLink, UserPlus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { useNotifications } from '@/contexts/NotificationContext';
import { API_CONFIG, mockLaborers } from '@/services/api';

const LaborFinder: React.FC = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { addNotification } = useNotifications();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);
  const [laborers, setLaborers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [contactDialog, setContactDialog] = useState<any>(null);
  const [regForm, setRegForm] = useState({
    name: '', skills: '', experience: '', dailyRate: '', location: '', phone: ''
  });

  const STORAGE_KEY = 'cropconnect_laborers';

  useEffect(() => { fetchLaborers(); }, []);

  const fetchLaborers = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_CONFIG.BASE_URL}/labor-profiles`);
      const data = await res.json();
      if (data.success && data.laborers?.length > 0) {
        setLaborers(data.laborers);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data.laborers));
      } else {
        throw new Error('No data');
      }
    } catch {
      // Fallback: localStorage then mock
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try { setLaborers(JSON.parse(stored)); } catch { setLaborers(mockLaborers); }
      } else {
        setLaborers(mockLaborers);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!regForm.name || !regForm.skills) {
      toast({ title: 'Missing Fields', description: 'Please fill name and skills', variant: 'destructive' });
      return;
    }
    const newLaborer = {
      id: Date.now().toString(),
      _id: Date.now().toString(),
      name: regForm.name,
      skills: regForm.skills.split(',').map(s => s.trim()),
      experience: regForm.experience || '1 year',
      rating: 5.0,
      dailyRate: Number(regForm.dailyRate) || 500,
      available: true,
      location: regForm.location || 'India',
      phone: regForm.phone || '',
    };

    try {
      const token = localStorage.getItem('cropconnect_token');
      const res = await fetch(`${API_CONFIG.BASE_URL}/labor-profiles`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(newLaborer),
      });
      const data = await res.json();
      if (data.success) {
        toast({ title: 'Registered!', description: 'Your labor profile is now live' });
      }
    } catch { /* continue with local */ }

    setLaborers(prev => {
      const updated = [newLaborer, ...prev];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
    setRegisterOpen(false);
    setRegForm({ name: '', skills: '', experience: '', dailyRate: '', location: '', phone: '' });
    addNotification({ type: 'system', title: 'Laborer Registered', description: `${regForm.name} is now listed` });
    toast({ title: 'Registered!', description: 'Your labor profile is now live' });
  };

  const toggleAvailability = (id: string) => {
    setLaborers(prev => {
      const updated = prev.map(l => l.id === id || l._id === id ? { ...l, available: !l.available } : l);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const openWhatsApp = (laborer: any) => {
    const phone = (laborer.phone || '').replace(/[^0-9]/g, '');
    const msg = encodeURIComponent(`Hi ${laborer.name}, I need your help on my farm. Are you available? - CropConnect`);
    window.open(`https://wa.me/${phone}?text=${msg}`, '_blank');
  };

  const startChat = (laborer: any) => {
    navigate(`/chat?userId=${laborer.id || laborer._id}&userName=${encodeURIComponent(laborer.name)}&phone=${encodeURIComponent(laborer.phone || '')}`);
  };

  const allSkills = [...new Set(laborers.flatMap(l => Array.isArray(l.skills) ? l.skills : []))];

  const filteredLaborers = laborers.filter(laborer => {
    const matchesSearch = laborer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (Array.isArray(laborer.skills) && laborer.skills.some((s: string) => s.toLowerCase().includes(searchQuery.toLowerCase())));
    const matchesSkill = !selectedSkill || (Array.isArray(laborer.skills) && laborer.skills.includes(selectedSkill));
    return matchesSearch && matchesSkill;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-bold">{t('laborFinder')}</h1>
        <Dialog open={registerOpen} onOpenChange={setRegisterOpen}>
          <DialogTrigger asChild>
            <Button variant="farmer"><UserPlus size={18} className="mr-2" />Register as Laborer</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Register as Laborer</DialogTitle></DialogHeader>
            <div className="space-y-4 mt-4">
              <div><Label>Full Name *</Label><Input placeholder="Your Name" value={regForm.name} onChange={e => setRegForm({ ...regForm, name: e.target.value })} /></div>
              <div><Label>Skills * (comma separated)</Label><Input placeholder="Harvesting, Planting, Irrigation" value={regForm.skills} onChange={e => setRegForm({ ...regForm, skills: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Experience</Label><Input placeholder="e.g., 5 years" value={regForm.experience} onChange={e => setRegForm({ ...regForm, experience: e.target.value })} /></div>
                <div><Label>Daily Rate (₹)</Label><Input type="number" placeholder="500" value={regForm.dailyRate} onChange={e => setRegForm({ ...regForm, dailyRate: e.target.value })} /></div>
              </div>
              <div><Label>Location</Label><Input placeholder="City, State" value={regForm.location} onChange={e => setRegForm({ ...regForm, location: e.target.value })} /></div>
              <div><Label>Phone (with country code)</Label><Input type="tel" placeholder="+91 XXXXX XXXXX" value={regForm.phone} onChange={e => setRegForm({ ...regForm, phone: e.target.value })} /></div>
              <Button variant="farmer" className="w-full" onClick={handleRegister}>Register</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
        <Input placeholder={t('search') + '...'} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-12" />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant={selectedSkill === null ? 'default' : 'outline'} size="sm" onClick={() => setSelectedSkill(null)}>All</Button>
        {allSkills.map(skill => (
          <Button key={skill} variant={selectedSkill === skill ? 'default' : 'outline'} size="sm" onClick={() => setSelectedSkill(skill)}>{skill}</Button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map(i => <Card key={i} className="animate-pulse"><CardContent className="p-5 h-40 bg-muted/50" /></Card>)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredLaborers.map(laborer => (
            <Card key={laborer.id || laborer._id} className="overflow-hidden">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-bold text-lg">{laborer.name}</h3>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPin size={14} /><span>{laborer.location}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <Badge variant={laborer.available ? 'default' : 'secondary'} className={laborer.available ? 'bg-green-600' : ''}>
                      {laborer.available ? t('available') : t('notAvailable')}
                    </Badge>
                    <Switch checked={laborer.available} onCheckedChange={() => toggleAvailability(laborer.id || laborer._id)} />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 mb-3">
                  {(Array.isArray(laborer.skills) ? laborer.skills : []).map((skill: string) => (
                    <Badge key={skill} variant="outline" className="text-xs">{skill}</Badge>
                  ))}
                </div>

                <div className="flex items-center justify-between text-sm mb-4">
                  <div className="flex items-center gap-1">
                    <Star size={16} className="text-accent fill-accent" />
                    <span className="font-medium">{laborer.rating}</span>
                  </div>
                  <span className="text-muted-foreground">{laborer.experience}</span>
                  <span className="font-bold text-primary">₹{laborer.dailyRate || laborer.wageAmount}/day</span>
                </div>

                <div className="flex gap-2">
                  <Button variant="farmer" className="flex-1" disabled={!laborer.available} onClick={() => setContactDialog(laborer)}>
                    <Phone size={16} className="mr-1" />{t('contact')}
                  </Button>
                  <Button variant="outline" size="icon" onClick={() => openWhatsApp(laborer)}>
                    <ExternalLink size={16} />
                  </Button>
                  <Button variant="outline" size="icon" onClick={() => startChat(laborer)}>
                    <MessageCircle size={16} />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!loading && filteredLaborers.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <p className="text-lg">No laborers found</p>
          <p className="text-sm">Try adjusting your search</p>
        </div>
      )}

      {/* Contact Dialog */}
      <Dialog open={!!contactDialog} onOpenChange={() => setContactDialog(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Contact {contactDialog?.name}</DialogTitle></DialogHeader>
          {contactDialog && (
            <div className="space-y-3">
              <p className="text-center text-muted-foreground">How do you want to contact <strong>{contactDialog.name}</strong>?</p>
              <Button variant="farmer" className="w-full" onClick={() => { openWhatsApp(contactDialog); setContactDialog(null); }}>
                <ExternalLink size={18} className="mr-2" />Chat on WhatsApp
              </Button>
              <Button variant="outline" className="w-full" onClick={() => { startChat(contactDialog); setContactDialog(null); }}>
                <MessageCircle size={18} className="mr-2" />Chat in App
              </Button>
              {contactDialog.phone && (
                <Button variant="outline" className="w-full" onClick={() => window.location.href = `tel:${contactDialog.phone}`}>
                  <Phone size={18} className="mr-2" />Call
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LaborFinder;
