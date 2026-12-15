export interface DonationSettings {
  enabled: boolean;
  provider: 'momo';
  qrImagePaths: {
    light: string;
    dark: string;
  };
  recipientName?: string;
  recipientPhone?: string;
}

export const donationSettings: DonationSettings = {
  enabled: true,
  provider: 'momo',
  qrImagePaths: {
    light: 'asset/donation/momo-qr-light.png',
    dark: 'asset/donation/momo-qr-dark.png',
  },
};

export function canShowDonation(settings: DonationSettings, status: 'loading' | 'loaded' | 'error', theme: 'light' | 'dark') {
  return settings.enabled && Boolean(settings.qrImagePaths[theme]) && status === 'loaded';
}
