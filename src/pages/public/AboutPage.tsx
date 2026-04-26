import React from 'react';
import { Link } from 'react-router-dom';
import {
  Leaf,
  Target,
  Heart,
  Users,
  Award,
  Globe,
  ChevronRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Logo } from '@/components/common/Logo';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { useLanguage } from '@/i18n';

const AboutPage: React.FC = () => {
  const { t } = useLanguage();

  const team = [
    { name: 'Swapnil Gaikwad', role: 'Full Stack Developer', image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200' },
    { name: 'Tanvi Pawar', role: 'Backend Developer', image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200' },
    { name: 'Surbhi Shinde', role: 'Frontend Developer', image: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200' },
    { name: 'Akanksha Thakre', role: 'Frontend Developer', image: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200' }
  ];

  const values = [
    { icon: Heart, title: 'Farmer First', description: 'Every decision we make puts farmers at the center' },
    { icon: Target, title: 'Innovation', description: 'Leveraging AI and technology for agricultural advancement' },
    { icon: Users, title: 'Community', description: 'Building a supportive network of farmers and experts' },
    { icon: Globe, title: 'Sustainability', description: 'Promoting eco-friendly and sustainable farming practices' }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-background/95 backdrop-blur-lg border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/"><Logo /></Link>
            <div className="hidden md:flex items-center gap-8">
              <Link to="/" className="text-foreground/80 hover:text-primary transition-colors">Home</Link>
              <Link to="/about" className="text-primary font-medium">About</Link>
              <Link to="/public-services" className="text-foreground/80 hover:text-primary transition-colors">Services</Link>
              <Link to="/contact" className="text-foreground/80 hover:text-primary transition-colors">Contact</Link>
            </div>
            <div className="flex items-center gap-4">
              <LanguageSelector />
              <Link to="/login">
                <Button variant="outline">{t('login')}</Button>
              </Link>
              <Link to="/signup">
                <Button variant="farmer">{t('signup')}</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="py-20 bg-gradient-to-br from-primary/10 via-transparent to-accent/10">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary mb-6">
            <Leaf size={18} />
            <span className="text-sm font-medium">Our Story</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
            Empowering India's Farmers with Technology
          </h1>
          <p className="text-xl text-muted-foreground">
            CropConnect AI was founded with a simple mission: to bridge the gap between
            farmers and modern technology, creating a more connected and prosperous agricultural community.
          </p>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-12">
            <Card className="p-8 bg-primary/5 border-primary/20">
              <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center gap-3">
                <Target className="text-primary" /> Our Mission
              </h2>
              <p className="text-muted-foreground text-lg">
                To democratize access to agricultural technology, market information,
                and expert knowledge, enabling every farmer to make informed decisions
                and achieve better outcomes.
              </p>
            </Card>
            <Card className="p-8 bg-accent/5 border-accent/20">
              <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center gap-3">
                <Award className="text-accent-foreground" /> Our Vision
              </h2>
              <p className="text-muted-foreground text-lg">
                A future where every Indian farmer has access to fair markets,
                instant expert advice, and a supportive community—all at their fingertips.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-20 bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12">Our Values</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {values.map((value, index) => (
              <div key={index} className="text-center">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <value.icon className="text-primary" size={28} />
                </div>
                <h3 className="text-xl font-semibold mb-2">{value.title}</h3>
                <p className="text-muted-foreground">{value.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12">Our Leadership</h2>
          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {team.map((member, index) => (
              <Card key={index} className="text-center p-6">
                <img
                  src={member.image}
                  alt={member.name}
                  className="w-24 h-24 rounded-full mx-auto mb-4 object-cover"
                />
                <h3 className="text-lg font-semibold">{member.name}</h3>
                <p className="text-muted-foreground">{member.role}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-primary">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-primary-foreground mb-4">
            Join Our Growing Community
          </h2>
          <p className="text-xl text-primary-foreground/80 mb-8">
            Be part of the agricultural revolution
          </p>
          <Link to="/signup">
            <Button size="lg" variant="secondary">
              Get Started <ChevronRight size={20} />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 bg-card border-t border-border">
        <div className="max-w-7xl mx-auto px-4 text-center text-muted-foreground">
          © 2026 CropConnect AI. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default AboutPage;
