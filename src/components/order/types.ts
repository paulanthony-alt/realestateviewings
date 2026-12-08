import type { PackageId } from "@/config/packages";

export interface PropertyDraft {
  title: string;
  address: string;
  propertyType: string;
  listingPrice: string;
  bedrooms: string;
  bathrooms: string;
  squareFeet: string;
  highlights: string;
  listingUrl: string;
  instructions: string;
}

export interface BrandingDraft {
  agentName: string;
  brokerageName: string;
  contactLine: string;
  primaryColor: string;
  secondaryColor: string;
}

export interface CreativeDraft {
  style: string;
  formats: string[];
  music: string;
  includeBranding: boolean;
  branding: BrandingDraft;
  notes: string;
}

export interface WizardState {
  version: 1;
  step: number;
  /** Highest step the customer has reached; earlier steps are navigable. */
  reached: number;
  packageId: PackageId | null;
  property: PropertyDraft;
  creative: CreativeDraft;
  orderId: string | null;
  reference: string | null;
  photoCount: number;
}

export interface ViewerInfo {
  name: string | null;
  email: string;
}

export const emptyProperty: PropertyDraft = {
  title: "",
  address: "",
  propertyType: "",
  listingPrice: "",
  bedrooms: "",
  bathrooms: "",
  squareFeet: "",
  highlights: "",
  listingUrl: "",
  instructions: "",
};

export const emptyBranding: BrandingDraft = {
  agentName: "",
  brokerageName: "",
  contactLine: "",
  primaryColor: "",
  secondaryColor: "",
};

export const STEPS = ["Package", "Property", "Photographs", "Creative", "Review"] as const;
