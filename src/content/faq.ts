import { formatPrice, packages, policies } from "@/config/packages";
import { turnaroundLabel, uploadLimits } from "@/config/production";

export interface FaqItem {
  id: string;
  q: string;
  a: string[];
}

export interface FaqGroup {
  title: string;
  items: FaqItem[];
}

const from = formatPrice(Math.min(...packages.map((p) => p.priceCents)));
const to = formatPrice(Math.max(...packages.map((p) => p.priceCents)));

export const faq: FaqGroup[] = [
  {
    title: "The service",
    items: [
      {
        id: "what",
        q: "What does Estate Studio produce?",
        a: [
          "Cinematic property films made from your existing real estate photography. Each film is a sequence of your photographs brought to life with restrained camera movement, then edited, colour-graded, titled and set to licensed music.",
          "They are photo-based property films — not drone footage, not a 3D scan and not a guaranteed spatially accurate walkthrough of the building.",
        ],
      },
      {
        id: "provide",
        q: "What do I need to provide?",
        a: [
          "Your listing photographs (ideally the complete set from a professional shoot), the property details you'd like featured, a style preference and — if your package includes it — your branding.",
          `Most packages work best with ${packages[1].photos.recommended} or more photographs covering the exterior and each principal room.`,
        ],
      },
      {
        id: "cost",
        q: "How much does it cost?",
        a: [`Packages range from ${from} to ${to} per property. See the pricing page for exactly what each includes.`],
      },
      {
        id: "time",
        q: "How long does production take?",
        a: [
          `${turnaroundLabel()}, starting once we have suitable photographs and all required details. Your dashboard shows the real status of your film at every stage.`,
        ],
      },
      {
        id: "formats",
        q: "Which formats will I receive?",
        a: [
          "MP4 (H.264) files in landscape 16:9 and — with Signature and Premier — vertical 9:16, sized for listing pages, brokerage websites and social platforms. Other aspect ratios are available on request.",
        ],
      },
    ],
  },
  {
    title: "Accuracy and AI",
    items: [
      {
        id: "accuracy",
        q: "Will my property be represented accurately?",
        a: [
          "That is our first production standard. Movement is planned around what each photograph shows: we do not add rooms, enlarge spaces, remove permanent fixtures, alter boundaries, invent amenities or change views.",
          "Every film is checked against the source photographs before you see it. You should still review the final film before publishing it, because you know the property best.",
        ],
      },
      {
        id: "ai",
        q: "Do you use AI?",
        a: [
          "Yes, as one production tool among several. We use AI-assisted motion generation to create camera movement from still images, then an editor sequences, cuts, grades and finishes the film by hand. AI is how we make some of the motion — not a substitute for editorial judgement or quality review.",
          "We keep a record of which films include AI-assisted motion, so you can make any disclosure your market, brokerage or listing service requires.",
        ],
      },
      {
        id: "staging",
        q: "Can you add furniture or change a room?",
        a: [
          "Not as part of these packages. Virtual staging and other alterations would be a separate, clearly labelled service, reviewed against applicable advertising rules. If your photographs are already virtually staged, please tell us when ordering.",
        ],
      },
    ],
  },
  {
    title: "Orders and revisions",
    items: [
      {
        id: "order",
        q: "How do I place an order?",
        a: [
          "Choose a package, describe the property, upload your photographs, pick a style, then review and submit. You'll need a free account so we can share previews and files privately.",
          "Online payment is not yet enabled, so a submitted order is a production request; we confirm details before any charge.",
        ],
      },
      {
        id: "revisions",
        q: "Can I request revisions?",
        a: [
          "Yes. Each package includes revision rounds, requested from your private preview.",
          policies.revisionDefinition,
        ],
      },
      {
        id: "unsuitable",
        q: "What if my photographs aren't suitable?",
        a: [policies.unsuitablePhotos],
      },
      {
        id: "branding",
        q: "Can I include my brokerage branding?",
        a: [
          "Signature films include agent or brokerage branding — name, logo and contact line on the closing frame. Premier adds custom typography built around your brand. Please make sure you're authorised to use any brokerage marks you send us.",
        ],
      },
      {
        id: "files",
        q: "What file types and sizes can I upload?",
        a: [
          `JPEG, PNG, WebP or HEIC photographs up to ${Math.round(uploadLimits.maxFileBytes / 1024 / 1024)} MB each. Original files from your photographer are best.`,
        ],
      },
    ],
  },
  {
    title: "Rights and privacy",
    items: [
      {
        id: "rights",
        q: "Who owns the photographs and the finished film?",
        a: [
          "You (or your photographer) keep ownership of the photographs you submit; you grant us permission to use them to produce your film. Once delivered, you may use the finished film to market the property on listing sites, social media, brokerage websites and advertising, subject to the terms of the music licence and any rights you hold in the photographs.",
        ],
      },
      {
        id: "portfolio",
        q: "Will you show my film in your portfolio?",
        a: ["Only if you give explicit permission. It is off by default, and you can decline without affecting your order."],
      },
      {
        id: "data",
        q: "How is my data stored?",
        a: [
          "Photographs and films are stored privately and accessed through short-lived, authorised links. We keep them only as long as needed to produce and deliver your film and to handle follow-up requests; see our privacy policy for details.",
        ],
      },
    ],
  },
];
