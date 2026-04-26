import React, { useState, useEffect } from 'react';
import { Search, Star, Phone, MapPin, Filter, MessageCircle, Briefcase, Clock, IndianRupee, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { useNotifications } from '@/contexts/NotificationContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';

const skillsList = [
  { id: 'harvesting', name: 'Harvesting', nameHi: 'कटाई' },
  { id: 'planting', name: 'Planting', nameHi: 'बुवाई' },
  { id: 'weeding', name: 'Weeding', nameHi: 'निराई' },
  { id: 'irrigation', name: 'Irrigation', nameHi: 'सिंचाई' },
  { id: 'pesticide-spraying', name: 'Spraying', nameHi: 'छिड़काव' },
  { id: 'packing', name: 'Packing', nameHi: 'पैकिंग' },
  { id: 'loading-unloading', name: 'Loading', nameHi: 'लोडिंग' },
  { id: 'tractor-driving', name: 'Tractor', nameHi: 'ट्रैक्टर' },
  { id: 'livestock-care', name: 'Livestock', nameHi: 'पशुपालन' },
];

interface LaborProfile {
  _id: string;
  user: { _id: string; name: string; avatar: string | null };
  name: string;
  avatar: string | null;
  skills: string[];
  experience: { years: number; description: string };
  wageAmount: number;
  wageType: string;
  workType: string;
  isOpenToWork: boolean;
  location: { city: string; state: string };
  rating: number;
  reviewCount: number;
  completedJobs: number;
  phone: string;
  languages: string[];
}

const LaborModule: React.FC = () => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { addNotification } = useNotifications();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSkill, setSelectedSkill] = useState<string>('');
  const [laborers, setLaborers] = useState<LaborProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLaborer, setSelectedLaborer] = useState<LaborProfile | null>(null);
  const [hireDialogOpen, setHireDialogOpen] = useState(false);

  const [hireForm, setHireForm] = useState({
    title: '',
    description: '',
    startDate: '',
    endDate: '',
    wage: '',
    wageType: 'daily',
    city: '',
    state: '',
  });

  useEffect(() => {
    fetchLaborers();
  }, [selectedSkill]);

  const fetchLaborers = async () => {
    try {
      const params = new URLSearchParams();
      if (selectedSkill) params.append('skill', selectedSkill);

      const apiUrl = localStorage.getItem('cropconnect_api_url') || import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
      const response = await fetch(`${apiUrl}/labor-profiles?${params}`);
      const data = await response.json();

      if (data.success) {
        setLaborers(data.laborers);
      }
    } catch (error) {
      console.error('Failed to fetch laborers:', error);
      // Use mock data as fallback
      setLaborers([
        {
          _id: '1',
          user: { _id: '1', name: 'रामू काका', avatar: null },
          name: 'रामू काका',
          avatar: null,
          skills: ['harvesting', 'planting', 'irrigation'],
          experience: { years: 15, description: '15 years of farming experience' },
          wageAmount: 500,
          wageType: 'daily',
          workType: 'daily',
          isOpenToWork: true,
          location: { city: 'Pune', state: 'Maharashtra' },
          rating: 4.8,
          reviewCount: 45,
          completedJobs: 120,
          phone: '+91 98765 43210',
          languages: ['hindi', 'marathi'],
        },
        {
          _id: '2',
          user: { _id: '2', name: 'सीताबाई', avatar: null },
          name: 'सीताबाई',
          avatar: null,
          skills: ['weeding', 'harvesting', 'packing'],
          experience: { years: 10, description: '10 years experience in crop harvesting' },
          wageAmount: 450,
          wageType: 'daily',
          workType: 'daily',
          isOpenToWork: true,
          location: { city: 'Nashik', state: 'Maharashtra' },
          rating: 4.5,
          reviewCount: 32,
          completedJobs: 85,
          phone: '+91 98765 43211',
          languages: ['hindi', 'marathi'],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleHire = async () => {
    if (!selectedLaborer || !hireForm.title || !hireForm.startDate) {
      toast({
        title: 'Missing Fields',
        description: 'Please fill all required fields',
        variant: 'destructive',
      });
      return;
    }

    try {
      const token = localStorage.getItem('cropconnect_token');
      const apiUrl = localStorage.getItem('cropconnect_api_url') || import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
      const response = await fetch(`${apiUrl}/labor-profiles/${selectedLaborer._id}/hire`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...hireForm,
          wage: Number(hireForm.wage) || selectedLaborer.wageAmount,
          location: { city: hireForm.city, state: hireForm.state },
        }),
      });

      const data = await response.json();

      if (data.success) {
        addNotification({ type: 'hire', title: 'Hiring Request Sent', description: `Request sent to ${selectedLaborer.name}` });
        toast({ title: 'Request Sent!', description: 'Hiring request sent to laborer' });
        setHireDialogOpen(false);
        setHireForm({ title: '', description: '', startDate: '', endDate: '', wage: '', wageType: 'daily', city: '', state: '' });
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to send request',
        variant: 'destructive',
      });
    }
  };

  const filteredLaborers = laborers.filter(laborer => {
    const matchesSearch = laborer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      laborer.skills.some(s => s.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSearch;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('laborFinder')}</h1>
        {user?.role === 'labor' && (
          <Button variant="outline" onClick={() => navigate('/labor/profile')}>
            My Profile
          </Button>
        )}
      </div>

      {/* Search & Filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
          <Input
            placeholder="Search by name or skill..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-12"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant={selectedSkill === '' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedSkill('')}
          >
            All Skills
          </Button>
          {skillsList.map(skill => (
            <Button
              key={skill.id}
              variant={selectedSkill === skill.id ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedSkill(skill.id)}
            >
              {skill.name}
            </Button>
          ))}
        </div>
      </div>

      {/* Labor Cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3].map(i => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-5 h-48 bg-muted/50" />
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredLaborers.map(laborer => (
            <Card key={laborer._id} className="overflow-hidden hover:shadow-lg transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start gap-4">
                  <Avatar className="h-16 w-16">
                    <AvatarImage src={laborer.avatar || undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary text-xl">
                      {laborer.name.charAt(0)}
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-bold text-lg truncate">{laborer.name}</h3>
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <MapPin size={14} />
                          <span>{laborer.location.city}, {laborer.location.state}</span>
                        </div>
                      </div>
                      <Badge variant={laborer.isOpenToWork ? 'default' : 'secondary'} className={laborer.isOpenToWork ? 'bg-success' : ''}>
                        {laborer.isOpenToWork ? 'Available' : 'Busy'}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {laborer.skills.slice(0, 4).map(skill => (
                        <Badge key={skill} variant="outline" className="text-xs capitalize">
                          {skill.replace('-', ' ')}
                        </Badge>
                      ))}
                      {laborer.skills.length > 4 && (
                        <Badge variant="outline" className="text-xs">
                          +{laborer.skills.length - 4}
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-3 text-sm">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1">
                          <Star size={14} className="text-accent fill-accent" />
                          <span className="font-medium">{laborer.rating.toFixed(1)}</span>
                          <span className="text-muted-foreground">({laborer.reviewCount})</span>
                        </div>
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Briefcase size={14} />
                          <span>{laborer.completedJobs} jobs</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 font-bold text-primary">
                        <IndianRupee size={14} />
                        <span>{laborer.wageAmount}</span>
                        <span className="text-xs text-muted-foreground">/{laborer.wageType}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 mt-4">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => navigate(`/chat?userId=${laborer.user?._id || laborer.user?.id || laborer._id}&userName=${encodeURIComponent(laborer.name || laborer.user?.name || 'User')}&phone=${encodeURIComponent(laborer.phone || '')}`)}
                  >
                    <MessageCircle size={16} className="mr-1" />
                    Chat
                  </Button>
                  <Dialog open={hireDialogOpen && selectedLaborer?._id === laborer._id} onOpenChange={open => {
                    setHireDialogOpen(open);
                    if (open) setSelectedLaborer(laborer);
                  }}>
                    <DialogTrigger asChild>
                      <Button
                        variant="farmer"
                        className="flex-1"
                        disabled={!laborer.isOpenToWork}
                      >
                        Hire Now
                        <ChevronRight size={16} className="ml-1" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle>Hire {laborer.name}</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4 mt-4">
                        <div>
                          <Label>Job Title *</Label>
                          <Input
                            placeholder="e.g., Wheat Harvesting"
                            value={hireForm.title}
                            onChange={e => setHireForm({ ...hireForm, title: e.target.value })}
                          />
                        </div>
                        <div>
                          <Label>Description</Label>
                          <Textarea
                            placeholder="Describe the work..."
                            value={hireForm.description}
                            onChange={e => setHireForm({ ...hireForm, description: e.target.value })}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label>Start Date *</Label>
                            <Input
                              type="date"
                              value={hireForm.startDate}
                              onChange={e => setHireForm({ ...hireForm, startDate: e.target.value })}
                            />
                          </div>
                          <div>
                            <Label>End Date</Label>
                            <Input
                              type="date"
                              value={hireForm.endDate}
                              onChange={e => setHireForm({ ...hireForm, endDate: e.target.value })}
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label>Wage (₹)</Label>
                            <Input
                              type="number"
                              placeholder={laborer.wageAmount.toString()}
                              value={hireForm.wage}
                              onChange={e => setHireForm({ ...hireForm, wage: e.target.value })}
                            />
                          </div>
                          <div>
                            <Label>Wage Type</Label>
                            <Select value={hireForm.wageType} onValueChange={val => setHireForm({ ...hireForm, wageType: val })}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-background">
                                <SelectItem value="hourly">Hourly</SelectItem>
                                <SelectItem value="daily">Daily</SelectItem>
                                <SelectItem value="weekly">Weekly</SelectItem>
                                <SelectItem value="contract">Contract</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label>City</Label>
                            <Input
                              placeholder="Work location"
                              value={hireForm.city}
                              onChange={e => setHireForm({ ...hireForm, city: e.target.value })}
                            />
                          </div>
                          <div>
                            <Label>State</Label>
                            <Input
                              placeholder="State"
                              value={hireForm.state}
                              onChange={e => setHireForm({ ...hireForm, state: e.target.value })}
                            />
                          </div>
                        </div>
                        <Button variant="farmer" className="w-full" onClick={handleHire}>
                          Send Hiring Request
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!loading && filteredLaborers.length === 0 && (
        <div className="text-center py-12">
          <Briefcase size={48} className="mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium">No laborers found</h3>
          <p className="text-muted-foreground">Try adjusting your search or filters</p>
        </div>
      )}
    </div>
  );
};

export default LaborModule;
