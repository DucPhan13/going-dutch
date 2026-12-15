import { useEffect, useRef, useState } from 'react';
import { Coffee } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { canShowDonation, donationSettings } from '@/lib/donation';
import { usePreferences } from '@/contexts/PreferencesContext';

export default function DonationFooter() {
  const { t, resolvedTheme } = usePreferences();
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  const [open, setOpen] = useState(false);
  const [failedWhileOpen, setFailedWhileOpen] = useState(false);
  const footerRef = useRef<HTMLElement>(null);
  const { enabled, qrImagePaths, recipientName, recipientPhone } = donationSettings;
  const qrImagePath = qrImagePaths[resolvedTheme];
  const imageUrl = `${import.meta.env.BASE_URL}${qrImagePath.replace(/^\/+/, '')}`;

  useEffect(() => {
    setStatus('loading');
    if (!enabled || !qrImagePath) return;
    const image = new Image();
    image.onload = () => setStatus('loaded');
    image.onerror = () => setStatus('error');
    image.src = imageUrl;
    return () => { image.onload = null; image.onerror = null; };
  }, [enabled, qrImagePath, imageUrl]);

  if (!canShowDonation(donationSettings, status, resolvedTheme) && !failedWhileOpen) return null;

  return (
    <footer ref={footerRef} className="fixed bottom-24 right-4 z-30 md:bottom-6 md:right-6">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <button type="button" data-testid="donation-trigger" className="inline-flex items-center gap-3 rounded-full bg-yellow-300 px-5 py-3 text-base font-bold text-slate-950 shadow-lg transition-transform hover:scale-[1.03] hover:bg-yellow-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
            <Coffee aria-hidden="true" className="h-5 w-5 stroke-[2.5]" /> {t('donationTrigger')}
          </button>
        </DialogTrigger>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg sm:max-w-xl" onCloseAutoFocus={(event) => {
          if (!failedWhileOpen) return;
          event.preventDefault();
          const target = footerRef.current?.parentElement?.querySelector<HTMLElement>('main a[href], main button, a[href], button');
          if (target && !footerRef.current?.contains(target)) target.focus();
          else {
            document.body.tabIndex = -1;
            document.body.focus();
          }
          setFailedWhileOpen(false);
        }}>
          <DialogHeader>
            <DialogTitle>{t('donationTitle')}</DialogTitle>
            <DialogDescription className="sm:whitespace-nowrap">{t('donationDescription')}</DialogDescription>
          </DialogHeader>
          <div className={`mx-auto w-full rounded-lg ${resolvedTheme === 'dark' ? 'bg-transparent p-0' : 'bg-white p-4'}`}>
            <img src={imageUrl} alt={t('donationQrAlt')} className="max-h-[55dvh] w-full object-contain" onError={() => { setFailedWhileOpen(true); setOpen(false); setStatus('error'); }} />
          </div>
          <div className="space-y-3 text-sm">
            <p>{t('donationInstruction')}</p>
            {(recipientName || recipientPhone) && <p>{[recipientName, recipientPhone].filter(Boolean).join(' · ')}</p>}
            <p className="text-muted-foreground">{t('donationDisclaimer')}</p>
          </div>
        </DialogContent>
      </Dialog>
    </footer>
  );
}
