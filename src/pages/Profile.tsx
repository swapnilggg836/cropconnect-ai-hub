import React, { useState } from 'react';
import { Camera, MapPin, Mail, Phone, LogOut, Edit2, Save, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { useToast } from '@/hooks/use-toast';

const Profile: React.FC = () => {
  const { t } = useLanguage();
  const { user, logout, updateProfile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    location: user?.location || '',
  });

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleSave = () => {
    updateProfile(editData);
    setIsEditing(false);
    toast({ title: 'Profile Updated', description: 'Your profile has been saved' });
  };

  const handleCancel = () => {
    setEditData({ name: user?.name || '', phone: user?.phone || '', location: user?.location || '' });
    setIsEditing(false);
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-lg mx-auto">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('profile')}</h1>
        {!isEditing ? (
          <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
            <Edit2 size={16} className="mr-1" /> Edit
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleCancel}>
              <X size={16} className="mr-1" /> Cancel
            </Button>
            <Button variant="farmer" size="sm" onClick={handleSave}>
              <Save size={16} className="mr-1" /> Save
            </Button>
          </div>
        )}
      </div>

      {/* Profile Card */}
      <Card>
        <CardContent className="p-6 text-center">
          <div className="relative inline-block mb-4">
            <Avatar className="h-24 w-24 border-4 border-primary">
              <AvatarImage src={user?.avatar || undefined} />
              <AvatarFallback className="bg-primary text-primary-foreground text-3xl">
                {user?.name?.charAt(0) || 'U'}
              </AvatarFallback>
            </Avatar>
            <input
              type="file"
              id="avatar-upload"
              className="hidden"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  // In a real app, we'd upload this. For now, we'll just show it locally.
                  const reader = new FileReader();
                  reader.onload = (e) => {
                    updateProfile({ avatar: e.target?.result as string });
                  };
                  reader.readAsDataURL(file);
                }
              }}
            />
            <button
              className="absolute bottom-0 right-0 w-8 h-8 bg-accent rounded-full flex items-center justify-center shadow-md hover:bg-accent/80 transition-colors"
              onClick={() => document.getElementById('avatar-upload')?.click()}
            >
              <Camera size={16} />
            </button>
          </div>
          {isEditing ? (
            <Input
              value={editData.name}
              onChange={e => setEditData({ ...editData, name: e.target.value })}
              className="text-center text-xl font-bold max-w-xs mx-auto"
            />
          ) : (
            <h2 className="text-xl font-bold">{user?.name}</h2>
          )}
          <p className="text-primary font-medium capitalize">{user?.role}</p>
        </CardContent>
      </Card>

      {/* Details */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex items-center gap-3 p-3 bg-muted rounded-xl">
            <Mail size={20} className="text-muted-foreground" />
            <div className="flex-1">
              <p className="text-xs text-muted-foreground">{t('email')}</p>
              <p className="font-medium">{user?.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-muted rounded-xl">
            <Phone size={20} className="text-muted-foreground" />
            <div className="flex-1">
              <p className="text-xs text-muted-foreground">{t('phoneNumber')}</p>
              {isEditing ? (
                <Input
                  type="tel"
                  placeholder="+91 XXXXX XXXXX"
                  value={editData.phone}
                  onChange={e => setEditData({ ...editData, phone: e.target.value })}
                  className="h-8 mt-1"
                />
              ) : (
                <p className="font-medium">{user?.phone || 'Not set'}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-muted rounded-xl">
            <MapPin size={20} className="text-muted-foreground" />
            <div className="flex-1">
              <p className="text-xs text-muted-foreground">{t('location')}</p>
              {isEditing ? (
                <Input
                  placeholder="City, State"
                  value={editData.location}
                  onChange={e => setEditData({ ...editData, location: e.target.value })}
                  className="h-8 mt-1"
                />
              ) : (
                <p className="font-medium">{user?.location || 'Not set'}</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Language */}
      <Card>
        <CardContent className="p-4 flex items-center justify-between">
          <span className="font-medium">Language</span>
          <LanguageSelector />
        </CardContent>
      </Card>

      {/* Logout */}
      <Button variant="destructive" size="lg" className="w-full" onClick={handleLogout}>
        <LogOut size={20} />
        {t('logout')}
      </Button>
    </div>
  );
};

export default Profile;
