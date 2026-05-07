// HMO providers shown in the marketplace.
// "DOT HMO" is the integrated, bookable HMO (see DotHmoPlans component).
// Others are listed as discoverable directory entries.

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
    name: "DOT HMO",
    state: "FCT",
    city: "Abuja",
    address: "Plot 388 Constitution Avenue, Central Business District, Abuja",
    services: ["Coral Plan", "Emerald Plan", "Beryl Plan", "Diamond Plan", "Family Coverage"],
    isIntegrated: true,
  },
  {
    name: "Hygeia HMO",
    state: "Lagos",
    city: "Ikeja",
    address: "13B Bishop Oluwole Street, Victoria Island, Lagos",
    services: ["Individual Plans", "Corporate Plans", "Family Plans"],
  },
  {
    name: "Avon HMO",
    state: "Lagos",
    city: "Lagos",
    address: "8 Sumbo Jibowu Street, Ikoyi, Lagos",
    services: ["Personal Plans", "SME Plans", "Corporate Plans"],
  },
  {
    name: "AXA Mansard Health",
    state: "Lagos",
    city: "Lagos",
    address: "Santa Clara Court, Plot 1412, Ahmadu Bello Way, Victoria Island",
    services: ["EasyCare", "FlexiCare", "PrimeCare", "Corporate Plans"],
  },
  {
    name: "Reliance HMO",
    state: "Lagos",
    city: "Lagos",
    address: "172 Ikorodu Road, Onipanu, Lagos",
    services: ["Family Plans", "SME Plans", "Telemedicine"],
  },
  {
    name: "Leadway Health",
    state: "Lagos",
    city: "Lagos",
    address: "121/123 Funso Williams Avenue, Iponri, Lagos",
    services: ["Individual Plans", "Family Plans", "Corporate Plans"],
  },
  {
    name: "Total Health Trust (THT)",
    state: "Lagos",
    city: "Lagos",
    address: "12 Frederick Chiluba Close, Off Salvation Road, Opebi, Ikeja",
    services: ["Personal Plans", "Family Plans", "Corporate Plans"],
  },
  {
    name: "Clearline HMO",
    state: "Lagos",
    city: "Lagos",
    address: "169 Herbert Macaulay Way, Yaba, Lagos",
    services: ["Individual", "Family", "Corporate Plans"],
  },
];
