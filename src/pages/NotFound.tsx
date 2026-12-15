import { Link } from "react-router-dom";
import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { usePreferences } from "@/contexts/PreferencesContext";
import DonationFooter from "@/components/layout/DonationFooter";

const NotFound = () => {
  const location = useLocation();
  const { t } = usePreferences();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4">
      <div className="noise-overlay" aria-hidden="true" />
      <div className="relative z-0 text-center animate-fade-in">
        <h1 className="text-7xl font-bold mb-4 text-foreground tracking-tight">404</h1>
        <p className="text-lg mb-8 text-muted-foreground">{t('pageNotFound')}</p>
        <Link to="/">
          <Button className="bg-emerald-500 hover:bg-emerald-600 text-white gap-2 active:scale-[0.98]">
            <ArrowLeft className="w-4 h-4" />
            {t('returnHome')}
          </Button>
        </Link>
      </div>
      <DonationFooter />
    </div>
  );
};

export default NotFound;
