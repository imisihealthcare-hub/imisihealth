import {
  Building2,
  Stethoscope,
  FlaskConical,
  Pill,
  HeartHandshake,
  Shield,
  Eye,
  Smile,
  Heart,
  Ear,
  Brain,
  Baby,
  Bone,
  Dumbbell,
  Sparkles,
  Ambulance,
  Syringe,
  Apple,
  Activity,
  type LucideIcon,
} from "lucide-react";

/**
 * Maps a provider specialty label (from mapServiceLabel) to an appropriate medical icon.
 * Falls back to type-based icon, then to Shield.
 */
const specialtyIcons: Record<string, LucideIcon> = {
  // Specialty-specific (from mapServiceLabel output)
  "General Hospital": Building2,
  "Healthcare Facility": Building2,
  "Eye Care / Optical": Eye,
  "Dental Clinic": Smile,
  "Diagnostic Lab": FlaskConical,
  "Pharmacy": Pill,
  "Physiotherapy": Dumbbell,
  "Fitness / Gym": Dumbbell,
  "Cardiology": Heart,
  "ENT Specialist": Ear,
  "Psychiatry": Brain,
  "Paediatrics": Baby,
  "OB/GYN": HeartHandshake,
  "Wellness & Spa": Sparkles,
  "Emergency / Ambulance": Ambulance,
  "Orthopaedic": Bone,
  "Nutrition": Apple,
  "Immunization": Syringe,
  "General Physician": Stethoscope,
  "Cardiologist": Heart,
  "Dermatologist": Sparkles,
  "Healthcare Provider": Activity,
};

/** Maps the broad provider type to an icon (fallback) */
const typeIcons: Record<string, LucideIcon> = {
  hospital: Building2,
  doctor: Stethoscope,
  lab: FlaskConical,
  pharmacy: Pill,
  caregiver: HeartHandshake,
  chemist: Pill,
  hmo: Shield,
  others: Shield,
};

/** Color classes per provider type */
export const typeColors: Record<string, string> = {
  hospital: "bg-primary text-primary-foreground",
  doctor: "bg-emerald-600 text-white",
  lab: "bg-amber-600 text-white",
  pharmacy: "bg-rose-600 text-white",
  caregiver: "bg-violet-600 text-white",
  chemist: "bg-teal-600 text-white",
  hmo: "bg-indigo-600 text-white",
  others: "bg-muted text-foreground",
};

/**
 * Get the best icon for a provider based on specialty first, then type.
 */
export function getProviderIcon(specialty: string, type?: string): LucideIcon {
  if (specialty && specialtyIcons[specialty]) {
    return specialtyIcons[specialty];
  }
  if (type && typeIcons[type]) {
    return typeIcons[type];
  }
  return Shield;
}

export { typeIcons };
