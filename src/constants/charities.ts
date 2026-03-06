/**
 * Approved charity addresses for GROVE stake slashing.
 * Users can direct slashed stakes to these verified charities.
 */

export interface CharityInfo {
  /** Base58 Solana wallet address for the charity */
  address: string;
  name: string;
  description: string;
  logoUri: string;
  websiteUrl: string;
  /** Whether the charity accepts SOL */
  acceptsSol: boolean;
  /** Whether the charity accepts USDC */
  acceptsUsdc: boolean;
}

/** Approved charities for GROVE slash destination */
export const APPROVED_CHARITIES: CharityInfo[] = [
  {
    address: 'EoN5QRujJvMVoNLjJvb8PWCwf3RVsHZrjVVWxjZW7zFC',
    name: 'GiveDirectly',
    description: 'Direct cash transfers to people living in extreme poverty.',
    logoUri: 'https://assets.grove.app/charities/givedirectly.png',
    websiteUrl: 'https://www.givedirectly.org',
    acceptsSol: true,
    acceptsUsdc: true,
  },
  {
    address: 'F2Xp5X7vUqAQ2SbZqBVG1GBhJpKTbF9JN7A1y4mYnHp',
    name: 'Water.org',
    description: 'Safe water and sanitation for communities in need.',
    logoUri: 'https://assets.grove.app/charities/water-org.png',
    websiteUrl: 'https://water.org',
    acceptsSol: true,
    acceptsUsdc: true,
  },
  {
    address: 'HkZ9mJvBXcT4pA3NwYq7eRfL6DsGjK2iCoVPn8UuMxt',
    name: 'Against Malaria Foundation',
    description: 'Funding bed nets to protect against malaria in Africa.',
    logoUri: 'https://assets.grove.app/charities/amf.png',
    websiteUrl: 'https://www.againstmalaria.com',
    acceptsSol: false,
    acceptsUsdc: true,
  },
  {
    address: 'AqR3KjVmLpB6wTsXdNuO5HfyI9gZ1cYeM4EkP7rCnWb',
    name: 'Gitcoin Grants',
    description: 'Funding public goods in the Ethereum and Web3 ecosystem.',
    logoUri: 'https://assets.grove.app/charities/gitcoin.png',
    websiteUrl: 'https://gitcoin.co',
    acceptsSol: false,
    acceptsUsdc: true,
  },
];

/** Lookup map from charity address to CharityInfo */
export const CHARITY_BY_ADDRESS: Record<string, CharityInfo> = Object.fromEntries(
  APPROVED_CHARITIES.map((c) => [c.address, c]),
);
