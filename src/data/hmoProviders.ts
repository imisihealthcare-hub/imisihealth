// HMO providers shown in the marketplace.
// The integrated, bookable plan set is rendered by the DotHmoPlans component.

export interface HmoProvider {
  name: string;
  state: string;
  city: string;
  address: string;
  phone?: string;
  services: string[];
  isIntegrated?: boolean; // true => Connect routes to /marketplace#hmo-plans
}

export const hmoProviders: HmoProvider[] = [
  {
    name: "imisi Health Plans",
    state: "FCT",
    city: "Abuja",
    address: "Plot 388 Constitution Avenue, Central Business District, Abuja",
    services: ["Coral Plan", "Emerald Plan", "Beryl Plan", "Diamond Plan", "Family Coverage"],
    isIntegrated: true,
  },
];
