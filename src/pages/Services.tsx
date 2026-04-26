import React from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Stethoscope,
  Store,
  Truck,
  Cloud,
  Bug,
  TrendingUp,
  MessageSquare,
  ArrowRight,
  ShoppingBag,
} from 'lucide-react';
import { useLanguage } from '@/i18n';
import { Card, CardContent } from '@/components/ui/card';

const services = [
  {
    path: '/services/labor',
    icon: Users,
    labelKey: 'laborFinder' as const,
    color: 'bg-secondary',
    description: 'Find skilled workers for your farm'
  },
  {
    path: '/services/doctor',
    icon: Stethoscope,
    labelKey: 'doctorConsultation' as const,
    color: 'bg-info',
    description: 'Consult with agriculture experts'
  },
  {
    path: '/services/shops',
    icon: Store,
    labelKey: 'fertilizerShops' as const,
    color: 'bg-accent',
    description: 'Find seeds, fertilizers nearby'
  },
  {
    path: '/services/transport',
    icon: Truck,
    labelKey: 'transport' as const,
    color: 'bg-warning',
    description: 'Book transport for your produce'
  },
  {
    path: '/weather',
    icon: Cloud,
    labelKey: 'weatherForecast' as const,
    color: 'bg-sky',
    description: '7-day weather forecast'
  },
  {
    path: '/services/disease',
    icon: Bug,
    labelKey: 'diseaseDetection' as const,
    color: 'bg-destructive',
    description: 'AI-powered crop disease detection'
  },
  {
    path: '/services/price',
    icon: TrendingUp,
    labelKey: 'aiPricePrediction' as const,
    color: 'bg-success',
    description: 'Predict market prices with AI'
  },
  {
    path: '/services/shop-owner',
    icon: ShoppingBag,
    labelKey: 'shopOwner' as const,
    color: 'bg-accent',
    description: 'Sell fertilizers, seeds, pesticides, equipment'
  },
  {
    path: '/ai-advisor',
    icon: MessageSquare,
    labelKey: 'aiChatbot' as const,
    color: 'bg-primary',
    description: 'Chat with AI farming assistant'
  },
];

const Services: React.FC = () => {
  const { t } = useLanguage();

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold">{t('services')}</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {services.map(({ path, icon: Icon, labelKey, color, description }) => (
          <Link key={path} to={path}>
            <Card className="group hover:shadow-lg transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer h-full">
              <CardContent className="p-5 flex items-center gap-4">
                <div className={`w-14 h-14 rounded-2xl ${color} flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform`}>
                  <Icon size={28} className="text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-lg text-foreground">{t(labelKey)}</h3>
                  <p className="text-sm text-muted-foreground line-clamp-1">{description}</p>
                </div>
                <ArrowRight size={20} className="text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all shrink-0" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default Services;
